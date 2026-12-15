// On-page editing (worker/editing/live.ts): owner-only saves that show at once, and
// one GitHub commit that writes them into the content files.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  otherLanguage,
  parseKey,
  relativePath,
  setField,
} from '../../../worker/editing/live.ts';
import { bucket, setup } from '../harness.ts';

const UI = 'src/content/ui/vi.yml';
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4,
]);

test('keys: content files and prose fields only', () => {
  assert.deepEqual(parseKey(`${UI}#site.title`, 'text')?.segments, [
    'site',
    'title',
  ]);
  assert.deepEqual(
    parseKey('src/content/profile/en.yml#facts.2.text', 'text')?.segments,
    ['facts', 2, 'text'],
  );
  assert.ok(parseKey('src/content/projects/vi/pet-desktop.md#title', 'text'));
  assert.ok(
    parseKey('src/content/versions/en/pet-desktop/1.5.2.md#summary', 'text'),
  );
  for (const key of [
    'worker/editing/live.ts#x',
    'src/content/ui/fr.yml#site.title',
    'src/content/projects/vi/../../x.md#title',
    `${UI}`,
    `${UI}#`,
    `${UI}#site..title`,
    `${UI}#0.title`,
    `${UI}#__proto__.x.y-z`,
    'src/content/projects/vi/pet-desktop.md#slug',
    'src/content/projects/vi/pet-desktop.md#downloadUrl',
    'src/content/versions/vi/pet-desktop/1.5.2.md#status',
    `${UI}#menu.header.0.href`,
    'src/content/profile/vi.yml#portrait',
  ])
    assert.equal(parseKey(key, 'text'), null, key);
  assert.ok(parseKey('src/content/profile/vi.yml#portrait', 'image'));
  assert.ok(
    parseKey('src/content/projects/en/pet-desktop.md#gallery.1.image', 'image'),
  );
  assert.equal(parseKey(`${UI}#site.title`, 'image'), null);
});

test('otherLanguage and relativePath', () => {
  assert.equal(otherLanguage('src/content/ui/vi.yml'), 'src/content/ui/en.yml');
  assert.equal(
    otherLanguage('src/content/projects/en/pet-desktop.md'),
    'src/content/projects/vi/pet-desktop.md',
  );
  assert.equal(
    relativePath('src/content/projects/vi/a.md', 'src/assets/live/x.png'),
    '../../../assets/live/x.png',
  );
  assert.equal(
    relativePath('src/content/profile/vi.yml', 'src/assets/live/x.png'),
    '../../assets/live/x.png',
  );
});

test('setField changes only the value, keeping comments and layout', () => {
  const yaml = [
    '# Comment kept',
    'locale: vi',
    'site:',
    '  title: Chào bạn # trailing',
    "  copyright: '© {year} ChiloLab'",
    '  long: >-',
    '    folded',
    '    text',
    '  after: x',
    'stack: [a, b]',
    'facts:',
    '  - text: Một',
    '  - text: Hai',
    '',
  ].join('\n');
  const set = (path: (string | number)[], value: string) =>
    setField(yaml, UI, path, value);
  assert.equal(
    set(['site', 'title'], 'Xin chào'),
    yaml.replace('title: Chào bạn #', 'title: Xin chào #'),
  );
  // Values YAML would misread get quoted, single quotes as Prettier writes.
  assert.equal(
    set(['site', 'title'], 'a: b'),
    yaml.replace('title: Chào bạn', "title: 'a: b'"),
  );
  assert.match(set(['site', 'title'], 'true'), /title: 'true' # trailing/);
  // An apostrophe inside: double quotes, as Prettier would choose.
  assert.match(
    set(['site', 'copyright'], "{x} it's"),
    /copyright: "\{x\} it's"\n/,
  );
  assert.match(set(['site', 'long'], 'short'), /long: short\n {2}after: x/);
  assert.equal(
    set(['facts', 1, 'text'], 'Ba'),
    yaml.replace('- text: Hai', '- text: Ba'),
  );
  assert.throws(() => set(['site', 'missing'], 'x'), /not a text field/);
  assert.throws(() => set(['stack'], 'x'), /not a text field/);
});

test('setField edits Markdown front matter and leaves the body', () => {
  const md = '---\ntitle: Old\nsummary: S\n---\n\ntitle: Old in body\n';
  assert.equal(
    setField(md, 'src/content/notes/vi/a.md', ['title'], 'New'),
    '---\ntitle: New\nsummary: S\n---\n\ntitle: Old in body\n',
  );
});

async function owner(env: Record<string, unknown> = {}) {
  const t = setup({ env: { BACKUPS: bucket(), ...env } });
  return {
    t,
    member: await t.session(t.addUser('member@example.com')),
    owner: await t.session(t.addUser('owner@example.com', 'owner')),
  };
}

test('/api/live: owner only, same origin, valid keys', async () => {
  const { t, member, owner: cookie } = await owner();
  const body = { key: `${UI}#site.title`, value: 'Hi' };
  assert.equal((await t.call('/api/live', { body })).status, 403);
  assert.equal(
    (await t.call('/api/live', { body, cookie: member })).status,
    403,
  );
  assert.equal(
    (
      await t.call('/api/live', {
        body,
        cookie,
        origin: 'https://evil.example',
      })
    ).status,
    403,
  );
  for (const bad of [
    { key: 'worker/x.ts#a', value: 'x' },
    { key: `${UI}#site.title`, value: '   ' },
    { key: `${UI}#site.title`, value: 'x'.repeat(2001) },
  ])
    assert.equal(
      (await t.call('/api/live', { body: bad, cookie })).status,
      400,
    );
  assert.equal(
    t.db.prepare('SELECT COUNT(*) AS n FROM live_edits').get()!.n,
    0,
  );
});

test('saving text keeps one line and counts as pending; discard drops it', async () => {
  const { t, owner: cookie } = await owner();
  const saved = await t.call('/api/live', {
    cookie,
    body: { key: `${UI}#site.title`, value: '  Xin\n chào bạn  ' },
  });
  assert.equal(saved.status, 200);
  const data = (await saved.json()) as {
    pending: number;
    edits: { key: string; value: string }[];
  };
  assert.equal(data.pending, 1);
  assert.equal(data.edits[0]!.value, 'Xin chào bạn');

  const list = await t.call('/api/live', { cookie });
  assert.equal(((await list.json()) as { pending: number }).pending, 1);

  const gone = await t.call('/api/live/discard', { cookie, body: {} });
  assert.equal(((await gone.json()) as { pending: number }).pending, 0);
});

test('a new picture is stored, served publicly, and set in both languages', async () => {
  const { t, owner: cookie } = await owner();
  const form = new FormData();
  form.set('key', 'src/content/profile/vi.yml#portrait');
  form.set('file', new File([PNG], 'me.png'));
  const response = await t.call('/api/live/image', { cookie, form });
  assert.equal(response.status, 200);
  const { url } = (await response.json()) as { url: string };
  assert.match(url, /^\/api\/live\/image\/[\w-]+\.png$/);
  const rows = t.db
    .prepare('SELECT file, value FROM live_edits ORDER BY file')
    .all() as { file: string; value: string }[];
  assert.deepEqual(
    rows.map((row) => row.file),
    ['src/content/profile/en.yml', 'src/content/profile/vi.yml'],
  );
  const image = await t.call(url);
  assert.equal(image.status, 200);
  assert.equal(image.headers.get('Content-Type'), 'image/png');
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), PNG);
  // Anything in the bucket that no edit points at stays private.
  assert.equal((await t.call('/api/live/image/other.png')).status, 404);

  const text = new FormData();
  text.set('key', 'src/content/profile/vi.yml#portrait');
  text.set('file', new File([new TextEncoder().encode('<svg/>')], 'x.png'));
  assert.equal(
    (await t.call('/api/live/image', { cookie, form: text })).status,
    400,
  );

  // Discarding removes both rows and the stored picture.
  await t.call('/api/live/discard', {
    cookie,
    body: { key: 'src/content/profile/en.yml#portrait' },
  });
  assert.equal((await t.call(url)).status, 404);
  assert.equal((t.env.BACKUPS as ReturnType<typeof bucket>).objects.size, 0);
});

test('publish writes every pending edit in one commit, then the build settles them', async () => {
  const { t, owner: cookie } = await owner();
  await t.call('/api/live', {
    cookie,
    body: { key: `${UI}#site.title`, value: 'New title' },
  });
  const form = new FormData();
  form.set('key', 'src/content/projects/vi/pet-desktop.md#preview.image');
  form.set('file', new File([PNG], 'shot.png'));
  await t.call('/api/live/image', { cookie, form });

  const files: Record<string, string> = {
    [UI]: 'locale: vi\nsite:\n  title: Old title # kept\n',
    'src/content/projects/vi/pet-desktop.md':
      '---\ntitle: Pet\npreview:\n  image: ../../../assets/a.png\n---\nBody\n',
    'src/content/projects/en/pet-desktop.md':
      '---\ntitle: Pet\npreview:\n  image: ../../../assets/a.png\n---\nBody\n',
  };
  const stubbed = globalThis.fetch;
  let mutation: {
    variables: {
      input: {
        expectedHeadOid: string;
        fileChanges: { additions: { path: string; contents: string }[] };
      };
    };
  } | null = null;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/git/ref/heads/main'))
      return Response.json({ object: { sha: 'head1' } });
    const file = /\/contents\/(.+)\?ref=head1$/.exec(url)?.[1];
    if (file && files[file])
      return Response.json({
        content: Buffer.from(files[file]).toString('base64'),
      });
    if (url === 'https://api.github.com/graphql') {
      mutation = JSON.parse(String(init?.body));
      return Response.json({
        data: { createCommitOnBranch: { commit: { oid: 'commit2' } } },
      });
    }
    if (url.endsWith('/commits/main'))
      return Response.json({
        sha: 'commit2',
        commit: {
          message: 'Publish',
          committer: { date: '2026-12-02T00:00:00Z' },
        },
      });
    throw new Error(`unexpected ${url}`);
  }) as typeof fetch;
  try {
    const published = await t.call('/api/live/publish', { cookie, body: {} });
    assert.equal(published.status, 200);
    assert.equal(((await published.json()) as { pending: number }).pending, 0);
    const additions = Object.fromEntries(
      mutation!.variables.input.fileChanges.additions.map((file) => [
        file.path,
        Buffer.from(file.contents, 'base64'),
      ]),
    );
    assert.equal(mutation!.variables.input.expectedHeadOid, 'head1');
    assert.equal(
      additions[UI]!.toString(),
      'locale: vi\nsite:\n  title: New title # kept\n',
    );
    const asset = Object.keys(additions).find((path) =>
      path.startsWith('src/assets/live/'),
    )!;
    assert.deepEqual(new Uint8Array(additions[asset]!), PNG);
    for (const lang of ['vi', 'en'])
      assert.match(
        additions[`src/content/projects/${lang}/pet-desktop.md`]!.toString(),
        new RegExp(
          `image: \\.\\./\\.\\./\\.\\./assets/live/${asset.split('/').pop()}\\n`,
        ),
      );

    // The edits keep showing until the live build is that commit.
    assert.equal(
      t.db.prepare('SELECT COUNT(*) AS n FROM live_edits').get()!.n,
      3,
    );
    t.env.ASSETS.fetch = async () => Response.json({ commit: 'commit2' });
    await t.call('/api/cms/deploy', { cookie });
    assert.equal(
      t.db.prepare('SELECT COUNT(*) AS n FROM live_edits').get()!.n,
      0,
    );
    assert.equal((t.env.BACKUPS as ReturnType<typeof bucket>).objects.size, 0);
  } finally {
    globalThis.fetch = stubbed;
  }
});

test('publish without the GitHub token says so and keeps the edits', async () => {
  const { t, owner: cookie } = await owner({ CMS_GITHUB_TOKEN: undefined });
  await t.call('/api/live', {
    cookie,
    body: { key: `${UI}#site.title`, value: 'X' },
  });
  assert.equal(
    (await t.call('/api/live/publish', { cookie, body: {} })).status,
    503,
  );
  assert.equal(
    t.db.prepare('SELECT COUNT(*) AS n FROM live_edits').get()!.n,
    1,
  );
});
