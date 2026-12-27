import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from './ProductCard.tsx';
import { makeProduct, renderWithProviders } from '../../testing/test-utils.tsx';
import { selectCartCount } from '../../store/cartSlice.ts';
import type { RootState } from '../../store/index.ts';

const product = makeProduct({ id: 7, title: 'Fancy Lamp', price: 42.5 });

describe('ProductCard', () => {
  it('renders title, category, rating and price', () => {
    renderWithProviders(<ProductCard product={product} />);
    expect(screen.getByText('Fancy Lamp')).toBeInTheDocument();
    expect(screen.getByText(/test · ★ 4\.5/u)).toBeInTheDocument();
    expect(screen.getByText('$42.50')).toBeInTheDocument();
  });

  it('adds the product to the cart on click', async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<ProductCard product={product} />);

    await user.click(screen.getByRole('button', { name: 'Add to cart' }));

    expect(selectCartCount(store.getState() as RootState)).toBe(1);
  });
});
