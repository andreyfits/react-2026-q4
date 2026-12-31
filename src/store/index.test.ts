import { createAppStore, store } from './index.ts';
import { addToCart, clearCart, selectCartCount } from './cartSlice.ts';
import { makeProduct } from '../testing/test-utils.tsx';
import type { RootState } from './index.ts';

/**
 * The singleton store wires cart → localStorage via subscribe.
 * These tests exercise that wiring directly — component tests use fresh stores
 * that intentionally have no persistence side-effects.
 */
describe('store persistence wiring', () => {
  afterEach(() => {
    store.dispatch(clearCart());
    localStorage.clear();
  });

  it('writes the cart to localStorage when it changes', () => {
    store.dispatch(addToCart(makeProduct({ id: 1, title: 'Persisted' })));

    const raw = localStorage.getItem('mini-shop-cart');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).items['1'].product.title).toBe('Persisted');
  });

  it('does not rewrite storage for unrelated dispatches', () => {
    const before = localStorage.getItem('mini-shop-cart');
    // A products-slice dispatch leaves the cart untouched — the serialized
    // comparison in the subscriber skips the write entirely.
    store.dispatch({ type: 'products/load/fulfilled', payload: [] });
    expect(localStorage.getItem('mini-shop-cart')).toBe(before);
  });

  it('restores a persisted cart when the store is created', () => {
    const product = makeProduct({ id: 5, title: 'Restored' });
    localStorage.setItem(
      'mini-shop-cart',
      JSON.stringify({ items: { 5: { product, quantity: 3 } } }),
    );

    const restored = createAppStore();
    expect(selectCartCount(restored.getState() as RootState)).toBe(3);
  });
});
