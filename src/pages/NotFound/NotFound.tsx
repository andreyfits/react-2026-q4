import { Link } from 'react-router';
import styles from './NotFound.module.css';

export function NotFound() {
  return (
    <section className={styles.page}>
      <h1>404</h1>
      <p>This page does not exist.</p>
      <Link to="/" className={styles.link}>
        Back to the shop
      </Link>
    </section>
  );
}
