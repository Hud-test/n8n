import { expect, test } from '@playwright/test';

test('the lab shows metrics for a failed request', async ({ page }) => {
  await page.goto('/lab');
  await page.getByRole('button', { name: 'Server error' }).click();
  await expect(page.locator('pre')).toContainText('Internal server error');
  await page.getByRole('button', { name: 'Refresh metrics' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'GET /api/lab/error' })).toBeVisible();
});
