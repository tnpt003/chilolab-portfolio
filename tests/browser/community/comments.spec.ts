// Comments: reading, posting, refusals, closed comments, API down, owner moderation.
import { test, expect } from '@playwright/test';
import { mockApi, signedOut, member, owner, comment, page1 } from './mocks';

test('comments: signed-out visitors read comments and get a sign-in link back to them', async ({
  page,
}) => {
  await mockApi(page, {
    'GET /api/me': { json: signedOut },
    'GET /api/comments': { json: page1([comment()]) },
  });
  await page.goto('/pet-desktop/versions/1.5.0');
  const section = page.locator('#comments');
  await expect(section.locator('.comment-body')).toHaveText(
    'Con mèo dễ thương quá',
  );
  await expect(section.locator('textarea')).toHaveCount(0);
  const signIn = section.getByRole('link', { name: 'Đăng nhập để bình luận' });
  await expect(signIn).toHaveAttribute(
    'href',
    '/user/login?return=%2Fpet-desktop%2Fversions%2F1.5.0%23comments',
  );
  await expect(section.getByRole('button', { name: 'Trả lời' })).toHaveCount(0);
});

test('comments: a signed-in member posts, and a held comment says so', async ({
  page,
}) => {
  let posted: Record<string, unknown> | undefined;
  await mockApi(page, {
    'GET /api/me': { json: member },
    'GET /api/comments': () => ({
      json: page1(
        posted
          ? [
              comment({
                id: 2,
                author: 'Mai',
                mine: true,
                state: 'held',
                body: posted.body,
              }),
            ]
          : [],
        { signedIn: true },
      ),
    }),
    'POST /api/comments': (request) => {
      posted = request.postDataJSON();
      return {
        status: 201,
        json: { comment: comment({ id: 2, state: 'held', mine: true }) },
      };
    },
  });
  await page.goto('/pet-desktop/versions/1.5.0');
  const section = page.locator('#comments');
  await expect(section.locator('.comment-as')).toContainText('Mai');
  await section.getByRole('textbox').fill('Bản này chạy mượt');
  await section.getByRole('button', { name: 'Gửi' }).click();
  await expect(section.locator('.form-status')).toHaveText(
    'Bình luận đang được giữ lại để xem xét và sẽ hiện sau khi được duyệt.',
  );
  expect(posted).toEqual({
    project: 'pet-desktop',
    version: '1.5.0',
    body: 'Bản này chạy mượt',
    locale: 'vi',
  });
  await expect(section.locator('.comment-held')).toHaveText(
    'Đang chờ duyệt — chỉ bạn thấy bình luận này.',
  );
  await expect(section.getByRole('textbox')).toHaveValue('');
});

test('comments: server refusals are explained, not swallowed', async ({
  page,
}) => {
  await mockApi(page, {
    'GET /api/me': { json: member },
    'GET /api/comments': { json: page1([], { signedIn: true }) },
    'POST /api/comments': { status: 429, json: { error: 'hourly_limit' } },
  });
  await page.goto('/pet-desktop/versions/1.5.0');
  const section = page.locator('#comments');
  await section.getByRole('textbox').fill('Thêm một bình luận');
  await section.getByRole('button', { name: 'Gửi' }).click();
  await expect(section.locator('.form-status')).toHaveText(
    'Bạn đã bình luận nhiều trong giờ qua, vui lòng quay lại sau.',
  );
});

test('comments: closed comments show a notice instead of the form', async ({
  page,
}) => {
  await mockApi(page, {
    'GET /api/me': { json: member },
    'GET /api/comments': { json: page1([comment()], { open: false }) },
  });
  await page.goto('/pet-desktop/versions/1.5.0');
  const section = page.locator('#comments');
  await expect(section.locator('.comment-as')).toHaveText(
    'Bình luận mới đang tạm đóng.',
  );
  await expect(section.getByRole('textbox')).toHaveCount(0);
  await expect(section.getByRole('button', { name: 'Trả lời' })).toHaveCount(0);
});

test('comments: when the API is down the page says so', async ({ page }) => {
  await mockApi(page, {
    'GET /api/me': { status: 500 },
    'GET /api/comments': { status: 500, json: { error: 'server_error' } },
  });
  await page.goto('/pet-desktop/versions/1.5.0');
  await expect(page.locator('#comments [data-state]')).toHaveText(
    'Chưa tải được bình luận. Vui lòng thử lại sau.',
  );
});

test('comments: the owner sees held comments with approve and remove', async ({
  page,
}) => {
  const calls = await mockApi(page, {
    'GET /api/me': { json: owner },
    'GET /api/comments': {
      json: page1(
        [comment({ state: 'held', reason: 'words', body: 'Nội dung bị giữ' })],
        { moderator: true, signedIn: true },
      ),
    },
    'POST /api/comments/1/approve': { json: { status: 'published' } },
  });
  await page.goto('/pet-desktop/versions/1.5.0');
  const section = page.locator('#comments');
  await expect(section.locator('.comment-held')).toContainText(
    'Đang bị giữ chờ duyệt',
  );
  await expect(section.getByRole('button', { name: 'Gỡ' })).toBeVisible();
  await section.getByRole('button', { name: 'Duyệt' }).click();
  await expect
    .poll(() => calls.some((call) => call.path === '/api/comments/1/approve'))
    .toBe(true);
});
