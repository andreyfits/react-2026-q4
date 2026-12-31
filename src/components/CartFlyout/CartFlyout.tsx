import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  removeFromCart,
  selectCartCount,
  selectCartItems,
  selectCartTotal,
  setQuantity,
} from '../../store/cartSlice.ts';
import type { AppDispatch, RootState } from '../../store/index.ts';
import styles from './CartFlyout.module.css';

/**
 * Cart summary mounted in the layout — it survives route changes because it
 * lives outside the routed <Outlet>. The panel itself is a closable drawer on
 * every viewport: a floating button keeps the item count and total visible
 * without covering the products, and the drawer opens on demand.
 */
export function CartFlyout() {
  const dispatch = useDispatch<AppDispatch>();
  const items = useSelector((state: RootState) => selectCartItems(state));
  const count = useSelector((state: RootState) => selectCartCount(state));
  const total = useSelector((state: RootState) => selectCartTotal(state));
  const [open, setOpen] = useState(false);

  return (
    <>
      {open ? null : (
        <button
          type="button"
          className={styles.toggle}
          aria-label="Open cart"
          onClick={() => setOpen(true)}
        >
          Cart
          <span className={styles.toggleCount} data-testid="cart-toggle-count">
            {count}
          </span>
          <span className={styles.toggleTotal}>${total.toFixed(2)}</span>
        </button>
      )}
      {open ? (
        <>
          <button
            type="button"
            className={styles.backdrop}
            aria-label="Close cart"
            onClick={() => setOpen(false)}
          />
          <aside className={styles.flyout} aria-label="Cart">
            <header className={styles.header}>
              <h2 className={styles.title}>Cart</h2>
              <div className={styles.headerRight}>
                <span className={styles.badge} data-testid="cart-count">
                  {count}
                </span>
                <button
                  type="button"
                  className={styles.close}
                  aria-label="Close cart drawer"
                  onClick={() => setOpen(false)}
                >
                  ×
                </button>
              </div>
            </header>
            {items.length === 0 ? (
              <p className={styles.empty}>Your cart is empty.</p>
            ) : (
              <ul className={styles.list}>
                {items.map((line) => (
                  <li key={line.product.id} className={styles.line}>
                    <img src={line.product.image} alt="" className={styles.thumb} />
                    <div className={styles.info}>
                      <span className={styles.name}>{line.product.title}</span>
                      <span className={styles.price}>
                        ${(line.product.price * line.quantity).toFixed(2)}
                      </span>
                    </div>
                    <div className={styles.controls}>
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${line.product.title}`}
                        onClick={() =>
                          dispatch(
                            setQuantity({ id: line.product.id, quantity: line.quantity - 1 }),
                          )
                        }
                      >
                        −
                      </button>
                      <span className={styles.qty}>{line.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${line.product.title}`}
                        onClick={() =>
                          dispatch(
                            setQuantity({ id: line.product.id, quantity: line.quantity + 1 }),
                          )
                        }
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className={styles.remove}
                        aria-label={`Remove ${line.product.title} from cart`}
                        onClick={() => dispatch(removeFromCart(line.product.id))}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <footer className={styles.footer}>
              <span>Total</span>
              <span className={styles.total} data-testid="cart-total">
                ${total.toFixed(2)}
              </span>
            </footer>
          </aside>
        </>
      ) : null}
    </>
  );
}
