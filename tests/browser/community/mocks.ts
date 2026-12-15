// Mocks shared by the community tests. `astro preview` serves only the static
// build, so the Worker API (/api/*) and Cloudflare Turnstile are mocked per
// test with page.route; the Worker itself is covered by tests/worker.
import { type Page, type Request } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export type Reply = { status?: number; json?: unknown };
export type Handler = Reply | ((request: Request) => Reply);

/**
 * Answers /api/* from a "METHOD /path" table (query string ignored) and
 * records every call. Anything not in the table gets a 404, as the Worker does.
 */
export async function mockApi(page: Page, table: Record<string, Handler>) {
  const calls: { method: string; path: string; request: Request }[] = [];
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const key = `${request.method()} ${url.pathname}`;
    calls.push({ method: request.method(), path: url.pathname, request });
    const handler = table[key];
    const reply =
      typeof handler === 'function'
        ? handler(request)
        : (handler ?? { status: 404, json: { error: 'not_found' } });
    await route.fulfill({
      status: reply.status ?? 200,
      contentType: 'application/json',
      body: JSON.stringify(reply.json ?? {}),
    });
  });
  return calls;
}

/**
 * Turnstile that passes at once. Like the real widget, it hands out a fresh
 * token after reset(); window.__tokens counts the tokens issued.
 */
export async function mockTurnstile(page: Page) {
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.__tokens = 0;
      window.turnstile = {
        render(el, options) {
          window.__widget = options;
          setTimeout(() => { options.callback('test-token'); window.__tokens++; });
          return 'widget';
        },
        reset() {
          const options = window.__widget;
          if (options) setTimeout(() => { options.callback('test-token'); window.__tokens++; });
        },
      };`,
    }),
  );
}

/** Waits until Turnstile has issued at least `count` tokens. */
export const tokens = (page: Page, count = 1) =>
  page.waitForFunction(
    (n) => ((window as unknown as { __tokens?: number }).__tokens ?? 0) >= n,
    count,
  );

export const signedOut = {
  user: null,
  providers: { google: true, email: true },
};
export const member = {
  user: { displayName: 'Mai', email: 'mai@example.com', owner: false },
  providers: { google: true, email: true },
};
export const owner = {
  user: { displayName: 'Phát', email: 'owner@example.com', owner: true },
  pending: { held: 2, feedback: 1 },
  providers: { google: true, email: true },
};
export const comment = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  author: 'Lan',
  owner: false,
  mine: false,
  reason: null,
  state: 'published',
  body: 'Con mèo dễ thương quá',
  version: '1.5.0',
  createdAt: '2026-11-20T08:00:00Z',
  editedAt: null,
  replies: [],
  ...extra,
});
export const page1 = (
  comments: unknown[],
  extra: Record<string, unknown> = {},
) => ({
  page: 1,
  pages: 1,
  total: comments.length,
  signedIn: false,
  moderator: false,
  open: true,
  maxLength: 2000,
  comments,
  ...extra,
});
export const axe = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
    .then((result) => result.violations);
