// The owner bar: hidden from visitors, shown to the owner, on-page editing.
import { test, expect } from '@playwright/test';
import { mockApi, member, owner } from './mocks';

test('owner bar: visitors never ask /api/me and never see it', async ({
  page,
}) => {
  const calls = await mockApi(page, {
    'GET /api/me': { json: owner },
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(calls.filter((call) => call.path === '/api/me')).toEqual([]);
  await expect(page.locator('[data-owner-bar]')).toBeHidden();
  await expect(page.locator('.edit-pin')).toHaveCount(0);
});

test('owner bar: the hint cookie alone shows nothing; the owner answer does', async ({
  page,
}) => {
  // Browsers refuse __Host- cookies over plain http, so the page reads the
  // hint cookie the owner's browser would hold on https://chilolab.com.
  await page.addInitScript(() =>
    Object.defineProperty(Document.prototype, 'cookie', {
      get: () => '__Host-chilolab_admin=1',
      set: () => {},
    }),
  );
  let answer: unknown = member;
  await mockApi(page, { 'GET /api/me': () => ({ json: answer }) });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-owner-bar]')).toBeHidden();
  await expect(page.locator('.edit-pin')).toHaveCount(0);

  answer = owner;
  await page.reload();
  const bar = page.locator('[data-owner-bar]');
  await expect(bar).toBeVisible();
  await expect(bar).toContainText('2 bình luận chờ duyệt · 1 góp ý mới');
  await expect(page.locator('.edit-pin').first()).toBeVisible();
});

test('owner bar: text edited on the page is saved and can be published', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Document.prototype, 'cookie', {
      get: () => '__Host-chilolab_admin=1',
      set: () => {},
    }),
  );
  let pending = 0;
  const calls = await mockApi(page, {
    'GET /api/me': { json: owner },
    'GET /api/live': () => ({ json: { pending, edits: [] } }),
    'POST /api/live': () => ({ json: { status: 'saved', pending: ++pending } }),
    'POST /api/live/publish': () => {
      pending = 0;
      return { json: { status: 'published', sha: 'abc', pending } };
    },
  });
  await page.goto('/');
  const bar = page.locator('[data-owner-bar]');
  const toggle = bar.locator('[data-live-toggle]');
  await expect(toggle).toHaveText('Sửa trên trang');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toHaveText('Xong');

  const title = page.locator('h1[data-cms]');
  await title.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Tiêu đề mới');
  await page.keyboard.press('Enter');
  await expect(bar).toContainText('Đã lưu, khách thấy ngay.');
  const saved = calls.find(
    (call) => call.method === 'POST' && call.path === '/api/live',
  )!;
  expect(saved.request.postDataJSON()).toEqual({
    key: 'src/content/ui/vi.yml#site.title',
    value: 'Tiêu đề mới',
  });
  await expect(title).toHaveText('Tiêu đề mới');

  // Esc puts the text back and saves nothing.
  const intro = page.locator('.lead[data-cms]').first();
  const before = await intro.textContent();
  await intro.click();
  await page.keyboard.type(' thêm');
  await page.keyboard.press('Escape');
  await expect(intro).toHaveText(before!);
  expect(
    calls.filter((call) => call.path === '/api/live' && call.method === 'POST'),
  ).toHaveLength(1);

  const publish = bar.getByRole('button', { name: 'Xuất bản (1)' });
  await publish.click();
  await expect(bar).toContainText('Đã xuất bản');
  await expect(publish).toBeHidden();

  // Done: the text is no longer editable.
  await toggle.click();
  await expect(title).not.toHaveAttribute('contenteditable', /.*/);
});
