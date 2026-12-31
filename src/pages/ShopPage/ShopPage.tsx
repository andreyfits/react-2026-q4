import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  loadProducts,
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from '../../store/productsSlice.ts';
import type { AppDispatch, RootState } from '../../store/index.ts';
import { ProductCard } from '../../components/ProductCard/ProductCard.tsx';
import styles from './ShopPage.module.css';

export function ShopPage() {
  const dispatch = useDispatch<AppDispatch>();
  const status = useSelector((state: RootState) => selectProductsStatus(state));
  const error = useSelector((state: RootState) => selectProductsError(state));
  const products = useSelector((state: RootState) => selectProducts(state));

  useEffect(() => {
    if (status === 'idle') {
      dispatch(loadProducts());
    }
  }, [dispatch, status]);

  return (
    <section>
      <h1 className={styles.heading}>Products</h1>
      {status === 'loading' && <p className={styles.status}>Loading products…</p>}
      {status === 'failed' && (
        <p className={styles.status} role="alert">
          Failed to load products: {error}
        </p>
      )}
      {status === 'succeeded' && (
        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
