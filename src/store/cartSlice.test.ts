import {
  addToCart,
  cartReducer,
  clearCart,
  removeFromCart,
  selectCartCount,
  selectCartItems,
  selectCartQuantity,
  selectCartTotal,
  setQuantity,
} from './cartSlice.ts';
import { makeProduct } from '../testing/test-utils.tsx';
import type { RootState } from './index.ts';

const productA = makeProduct({ id: 1, price: 10 });
const productB = makeProduct({ id: 2, price: 20 });

function stateWithCart() {
  let state = cartReducer(undefined, { type: '@@init' });
  state = cartReducer(state, addToCart(productA));
  state = cartReducer(state, addToCart(productB));
  state = cartReducer(state, addToCart(productA));
  return state;
}

describe('cartSlice reducers', () => {
  it('adds a new product with quantity 1', () => {
    const state = cartReducer(undefined, addToCart(productA));
    expect(state.items[1]).toEqual({ product: productA, quantity: 1 });
  });

  it('increments quantity when the product is already in the cart', () => {
    const state = stateWithCart();
    expect(state.items[1]?.quantity).toBe(2);
    expect(state.items[2]?.quantity).toBe(1);
  });

  it('removes a line by product id', () => {
    const state = cartReducer(stateWithCart(), removeFromCart(1));
    expect(state.items[1]).toBeUndefined();
    expect(state.items[2]).toBeDefined();
  });

  it('sets an absolute quantity', () => {
    const state = cartReducer(stateWithCart(), setQuantity({ id: 2, quantity: 5 }));
    expect(state.items[2]?.quantity).toBe(5);
  });

  it('removes the line when quantity drops below 1', () => {
    const state = cartReducer(stateWithCart(), setQuantity({ id: 1, quantity: 0 }));
    expect(state.items[1]).toBeUndefined();
  });

  it('ignores setQuantity for an unknown product', () => {
    const before = stateWithCart();
    const state = cartReducer(before, setQuantity({ id: 999, quantity: 3 }));
    expect(state).toEqual(before);
  });

  it('clears the whole cart', () => {
    const state = cartReducer(stateWithCart(), clearCart());
    expect(state.items).toEqual({});
  });
});

describe('cartSlice selectors', () => {
  const root = { cart: stateWithCart() } as RootState;

  it('selectCartItems returns all lines', () => {
    expect(selectCartItems(root)).toHaveLength(2);
  });

  it('selectCartCount sums quantities', () => {
    expect(selectCartCount(root)).toBe(3);
  });

  it('selectCartTotal sums price × quantity', () => {
    expect(selectCartTotal(root)).toBe(10 * 2 + 20 * 1);
  });

  it('selectCartQuantity returns the line quantity or 0', () => {
    expect(selectCartQuantity(1)(root)).toBe(2);
    expect(selectCartQuantity(999)(root)).toBe(0);
  });
});
