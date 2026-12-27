import { screen, waitFor } from '@testing-library/react';
import { ShopPage } from './ShopPage.tsx';
import {
  jsonResponse,
  makeProduct,
  makeProductDto,
  makeStore,
  renderWithProviders,
} from '../../testing/test-utils.tsx';
import { addToCart } from '../../store/cartSlice.ts';

const products = [
  makeProductDto({ id: 1, title: 'Alpha' }),
  makeProductDto({ id: 2, title: 'Beta' }),
];

describe('ShopPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows a loading state, then renders the product grid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse(products))),
    );
    renderWithProviders(<ShopPage />);

    expect(screen.getByText('Loading products…')).toBeInTheDocument();
    expect(await screen.findByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
  });

  it('shows an error state when the fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({}, 500))),
    );
    renderWithProviders(<ShopPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('500');
  });

  it('does not refetch when products are already loaded', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(jsonResponse(products)));
    vi.stubGlobal('fetch', fetchMock);
    const store = makeStore();
    // Unrelated dispatch — products status stays 'idle', so the page still fetches once.
    store.dispatch(addToCart(makeProduct({ id: 99 })));
    renderWithProviders(<ShopPage />, { store });

    await screen.findByText('Alpha');
    const callsAfterLoad = fetchMock.mock.calls.length;
    // Re-render with the same store: status is 'succeeded', so no second fetch.
    renderWithProviders(<ShopPage />, { store });
    await waitFor(() => expect(fetchMock.mock.calls.length).toBe(callsAfterLoad));
  });
});
