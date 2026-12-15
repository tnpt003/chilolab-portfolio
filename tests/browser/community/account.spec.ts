// Sign-in (Google and email code), the account page and unsubscribe.
import { test, expect } from '@playwright/test';
import {
  mockApi,
  mockTurnstile,
  tokens,
  signedOut,
  member,
  owner,
  axe,
} from './mocks';

test('login: errors from the Google callback are shown', async ({ page }) => {
  await mockApi(page, { 'GET /api/me': { json: signedOut } });
  await page.goto('/user/login?error=blocked');
  await expect(page.locator('[data-error]')).toHaveText(
    'Tài khoản này đã bị khóa.',
  );
  await page.goto('/en/user/login?error=cancelled');
  await expect(page.locator('[data-error]')).not.toBeEmpty();
});

test('login: the Google button keeps a same-site return path and drops others', async ({
  page,
}) => {
  await mockApi(page, { 'GET /api/me': { json: signedOut } });
  const google = page.locator('[data-google]');
  await page.goto('/user/login?return=%2Fpet-desktop%23comments');
  await expect(google).toHaveAttribute(
    'href',
    '/api/auth/google?locale=vi&return=%2Fpet-desktop%23comments',
  );
  for (const target of ['//evil.example', 'https://evil.example']) {
    await page.goto(`/user/login?return=${encodeURIComponent(target)}`);
    await expect(google).toHaveAttribute(
      'href',
      '/api/auth/google?locale=vi&return=%2Fuser%2Faccount',
    );
  }
});

test('login: the email code flow signs in and returns to the page', async ({
  page,
}) => {
  await mockTurnstile(page);
  const bodies: Record<string, unknown>[] = [];
  await mockApi(page, {
    'GET /api/me': { json: signedOut },
    'POST /api/auth/email/start': (request) => {
      bodies.push(request.postDataJSON());
      return { json: { status: 'sent' } };
    },
    'POST /api/auth/email/verify': (request) => {
      const body = request.postDataJSON();
      bodies.push(body);
      return body.code === '123456'
        ? { json: { status: 'signed_in', return: '/pet-desktop' } }
        : { status: 400, json: { error: 'invalid_code' } };
    },
  });
  await page.goto('/user/login?return=%2Fpet-desktop');
  await page.getByLabel('Email').fill('mai@example.com');
  await tokens(page);
  await page.getByRole('button', { name: 'Gửi mã đăng nhập' }).click();
  await expect(page.locator('[data-code-sent]')).toHaveText(
    'Đã gửi mã 6 số tới mai@example.com. Kiểm tra cả hộp thư Spam.',
  );
  await expect(page.getByLabel('Mã 6 số')).toBeFocused();

  await page.getByLabel('Mã 6 số').fill('000000');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.locator('[data-email-status]')).toHaveText(
    'Mã không đúng hoặc đã hết hạn.',
  );

  await page.getByLabel('Mã 6 số').fill('123456');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/pet-desktop$/);
  expect(bodies[0]).toEqual({
    email: 'mai@example.com',
    locale: 'vi',
    token: 'test-token',
  });
  expect(bodies.at(-1)).toEqual({
    email: 'mai@example.com',
    code: '123456',
    return: '/pet-desktop',
  });
});

test('login: an account already signed in goes straight on', async ({
  page,
}) => {
  await mockApi(page, { 'GET /api/me': { json: member } });
  await page.goto('/user/login');
  await expect(page).toHaveURL(/\/user\/account$/);
});

test('account: signed-out visitors are sent to sign in, and back', async ({
  page,
}) => {
  await mockApi(page, { 'GET /api/me': { json: signedOut } });
  await page.goto('/user/account#updates');
  await expect(page).toHaveURL(
    /\/user\/login\?return=%2Fuser%2Faccount%23updates$/,
  );
});

test('account: shows the member, saves new version emails, hides the admin link', async ({
  page,
}) => {
  const saved: Record<string, unknown>[] = [];
  await mockApi(page, {
    'GET /api/me': { json: member },
    'GET /api/subscriptions': { json: { projects: [] } },
    'PUT /api/subscriptions': (request) => {
      saved.push(request.postDataJSON());
      return { json: { subscribed: true } };
    },
  });
  await page.goto('/user/account');
  await expect(page.locator('[data-email]')).toHaveText('mai@example.com');
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Mai');
  await expect(page.locator('[data-admin]')).toBeHidden();
  await page.getByRole('checkbox', { name: 'Desktop Pet' }).check();
  await expect(page.locator('[data-updates-status]')).toHaveText(
    'Đã lưu lựa chọn.',
  );
  expect(saved).toEqual([
    { project: 'pet-desktop', subscribed: true, locale: 'vi' },
  ]);
  expect(await axe(page)).toEqual([]);
});

test('account: a failed save puts the checkbox back', async ({ page }) => {
  await mockApi(page, {
    'GET /api/me': { json: member },
    'GET /api/subscriptions': { json: { projects: [] } },
    'PUT /api/subscriptions': { status: 500 },
  });
  await page.goto('/user/account');
  const box = page.getByRole('checkbox', { name: 'Desktop Pet' });
  await box.check({ force: true });
  await expect(page.locator('[data-updates-status]')).toHaveText(
    'Chưa lưu được, vui lòng thử lại.',
  );
  await expect(box).not.toBeChecked();
});

test('account: the owner gets the admin link', async ({ page }) => {
  await mockApi(page, {
    'GET /api/me': { json: owner },
    'GET /api/subscriptions': { json: { projects: [] } },
  });
  await page.goto('/user/account');
  await expect(
    page.getByRole('link', { name: 'Vào trang quản trị' }),
  ).toHaveAttribute('href', '/admin/manage');
});

test('unsubscribe: the token after # is posted once, never in the URL', async ({
  page,
}) => {
  const calls = await mockApi(page, {
    'GET /api/me': { json: signedOut },
    'POST /api/subscriptions/unsubscribe': {
      json: { status: 'unsubscribed', title: 'Desktop Pet' },
    },
  });
  await page.goto('/user/unsubscribe#unsub-token-0123456789');
  await page.getByRole('button', { name: 'Hủy nhận email' }).click();
  await expect(page.locator('[data-unsubscribe-status]')).toHaveText(
    'Đã hủy. Bạn sẽ không nhận email báo bản mới của Desktop Pet nữa.',
  );
  await expect(
    page.getByRole('button', { name: 'Hủy nhận email' }),
  ).toBeHidden();
  const post = calls.find((call) => call.method === 'POST')!;
  expect(post.request.postDataJSON()).toEqual({
    token: 'unsub-token-0123456789',
    locale: 'vi',
  });
  expect(
    calls.every((call) => !call.request.url().includes('unsub-token')),
  ).toBe(true);
});

test('unsubscribe: a missing or used token says so', async ({ page }) => {
  await mockApi(page, {
    'GET /api/me': { json: signedOut },
    'POST /api/subscriptions/unsubscribe': {
      status: 404,
      json: { error: 'not_found' },
    },
  });
  const status = page.locator('[data-unsubscribe-status]');
  await page.goto('/user/unsubscribe');
  await expect(status).toHaveText('Link hủy không đúng hoặc đã được dùng rồi.');
  await expect(
    page.getByRole('button', { name: 'Hủy nhận email' }),
  ).toBeHidden();

  // A new page load, as when the link is opened from an email.
  await page.goto('/');
  await page.goto('/user/unsubscribe#already-used-token-000000');
  await page.getByRole('button', { name: 'Hủy nhận email' }).click();
  await expect(status).toHaveText('Link hủy không đúng hoặc đã được dùng rồi.');
});
