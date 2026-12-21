import { Link } from 'react-router';
import styles from './NotFound.module.css';

/** Catch-all for unknown routes — clear message plus a way back into the app. */
export function NotFound() {
  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>404</h1>
      <p className={styles.message}>This page does not exist — the URL matches no route.</p>
      <Link to="/?page=1" className={styles.link}>
        ← Back to the catalog
      </Link>
    </div>
  );
}
