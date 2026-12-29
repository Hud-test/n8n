import { expect, test } from '@playwright/test';

test('search, fill the cart, and place an order', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(12);
  await page.getByLabel('Search products').fill('lamp');
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add Desk Lamp to cart' }).click();

  await page.getByRole('link', { name: 'Cart (1)' }).click();
  await page.getByRole('button', { name: 'One more Desk Lamp' }).click();
  await expect(page.locator('tfoot')).toContainText('$78.00');
  await page.getByLabel('Name for the order').fill('Playwright');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page).toHaveURL('/orders');
  const row = page.getByRole('row').filter({ hasText: 'Playwright' });
  await expect(row).toContainText('$78.00');
  await expect(page.getByRole('link', { name: 'Cart (0)' })).toBeVisible();
});

test('the cart survives a reload', async ({ page }) => {
  await page.goto('/products/1');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
});

test('a status change is saved', async ({ page, request }) => {
  const created = await request.post('/api/orders', {
    data: { customer: 'Status test', items: [{ productId: 1, quantity: 1 }] },
  });
  const { id } = await created.json();
  await page.goto('/orders');
  const status = page.getByLabel(`Status of order ${id}`);
  const saved = page.waitForResponse((res) => res.request().method() === 'PATCH');
  await status.selectOption('shipped');
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(status).toHaveValue('shipped');
});

test('the dashboard shows the best sellers', async ({ page, request }) => {
  await request.post('/api/orders', { data: { customer: 'Stats test', items: [{ productId: 12, quantity: 99 }] } });
  await page.goto('/dashboard');
  await expect(page.locator('.bar').first()).toContainText('Kite');
});

test('the lab reports a server error and throws a page error', async ({ page }) => {
  await page.goto('/lab');
  await page.getByRole('button', { name: 'Server error' }).click();
  await expect(page.locator('pre')).toContainText('Internal server error');
  const crash = page.waitForEvent('pageerror');
  await page.getByRole('button', { name: 'Crash the page' }).click();
  expect((await crash).message).toBe('Demo frontend crash');
});
