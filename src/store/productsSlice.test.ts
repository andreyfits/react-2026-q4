import {
  loadProducts,
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from './productsSlice.ts';
import { makeStore, jsonResponse } from '../testing/test-utils.tsx';
import type { RootState } from './index.ts';

const dto = {
  id: 1,
  title: 'Backpack',
  price: 109.95,
  description: 'desc',
  category: "men's clothing",
  image: 'https://example.com/1.jpg',
  rating: { rate: 3.9, count: 120 },
};

describe('productsSlice', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads products through the thunk and maps them into domain shape', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse([dto]))),
    );
    const store = makeStore();

    await store.dispatch(loadProducts());

    const state = store.getState() as RootState;
    expect(selectProductsStatus(state)).toBe('succeeded');
    expect(selectProducts(state)).toEqual([
      {
        id: 1,
        title: 'Backpack',
        price: 109.95,
        category: "men's clothing",
        image: 'https://example.com/1.jpg',
        rating: 3.9,
      },
    ]);
    expect(selectProductsError(state)).toBeNull();
  });

  it('marks the state failed when the request rejects', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({}, 500))),
    );
    const store = makeStore();

    await store.dispatch(loadProducts());

    const state = store.getState() as RootState;
    expect(selectProductsStatus(state)).toBe('failed');
    expect(selectProductsError(state)).toContain('500');
  });

  it('falls back to a generic message when the rejection carries no error message', () => {
    const store = makeStore();
    store.dispatch(loadProducts.rejected({ name: 'Error' } as never, 'req-1', undefined));

    const state = store.getState() as RootState;
    expect(selectProductsStatus(state)).toBe('failed');
    expect(selectProductsError(state)).toBe('Failed to load products');
  });
});
