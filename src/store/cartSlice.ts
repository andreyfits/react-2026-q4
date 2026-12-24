import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { CartLine, Product } from '../core/types.ts';

/** Cart lines keyed by product id — O(1) add/increment/remove. */
export interface CartState {
  items: Record<number, CartLine>;
}

const initialState: CartState = { items: {} };

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    /** Adds a product or increments its quantity when already in the cart. */
    addToCart(state, action: PayloadAction<Product>) {
      const product = action.payload;
      const existing = state.items[product.id];
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items[product.id] = { product, quantity: 1 };
      }
    },
    removeFromCart(state, action: PayloadAction<number>) {
      delete state.items[action.payload];
    },
    /** Sets an absolute quantity; values below 1 remove the line. */
    setQuantity(state, action: PayloadAction<{ id: number; quantity: number }>) {
      const { id, quantity } = action.payload;
      const line = state.items[id];
      if (!line) {
        return;
      }
      if (quantity < 1) {
        delete state.items[id];
      } else {
        line.quantity = quantity;
      }
    },
    clearCart(state) {
      state.items = {};
    },
  },
});

export const { addToCart, removeFromCart, setQuantity, clearCart } = cartSlice.actions;
export const cartReducer = cartSlice.reducer;

export const selectCartItems = (state: { cart: CartState }) => Object.values(state.cart.items);
export const selectCartCount = (state: { cart: CartState }) =>
  Object.values(state.cart.items).reduce((sum, line) => sum + line.quantity, 0);
export const selectCartTotal = (state: { cart: CartState }) =>
  Object.values(state.cart.items).reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  );
export const selectCartQuantity = (id: number) => (state: { cart: CartState }) =>
  state.cart.items[id]?.quantity ?? 0;
