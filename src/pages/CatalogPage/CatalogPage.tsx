import { useEffect, useState } from 'react';
import { Outlet, useMatch, useSearchParams } from 'react-router';
import { fetchCharacters, NoResultsError } from '../../core/api/fetchCharacters.ts';
import type { CharacterPage as CharacterPageData } from '../../core/types.ts';
import { CharacterCard } from '../../components/CharacterCard/CharacterCard.tsx';
import { Pagination } from '../../components/Pagination/Pagination.tsx';
import styles from './CatalogPage.module.css';

function parsePage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

interface FetchResult {
  key: string;
  data?: CharacterPageData;
  error?: string;
}

/**
 * The catalog: search, paginated list, and the master pane of the master-detail pair.
 * The URL is the single source of truth — page and search live in the query string,
 * every control writes back to it, and data fetching reads from it. No mirrored state.
 */
export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get('page'));
  const search = searchParams.get('search') ?? '';
  const detailOpen = useMatch('/character/:id') !== null;

  // The input is the one piece of genuinely local state: keystrokes must feel instant,
  // so they land here first and flow into the URL debounced. External URL changes
  // (back/forward, pasted links) flow back the other way — state adjusted during
  // render, the pattern React endorses instead of a syncing effect.
  const [input, setInput] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  if (syncedSearch !== search) {
    setSyncedSearch(search);
    setInput(search);
  }

  // The FAQ requires ?page= in the URL at all times — normalize bare links on entry.
  useEffect(() => {
    if (searchParams.get('page') === null) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set('page', '1');
          return next;
        },
        { replace: true },
      );
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (input === search) {
      return;
    }
    const timer = setTimeout(() => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (input === '') {
            next.delete('search');
          } else {
            next.set('search', input);
          }
          // A new filter is a new list — continuing from the old page would skip results.
          next.set('page', '1');
          return next;
        },
        { replace: true },
      );
    }, 400);
    return () => {
      clearTimeout(timer);
    };
  }, [input, search, setSearchParams]);

  // Fetch results are keyed by the request that produced them. "Loading" is derived —
  // the result doesn't match the current params yet — so no setState is needed when
  // params change; the effect only writes asynchronously when the response arrives.
  const fetchKey = `${page} | ${search}`;
  const [result, setResult] = useState<FetchResult | null>(null);
  const isCurrent = result !== null && result.key === fetchKey;
  const loading = !isCurrent;
  const error = isCurrent ? (result.error ?? null) : null;
  const data = isCurrent && result.data !== undefined ? result.data : null;

  useEffect(() => {
    const controller = new AbortController();
    fetchCharacters(page, search, controller.signal)
      .then((pageData) => {
        setResult({ key: fetchKey, data: pageData });
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') {
          // A superseded request — the newer one owns the state now.
          return;
        }
        if (reason instanceof NoResultsError) {
          setResult({ key: fetchKey, data: { characters: [], totalPages: 0, totalCount: 0 } });
          return;
        }
        setResult({
          key: fetchKey,
          error: reason instanceof Error ? reason.message : 'Failed to load characters',
        });
      });
    return () => {
      controller.abort();
    };
  }, [page, search, fetchKey]);

  const navigateToPage = (nextPage: number) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('page', String(nextPage));
      return next;
    });
  };

  return (
    <div className={detailOpen ? styles.splitLayout : styles.singleLayout}>
      <section className={styles.listPane} data-testid="list-pane">
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Search characters…"
          aria-label="Search characters"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
          }}
        />

        {error !== null ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}

        {loading ? <p className={styles.status}>Loading characters…</p> : null}

        {!loading && data !== null && data.characters.length === 0 ? (
          <p className={styles.status}>Nothing found — try another name.</p>
        ) : null}

        {!loading && data !== null && data.characters.length > 0 ? (
          <>
            <ul className={styles.list}>
              {data.characters.map((character) => (
                <li key={character.id}>
                  <CharacterCard character={character} />
                </li>
              ))}
            </ul>
            {data.totalPages > 1 ? (
              <Pagination page={page} totalPages={data.totalPages} onNavigate={navigateToPage} />
            ) : null}
          </>
        ) : null}
      </section>

      {detailOpen ? (
        <aside className={styles.detailPane} data-testid="detail-pane">
          <Outlet />
        </aside>
      ) : null}
    </div>
  );
}
