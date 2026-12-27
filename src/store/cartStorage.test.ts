import { loadCart, saveCart } from './cartStorage.ts';
import { makeProduct } from '../testing/test-utils.tsx';
import type { CartState } from './cartSlice.ts';

const KEY = 'mini-shop-cart';

const cart: CartState = {
  items: {
    1: { product: makeProduct({ id: 1 }), quantity: 2 },
  },
};

describe('cartStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns undefined when nothing is stored', () => {
    expect(loadCart()).toBeUndefined();
  });

  it('round-trips a saved cart', () => {
    saveCart(cart);
    expect(loadCart()).toEqual(cart);
  });

  it('returns undefined for malformed JSON', () => {
    localStorage.setItem(KEY, '{not json');
    expect(loadCart()).toBeUndefined();
  });

  it('returns undefined for JSON without an items object', () => {
    localStorage.setItem(KEY, JSON.stringify({ items: 'nope' }));
    expect(loadCart()).toBeUndefined();
  });

  it('returns undefined for a non-object payload', () => {
    localStorage.setItem(KEY, JSON.stringify(42));
    expect(loadCart()).toBeUndefined();
  });
});
