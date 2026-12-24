import { configureStore } from '@reduxjs/toolkit';
import { cartReducer, type CartState } from './cartSlice.ts';
import { loadCart, saveCart } from './cartStorage.ts';
import { productsReducer } from './productsSlice.ts';

/** Builds a store with cart persistence wired: restored on creation, saved on change. */
export function createAppStore() {
  const persistedCart = loadCart();
  const appStore = configureStore({
    reducer: {
      products: productsReducer,
      cart: cartReducer,
    },
    preloadedState: persistedCart ? { cart: persistedCart } : undefined,
  });

  // Persist only when the cart slice actually changes — product fetches shouldn't rewrite storage.
  let lastSerialized = JSON.stringify(appStore.getState().cart);
  appStore.subscribe(() => {
    const cart = appStore.getState().cart;
    const serialized = JSON.stringify(cart);
    if (serialized !== lastSerialized) {
      lastSerialized = serialized;
      saveCart(cart);
    }
  });

  return appStore;
}

export const store = createAppStore();

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type { CartState };
