import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartFlyout } from './CartFlyout.tsx';
import { makeProduct, makeStore, renderWithProviders } from '../../testing/test-utils.tsx';
import { addToCart } from '../../store/cartSlice.ts';
import type { CartState } from '../../store/cartSlice.ts';

const lamp = makeProduct({ id: 7, title: 'Fancy Lamp', price: 10 });
const chair = makeProduct({ id: 8, title: 'Wooden Chair', price: 20 });

function cartWith(...products: ReturnType<typeof makeProduct>[]): CartState {
  return {
    items: Object.fromEntries(products.map((p) => [p.id, { product: p, quantity: 1 }])),
  };
}

/** The drawer is closed by default — open it before asserting its content. */
async function openCart() {
  await userEvent.click(screen.getByRole('button', { name: 'Open cart' }));
}

describe('CartFlyout', () => {
  it('is closed by default and toggles via the summary button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CartFlyout />);

    // Closed: no drawer, but the summary button shows count and total.
    expect(screen.queryByRole('complementary', { name: 'Cart' })).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-toggle-count')).toHaveTextContent('0');

    await user.click(screen.getByRole('button', { name: 'Open cart' }));
    expect(screen.getByRole('complementary', { name: 'Cart' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close cart drawer' }));
    expect(screen.queryByRole('complementary', { name: 'Cart' })).not.toBeInTheDocument();
  });

  it('closes via the backdrop', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CartFlyout />);
    await openCart();

    await user.click(screen.getByRole('button', { name: 'Close cart' }));
    expect(screen.queryByRole('complementary', { name: 'Cart' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open cart' })).toBeInTheDocument();
  });

  it('shows the empty state when the cart has no items', async () => {
    renderWithProviders(<CartFlyout />);
    await openCart();
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
    expect(screen.getByTestId('cart-count')).toHaveTextContent('0');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$0.00');
  });

  it('lists lines with per-line totals and the grand total', async () => {
    const store = makeStore(cartWith(lamp, chair));
    renderWithProviders(<CartFlyout />, { store });
    await openCart();

    expect(screen.getByText('Fancy Lamp')).toBeInTheDocument();
    expect(screen.getByText('Wooden Chair')).toBeInTheDocument();
    expect(screen.getByTestId('cart-count')).toHaveTextContent('2');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$30.00');
  });

  it('increments and decrements quantity through the controls', async () => {
    const user = userEvent.setup();
    const store = makeStore(cartWith(lamp));
    renderWithProviders(<CartFlyout />, { store });
    await openCart();

    await user.click(screen.getByRole('button', { name: /increase quantity of fancy lamp/iu }));
    expect(screen.getByTestId('cart-count')).toHaveTextContent('2');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$20.00');

    await user.click(screen.getByRole('button', { name: /decrease quantity of fancy lamp/iu }));
    expect(screen.getByTestId('cart-count')).toHaveTextContent('1');
  });

  it('removes a line entirely', async () => {
    const user = userEvent.setup();
    const store = makeStore(cartWith(lamp, chair));
    renderWithProviders(<CartFlyout />, { store });
    await openCart();

    await user.click(screen.getByRole('button', { name: /remove wooden chair from cart/iu }));

    expect(screen.queryByText('Wooden Chair')).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$10.00');
  });

  it('decrementing to zero removes the line', async () => {
    const user = userEvent.setup();
    const store = makeStore(cartWith(lamp));
    renderWithProviders(<CartFlyout />, { store });
    await openCart();

    await user.click(screen.getByRole('button', { name: /decrease quantity of fancy lamp/iu }));

    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
  });

  it('reflects store updates dispatched elsewhere', async () => {
    const store = makeStore();
    renderWithProviders(<CartFlyout />, { store });
    await openCart();
    act(() => {
      store.dispatch(addToCart(chair));
    });
    expect(screen.getByTestId('cart-count')).toHaveTextContent('1');
  });
});
