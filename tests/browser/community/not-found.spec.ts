// The 404 page and the privacy section the Desktop Pet EULA links to.
import { test, expect } from '@playwright/test';
import { axe } from './mocks';

test('unknown pages get the bilingual 404 with a real 404 status', async ({
  page,
}) => {
  const response = await page.goto('/khong-co-trang-nay');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Trang này chưa có ở đây.');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(
    page.getByRole('link', { name: 'Về trang chủ' }),
  ).toHaveAttribute('href', '/');
  await expect(
    page.getByRole('link', { name: 'Home in English' }),
  ).toHaveAttribute('href', '/en');
  expect(await axe(page)).toEqual([]);
});

test('/privacy#desktop-pet, which the Desktop Pet EULA links to, lands on the app section', async ({
  page,
}) => {
  for (const path of ['/privacy', '/en/privacy']) {
    await page.goto(`${path}#desktop-pet`);
    const target = page.locator('#desktop-pet');
    await expect(target).toHaveCount(1);
    await expect(target).toBeInViewport();
    expect(await target.evaluate((node) => node.tagName)).toBe('H2');
  }
});
