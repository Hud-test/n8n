import { expect, test } from '@playwright/test';

test('save a product, keep it after a reload, and remove it', async ({ page }) => {
  await page.goto('/products/12');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.getByRole('link', { name: 'Wishlist (1)' }).click();
  await expect(page).toHaveTitle('Wishlist · Demo Shop');
  await expect(page.getByRole('article')).toHaveCount(1);

  await page.getByRole('button', { name: 'Add Kite to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Kite from wishlist' }).click();
  await expect(page.getByText('Your wishlist is empty')).toBeVisible();
});

test('ignores damaged data in the browser storage', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wishlist', '{"broken":'));
  await page.goto('/wishlist');
  await expect(page.getByText('Your wishlist is empty')).toBeVisible();
});
