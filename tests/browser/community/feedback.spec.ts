// Feedback form: JSON and multipart sends, file checks, closed form and rate limit.
import { test, expect, type Page } from '@playwright/test';
import { mockApi, mockTurnstile, tokens, type Reply } from './mocks';

async function fillFeedback(page: Page) {
  await page.getByLabel('Tiêu đề ngắn').fill('Mèo đứng yên');
  await page
    .getByLabel('Chi tiết')
    .fill('Sau khi mở máy lại thì mèo không đi nữa.');
  await page
    .getByLabel('Phiên bản Windows (không bắt buộc)')
    .fill('Windows 11');
}

test('feedback: sends JSON with the Turnstile token, then clears the form', async ({
  page,
}) => {
  await mockTurnstile(page);
  let sent: Record<string, unknown> | undefined;
  await mockApi(page, {
    'POST /api/feedback': (request) => {
      sent = request.postDataJSON();
      return { status: 201, json: { status: 'received' } };
    },
  });
  await page.goto('/pet-desktop/feedback');
  await fillFeedback(page);
  await tokens(page);
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(page.locator('[data-status]')).toHaveText(
    'Cảm ơn bạn! Mình đã nhận được rồi nhé.',
  );
  expect(sent).toMatchObject({
    project: 'pet-desktop',
    locale: 'vi',
    kind: 'bug',
    summary: 'Mèo đứng yên',
    os: 'Windows 11',
    token: 'test-token',
  });
  expect(sent).not.toHaveProperty('screenshot');
  await expect(page.getByLabel('Tiêu đề ngắn')).toHaveValue('');
});

test('feedback: a screenshot goes as multipart', async ({ page }) => {
  await mockTurnstile(page);
  let type = '';
  let body = '';
  await mockApi(page, {
    'POST /api/feedback': (request) => {
      type = request.headers()['content-type'] ?? '';
      body = request.postDataBuffer()?.toString('latin1') ?? '';
      return { status: 201, json: { status: 'received' } };
    },
  });
  await page.goto('/pet-desktop/feedback');
  await fillFeedback(page);
  await tokens(page);
  await page.getByLabel('Ảnh chụp màn hình (không bắt buộc)').setInputFiles({
    name: 'shot.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  });
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(page.locator('[data-status]')).toHaveText(
    'Cảm ơn bạn! Mình đã nhận được rồi nhé.',
  );
  expect(type).toMatch(/^multipart\/form-data/);
  expect(body).toContain('name="data"');
  expect(body).toContain('name="screenshot"; filename="shot.png"');
});

test('feedback: oversized or non-image files are stopped before sending', async ({
  page,
}) => {
  await mockTurnstile(page);
  const calls = await mockApi(page, {});
  await page.goto('/pet-desktop/feedback');
  await fillFeedback(page);
  await tokens(page);
  const file = page.getByLabel('Ảnh chụp màn hình (không bắt buộc)');
  const status = page.locator('[data-status]');

  await file.setInputFiles({
    name: 'big.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(3 * 1024 * 1024 + 1),
  });
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(status).toHaveText(
    'Ảnh lớn hơn 3 MB. Hãy chọn ảnh nhỏ hơn hoặc cắt bớt.',
  );

  await file.setInputFiles({
    name: 'anim.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('GIF89a'),
  });
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(status).toHaveText('Chỉ nhận ảnh PNG, JPEG hoặc WebP.');
  expect(calls.filter((call) => call.path === '/api/feedback')).toEqual([]);
});

test('feedback: a closed form and the rate limit are explained', async ({
  page,
}) => {
  await mockTurnstile(page);
  let answer: Reply = { status: 403, json: { error: 'closed' } };
  await mockApi(page, { 'POST /api/feedback': () => answer });
  await page.goto('/pet-desktop/feedback');
  await fillFeedback(page);
  await tokens(page);
  const status = page.locator('[data-status]');
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(status).toHaveText(
    'Form góp ý đang tạm đóng. Vui lòng quay lại sau.',
  );
  answer = { status: 429, json: { error: 'rate_limited' } };
  // Each try spends the token; send again once the fresh one arrives.
  await tokens(page, 2);
  await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(status).toHaveText(
    'Bạn gửi hơi nhanh, đợi một phút rồi thử lại.',
  );
  // Nothing typed is lost after a refusal.
  await expect(page.getByLabel('Tiêu đề ngắn')).toHaveValue('Mèo đứng yên');
});
