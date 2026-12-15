// Sveltia CMS sign-in (worker/editing/cms.ts): the CMS_GITHUB_TOKEN secret reaches
// only an owner session on this origin; every other caller gets no token.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from '../harness.ts';

const SECRET = 'github-token-secret';

async function people() {
  const t = setup();
  return {
    t,
    member: await t.session(t.addUser('member@example.com')),
    owner: await t.session(t.addUser('owner@example.com', 'owner')),
  };
}

test('/admin: anonymous is sent to sign in, a member is refused, the owner gets the CMS', async () => {
  const { t, member, owner } = await people();
  const anonymous = await t.call('/admin');
  assert.equal(anonymous.status, 302);
  assert.equal(
    anonymous.headers.get('Location'),
    '/user/login?return=%2Fadmin',
  );
  assert.equal((await t.call('/admin', { cookie: member })).status, 403);
  for (const path of [
    '/admin/config.yml',
    '/admin/config/settings.yml',
    '/admin/config/ui.yml',
  ]) {
    assert.equal((await t.call(path, { cookie: member })).status, 403);
    assert.equal((await t.call(path)).status, 302);
  }
  const page = await t.call('/admin', { cookie: owner });
  assert.equal(page.status, 200);
  assert.equal(await page.text(), 'asset /admin');
  const config = await t.call('/admin/config/ui.yml', { cookie: owner });
  assert.equal(config.status, 200);
  assert.equal(await config.text(), 'asset /admin/config/ui.yml');
});

test('/api/cms/token hands the token to the owner only', async () => {
  const { t, member, owner } = await people();
  for (const cookie of [undefined, member]) {
    const response = await t.call('/api/cms/token', { cookie });
    assert.equal(response.status, 403);
    assert.doesNotMatch(await response.text(), new RegExp(SECRET));
  }
  const response = await t.call('/api/cms/token', {
    cookie: owner,
    headers: { 'Sec-Fetch-Site': 'same-origin' },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { token: SECRET });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('/api/cms/token refuses cross-site requests even with an owner cookie', async () => {
  const { t, owner } = await people();
  for (const site of ['cross-site', 'same-site', 'none']) {
    const response = await t.call('/api/cms/token', {
      cookie: owner,
      headers: { 'Sec-Fetch-Site': site },
    });
    assert.equal(response.status, 403, site);
    assert.doesNotMatch(await response.text(), new RegExp(SECRET), site);
  }
});

test('/api/cms/token without the secret says so and leaks nothing', async () => {
  const t = setup({ env: { CMS_GITHUB_TOKEN: undefined } });
  const owner = await t.session(t.addUser('owner@example.com', 'owner'));
  const response = await t.call('/api/cms/token', { cookie: owner });
  assert.equal(response.status, 503);
});

test('/api/cms/auth: the popup carries the token for the owner only', async () => {
  const { t, member, owner } = await people();
  for (const cookie of [undefined, member]) {
    const response = await t.call('/api/cms/auth?provider=github', { cookie });
    assert.equal(response.status, 403);
    assert.doesNotMatch(await response.text(), new RegExp(SECRET));
  }
  const other = await t.call('/api/cms/auth?provider=gitlab', {
    cookie: owner,
  });
  assert.equal(other.status, 403);
  assert.doesNotMatch(await other.text(), new RegExp(SECRET));

  const response = await t.call('/api/cms/auth?provider=github', {
    cookie: owner,
  });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, new RegExp(SECRET));
  // Posted only to this site's origin, never to "*".
  assert.match(html, /const origin = "https:\/\/chilolab\.com"/);
  assert.doesNotMatch(html, /postMessage\([^)]*['"]\*['"]/);
  const csp = response.headers.get('Content-Security-Policy') ?? '';
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  assert.ok(nonce, csp);
  assert.match(html, new RegExp(`<script nonce="${nonce}">`));
});

test('/api/cms/deploy: owner only, compares the live build with main', async () => {
  const { t, member, owner } = await people();
  assert.equal((await t.call('/api/cms/deploy')).status, 403);
  assert.equal(
    (await t.call('/api/cms/deploy', { cookie: member })).status,
    403,
  );
  assert.equal(
    (
      await t.call('/api/cms/deploy', {
        cookie: owner,
        headers: { 'Sec-Fetch-Site': 'cross-site' },
      })
    ).status,
    403,
  );

  t.env.ASSETS.fetch = async () => Response.json({ commit: 'aaa111' });
  const stubbed = globalThis.fetch;
  let auth = '';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    auth = new Headers(init?.headers).get('Authorization') ?? '';
    assert.equal(
      String(input),
      'https://api.github.com/repos/tnpt003/chilolab-portfolio/commits/main',
    );
    return Response.json({
      sha: 'bbb222',
      commit: {
        message: 'Update Dự án “pet-desktop”\n\nbody',
        committer: { date: '2026-12-01T10:00:00Z' },
      },
    });
  }) as typeof fetch;
  try {
    const response = await t.call('/api/cms/deploy', { cookie: owner });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      live: 'aaa111',
      latest: {
        sha: 'bbb222',
        message: 'Update Dự án “pet-desktop”',
        date: '2026-12-01T10:00:00Z',
      },
    });
    assert.equal(auth, `Bearer ${SECRET}`);
  } finally {
    globalThis.fetch = stubbed;
  }
});

test('/api/cms/deploy: GitHub unreachable gives no latest commit, not an error', async () => {
  const { t, owner } = await people();
  const response = await t.call('/api/cms/deploy', { cookie: owner });
  assert.equal(response.status, 200);
  const body = (await response.json()) as { latest: unknown };
  assert.equal(body.latest, null);
  const text = JSON.stringify(body);
  assert.ok(!text.includes(SECRET));
});
