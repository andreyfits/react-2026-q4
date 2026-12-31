import { NavLink, Outlet } from 'react-router';
import { ThemeToggle } from '../../features/theme/ThemeToggle.tsx';
import { CartFlyout } from '../CartFlyout/CartFlyout.tsx';
import styles from './Layout.module.css';

export function Layout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.brand}>Mini-shop</span>
        <nav className={styles.nav} aria-label="Main">
          <NavLink to="/" end className={({ isActive }) => (isActive ? styles.active : '')}>
            Shop
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => (isActive ? styles.active : '')}>
            About
          </NavLink>
        </nav>
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <CartFlyout />
    </div>
  );
}
