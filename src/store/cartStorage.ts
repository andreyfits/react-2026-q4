import type { CartState } from './cartSlice.ts';

const CART_KEY = 'mini-shop-cart';

/** Reads the persisted cart; returns undefined when absent or malformed so the store uses defaults. */
export function loadCart(): CartState | undefined {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw === null) {
      return undefined;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'items' in parsed &&
      typeof (parsed as CartState).items === 'object'
    ) {
      return parsed as CartState;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function saveCart(cart: CartState): void {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}
