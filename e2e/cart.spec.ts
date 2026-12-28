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

  // Add the lamp — the summary button reflects it.
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(page.getByTestId('cart-toggle-count')).toHaveText('1');

  // Open the drawer — count and total appear.
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$10.00');

  // Increase quantity — total scales.
  await cart.getByRole('button', { name: /increase quantity of alpha lamp/iu }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('2');
  await expect(cart.getByTestId('cart-total')).toHaveText('$20.00');

  // Close the drawer, add the chair, reopen — total scales again.
  await page
    .getByRole('button', { name: 'Close cart', exact: true })
    .click({ position: { x: 10, y: 400 } });
  await page.getByRole('button', { name: 'Add to cart' }).nth(1).click();
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-total')).toHaveText('$40.00');
  await cart.getByRole('button', { name: /remove alpha lamp from cart/iu }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$20.00');
});

test('cart persists across navigation and page reload', async ({ page }) => {
  const cart = page.getByRole('complementary', { name: 'Cart' });

  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');

  // Close the drawer, then navigate to About — the summary lives in the layout,
  // outside the routed outlet, so it survives route changes.
  await page
    .getByRole('button', { name: 'Close cart', exact: true })
    .click({ position: { x: 10, y: 400 } });
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(page.getByTestId('cart-toggle-count')).toHaveText('1');

  // The drawer reopens on demand with the same contents.
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');

  // Reload — localStorage restores the cart; the drawer reopens on demand.
  await page.reload();
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$10.00');
});

test('on mobile the cart is a drawer that does not cover the products', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cart = page.getByRole('complementary', { name: 'Cart' });

  // Products stay visible — the drawer is closed until toggled.
  await expect(page.getByText('Alpha Lamp')).toBeVisible();
  await expect(cart).toHaveCount(0);

  // Open the drawer via the summary button.
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('0');

  // Close via the backdrop (click left of the drawer), add to cart, reopen.
  await page
    .getByRole('button', { name: 'Close cart', exact: true })
    .click({ position: { x: 10, y: 400 } });
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.getByRole('button', { name: 'Open cart' }).click();
  await expect(cart.getByTestId('cart-count')).toHaveText('1');
  await expect(cart.getByTestId('cart-total')).toHaveText('$10.00');
});
