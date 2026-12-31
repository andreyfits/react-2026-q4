import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { Product } from '../core/types.ts';
import { fetchProducts } from '../core/api/fetchProducts.ts';

interface ProductsState {
  items: Product[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: ProductsState = {
  items: [],
  status: 'idle',
  error: null,
};

export const loadProducts = createAsyncThunk('products/load', (_arg, { signal }) =>
  fetchProducts(signal),
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadProducts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(loadProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message ?? 'Failed to load products';
      });
  },
});

export const productsReducer = productsSlice.reducer;
export const selectProductsStatus = (state: { products: ProductsState }) => state.products.status;
export const selectProducts = (state: { products: ProductsState }) => state.products.items;
export const selectProductsError = (state: { products: ProductsState }) => state.products.error;
