import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import type { Product } from '../core/types.ts';
import { cartReducer, type CartState } from '../store/cartSlice.ts';
import { productsReducer } from '../store/productsSlice.ts';
import { ThemeProvider } from '../features/theme/ThemeContext.tsx';

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    title: 'Test Product',
    price: 10,
    category: 'test',
    image: 'https://example.com/img.png',
    rating: 4.5,
    ...overrides,
  };
}

/** API-shaped fixture — what fetchProducts actually receives over the wire. */
export function makeProductDto(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    title: 'Test Product',
    price: 10,
    description: 'desc',
    category: 'test',
    image: 'https://example.com/img.png',
    rating: { rate: 4.5, count: 100 },
    ...overrides,
  };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** A fresh store per test — the singleton in store/index.ts is for the app, not tests. */
export function makeStore(preloadedCart?: CartState) {
  return configureStore({
    reducer: { products: productsReducer, cart: cartReducer },
    preloadedState: preloadedCart ? { cart: preloadedCart } : undefined,
  });
}

interface RenderOptions {
  store?: ReturnType<typeof makeStore>;
  initialEntries?: string[];
}

/** Renders with the same provider stack as main.tsx, minus BrowserRouter (MemoryRouter instead). */
export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const store = options.store ?? makeStore();
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <Provider store={store}>
        <MemoryRouter initialEntries={options.initialEntries ?? ['/']}>
          <ThemeProvider>{children}</ThemeProvider>
        </MemoryRouter>
      </Provider>
    );
  }
  return { store, ...render(ui, { wrapper: Wrapper }) };
}
