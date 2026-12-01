// Visitors arriving from outside the site see their region's language;
// moving around the site (or pressing the language switch) is remembered.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITE, setup } from './harness.ts';

const BROWSER = {
  'Sec-Fetch-Dest': 'document',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140',
};

test('a visitor outside Vietnam landing on a Vietnamese page goes to English', async () => {
  const t = setup();
  const res = await t.call('/about', {
    headers: { ...BROWSER, 'CF-IPCountry': 'US' },
  });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('Location'), '/en/about');
  assert.equal(res.headers.get('Cache-Control'), 'private, no-store');

  const home = await t.call('/', {
    headers: { ...BROWSER, 'CF-IPCountry': 'JP' },
  });
  assert.equal(home.headers.get('Location'), '/en');
});

test('a visitor in Vietnam landing on an English page goes to Vietnamese', async () => {
  const t = setup();
  const res = await t.call('/en/pet-desktop?x=1', {
    headers: { ...BROWSER, 'CF-IPCountry': 'VN' },
  });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('Location'), '/pet-desktop?x=1');
  const home = await t.call('/en', {
    headers: { ...BROWSER, 'CF-IPCountry': 'VN' },
  });
  assert.equal(home.headers.get('Location'), '/');
});

test('pages already in the right language are served as they are', async () => {
  const t = setup();
  const res = await t.call('/about', {
    headers: { ...BROWSER, 'CF-IPCountry': 'VN' },
  });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'asset /about');
  assert.equal(res.headers.get('Set-Cookie'), null);
});

test('moving within the site remembers the language and stops the guess', async () => {
  const t = setup();
  const res = await t.call('/about', {
    headers: { ...BROWSER, 'CF-IPCountry': 'US', Referer: `${SITE}/en/about` },
  });
  assert.equal(res.status, 200);
  assert.match(
    res.headers.get('Set-Cookie') ?? '',
    /^chilolab_lang=vi; Path=\/; Max-Age=\d+; Secure; SameSite=Lax$/,
  );

  // Coming back later from outside: the saved choice wins over the country.
  const back = await t.call('/en/about', {
    cookie: 'chilolab_lang=vi',
    headers: { ...BROWSER, 'CF-IPCountry': 'US' },
  });
  assert.equal(back.headers.get('Location'), '/about');
  const stays = await t.call('/about', {
    cookie: 'chilolab_lang=vi',
    headers: { ...BROWSER, 'CF-IPCountry': 'US' },
  });
  assert.equal(stays.status, 200);
});

test('search engines, scripts and non-pages are never redirected', async () => {
  const t = setup();
  for (const [path, headers] of [
    [
      '/about',
      { ...BROWSER, 'User-Agent': 'Googlebot/2.1', 'CF-IPCountry': 'US' },
    ],
    ['/about', { 'CF-IPCountry': 'US', Accept: 'application/json' }],
    ['/feed.xml', { ...BROWSER, 'CF-IPCountry': 'US' }],
    ['/user/login', { ...BROWSER, 'CF-IPCountry': 'US' }],
    ['/about', { ...BROWSER }],
  ] as const) {
    const res = await t.call(path, { headers });
    assert.notEqual(res.status, 302, `${path} ${JSON.stringify(headers)}`);
  }
});

test('no redirect to a page the other language does not have', async () => {
  const t = setup({
    env: {
      ASSETS: {
        async fetch(input: RequestInfo | URL) {
          const path = new URL(input instanceof Request ? input.url : input)
            .pathname;
          return new Response(`asset ${path}`, {
            status: path.startsWith('/en/') ? 404 : 200,
          });
        },
      },
    },
  });
  const res = await t.call('/notes/draft', {
    headers: { ...BROWSER, 'CF-IPCountry': 'US' },
  });
  assert.equal(res.status, 200);
});
