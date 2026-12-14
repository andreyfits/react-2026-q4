import { useCallback, useEffect, useState } from 'react';
import type { CityResult, Status } from '../../core/types.ts';
import { fetchCities } from '../../core/api/geocoding/fetchCities.ts';
import { isAbortError, toUserMessage } from '../../core/api/errors.ts';

export interface CitySearchState {
  status: Status;
  /** Matches for the last completed search. Empty on success means "nothing found". */
  results: CityResult[];
  error?: string;
  /** The query the current results belong to — shown in the empty state. */
  query: string;
}

const IDLE_STATE: CitySearchState = { status: 'idle', results: [], query: '' };

/**
 * City search lifecycle: idle -> loading -> success/error.
 *
 * The user-event part (the transition to loading) happens in the `search` callback —
 * state transitions triggered by a user event belong in the event handler. The effect's
 * only job is synchronizing with the network: it fetches for the pending query and
 * aborts the in-flight request when a newer search supersedes it or the component
 * unmounts.
 */
export function useCitySearch(): {
  searchState: CitySearchState;
  search: (query: string) => void;
} {
  const [searchState, setSearchState] = useState<CitySearchState>(IDLE_STATE);
  // A fresh object identity per submit intentionally retriggers the effect,
  // even when the same city is searched twice in a row.
  const [request, setRequest] = useState<{ query: string } | null>(null);

  const search = useCallback((query: string) => {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      setRequest(null);
      setSearchState(IDLE_STATE);
      return;
    }
    setSearchState({ status: 'loading', results: [], query: trimmed });
    setRequest({ query: trimmed });
  }, []);

  useEffect(() => {
    if (request === null) {
      return;
    }
    const controller = new AbortController();
    fetchCities(request.query, controller.signal)
      .then((results) => {
        if (!controller.signal.aborted) {
          setSearchState({ status: 'success', results, query: request.query });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setSearchState({
            status: 'error',
            results: [],
            error: toUserMessage(error),
            query: request.query,
          });
        }
      });
    return () => controller.abort();
  }, [request]);

  return { searchState, search };
}
