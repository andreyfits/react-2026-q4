import { useDispatch } from 'react-redux';
import type { Product } from '../../core/types.ts';
import { addToCart } from '../../store/cartSlice.ts';
import type { AppDispatch } from '../../store/index.ts';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const dispatch = useDispatch<AppDispatch>();

  return (
    <article className={styles.card}>
      <img src={product.image} alt={product.title} className={styles.image} loading="lazy" />
      <div className={styles.body}>
        <h3 className={styles.title}>{product.title}</h3>
        <p className={styles.meta}>
          {product.category} · ★ {product.rating.toFixed(1)}
        </p>
        <div className={styles.footer}>
          <span className={styles.price}>${product.price.toFixed(2)}</span>
          <button
            type="button"
            className={styles.addButton}
            onClick={() => dispatch(addToCart(product))}
          >
            Add to cart
          </button>
        </div>
      </div>
    </article>
  );
}
