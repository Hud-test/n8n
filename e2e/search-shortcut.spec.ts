import { expect, test } from '@playwright/test';

test('the / key moves to the search box, and can still be typed in it', async ({ page }) => {
  await page.goto('/');
  const search = page.getByLabel('Search products');
  await expect(page.getByRole('article')).toHaveCount(12);
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await page.keyboard.type('a/b');
  await expect(search).toHaveValue('a/b');
});
