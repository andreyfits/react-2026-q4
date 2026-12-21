import styles from './Pagination.module.css';

interface PaginationProps {
  page: number;
  totalPages: number;
  onNavigate: (page: number) => void;
}

type PageItem = number | 'ellipsis';

/**
 * Windowed page list: first, last, and two neighbours around the current page,
 * collapsed with ellipses — stable width even for 40+ page ranges.
 */
export function pageItems(page: number, totalPages: number): PageItem[] {
  const wanted = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= totalPages).toSorted((a, b) => a - b);

  const items: PageItem[] = [];
  let previous = 0;
  for (const p of pages) {
    if (p - previous > 1) {
      items.push('ellipsis');
    }
    items.push(p);
    previous = p;
  }
  return items;
}

/** Pagination controls — rendered only after data has loaded (the caller decides). */
export function Pagination({ page, totalPages, onNavigate }: PaginationProps) {
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <button
        type="button"
        className={styles.button}
        disabled={page <= 1}
        onClick={() => onNavigate(page - 1)}
      >
        ‹ Prev
      </button>
      {pageItems(page, totalPages).map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`gap-${index}`} className={styles.ellipsis} aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={item === page ? styles.currentButton : styles.button}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onNavigate(item)}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        className={styles.button}
        disabled={page >= totalPages}
        onClick={() => onNavigate(page + 1)}
      >
        Next ›
      </button>
    </nav>
  );
}
