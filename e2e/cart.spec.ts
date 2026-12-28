import { test, expect, type Page, type Route } from '@playwright/test';

/**
 * Cart journeys against the built app. The FakeStore API is intercepted —
 * E2E must be deterministic: fixed data, instant responses, no external dependency.
 */

interface TestProduct {
  id: number;
  title: string;
  price: number;
}

const LAMP: TestProduct = { id: 1, title: 'Alpha Lamp', price: 10 };
const CHAIR: TestProduct = { id: 2, title: 'Beta Chair', price: 20 };
const ALL = [LAMP, CHAIR];

function productPayload({ id, title, price }: TestProduct) {
  return {
    id,
    title,
    price,
    description: 'test product',
    category: 'test',
    image: `https://example.com/${id}.png`,
    rating: { rate: 4.5, count: 100 },
  };
}

async function stubApi(page: Page) {
  await page.route('https://fakestoreapi.com/products', (route: Route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(ALL.map(productPayload)),
    });
  });
}

test.beforeEach(async ({ page }) => {
  await stubApi(page);
  await page.goto('/');
  await expect(page.getByText('Alpha Lamp')).toBeVisible();
});

test('add to cart, change quantity, remove — flyout totals stay in sync', async ({ page }) => {
  const cart = page.getByRole('complementary', { name: 'Cart' });

  // Add the lamp — count and total appear in the flyout.
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$10.00');

  // Increase quantity — total scales.
  await cart.getByRole('button', { name: /increase quantity of alpha lamp/iu }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('2');
  await expect(cart.getByTestId('cart-total')).toHaveText('$20.00');

  // Add the chair too, then remove the lamp line entirely.
  await page.getByRole('button', { name: 'Add to cart' }).nth(1).click();
  await expect(cart.getByTestId('cart-total')).toHaveText('$40.00');
  await cart.getByRole('button', { name: /remove alpha lamp from cart/iu }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$20.00');
});

test('cart persists across navigation and page reload', async ({ page }) => {
  const cart = page.getByRole('complementary', { name: 'Cart' });

  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');

  // Navigate to About — the flyout lives in the layout, outside the routed outlet.
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');

  // Reload — localStorage restores the cart.
  await page.reload();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$10.00');
});
