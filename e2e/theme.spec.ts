import { test, expect, type Page, type Route } from '@playwright/test';

/** Theme toggle journey — the API is stubbed so the page renders deterministically. */

async function stubApi(page: Page) {
  await page.route('https://fakestoreapi.com/products', (route: Route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 1,
          title: 'Alpha Lamp',
          price: 10,
          description: 'test product',
          category: 'test',
          image: 'https://example.com/1.png',
          rating: { rate: 4.5, count: 100 },
        },
      ]),
    });
  });
}

test('theme toggle switches the whole app between light and dark', async ({ page }) => {
  await stubApi(page);
  await page.goto('/');
  await expect(page.getByText('Alpha Lamp')).toBeVisible();

  const toggle = page.getByRole('button', { name: /dark theme/iu });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // The toggle label flips to offer the way back.
  await expect(page.getByRole('button', { name: /light theme/iu })).toBeVisible();

  // The choice is persisted — it survives a reload.
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: /light theme/iu })).toBeVisible();

  await page.getByRole('button', { name: /light theme/iu }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
