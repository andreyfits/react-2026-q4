import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App.tsx';
import { jsonResponse, makeProductDto, renderWithProviders } from './testing/test-utils.tsx';
import { selectCartCount } from './store/cartSlice.ts';
import type { RootState } from './store/index.ts';

const products = [
  makeProductDto({ id: 1, title: 'Alpha Lamp', price: 10 }),
  makeProductDto({ id: 2, title: 'Beta Chair', price: 20 }),
];

function stubProductsApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(jsonResponse(products))),
  );
}

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('renders the shop with products and the cart summary', async () => {
    stubProductsApi();
    renderWithProviders(<App />);

    expect(await screen.findByText('Alpha Lamp')).toBeInTheDocument();
    // The drawer is closed by default; the summary button shows count and total.
    expect(screen.queryByRole('complementary', { name: 'Cart' })).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-toggle-count')).toHaveTextContent('0');

    await userEvent.click(screen.getByRole('button', { name: 'Open cart' }));
    expect(screen.getByRole('complementary', { name: 'Cart' })).toBeInTheDocument();
    expect(screen.getByTestId('cart-count')).toHaveTextContent('0');
  });

  it('adds a product to the cart and the flyout reflects it', async () => {
    const user = userEvent.setup();
    stubProductsApi();
    renderWithProviders(<App />);

    await screen.findByText('Alpha Lamp');
    await user.click(screen.getAllByRole('button', { name: 'Add to cart' })[0]!);

    expect(screen.getByTestId('cart-toggle-count')).toHaveTextContent('1');
    await user.click(screen.getByRole('button', { name: 'Open cart' }));
    expect(screen.getByTestId('cart-count')).toHaveTextContent('1');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$10.00');
  });

  it('keeps the cart across navigation between routes', async () => {
    const user = userEvent.setup();
    stubProductsApi();
    const { store } = renderWithProviders(<App />);

    await screen.findByText('Alpha Lamp');
    await user.click(screen.getAllByRole('button', { name: 'Add to cart' })[0]!);
    expect(screen.getByTestId('cart-toggle-count')).toHaveTextContent('1');

    await user.click(screen.getByRole('link', { name: 'About' }));
    expect(await screen.findByRole('heading', { name: 'About' })).toBeInTheDocument();
    // The summary lives in the layout — outside the routed outlet — so it survives.
    expect(screen.getByTestId('cart-toggle-count')).toHaveTextContent('1');
    expect(selectCartCount(store.getState() as RootState)).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Open cart' }));
    expect(screen.getByTestId('cart-count')).toHaveTextContent('1');
  });

  it('toggles the theme from the header', async () => {
    const user = userEvent.setup();
    stubProductsApi();
    renderWithProviders(<App />);

    await screen.findByText('Alpha Lamp');
    await user.click(screen.getByRole('button', { name: /dark theme/iu }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('shows the 404 page for unknown routes with a way back', async () => {
    stubProductsApi();
    renderWithProviders(<App />, { initialEntries: ['/nope'] });

    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to the shop/iu })).toBeInTheDocument();
  });
});
