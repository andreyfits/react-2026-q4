import { useCallback } from 'react';
import type { SavedLocation } from '../../core/types.ts';
import {
  savedLocationsReducer,
  type SavedLocationsAction,
} from '../../state/savedLocations/savedLocationsReducer.ts';
import { useLocalStorage } from '../useLocalStorage/useLocalStorage.ts';

const STORAGE_KEY = 'weather-dashboard:saved-locations';

export interface UseSavedLocationsResult {
  locations: SavedLocation[];
  dispatch: (action: SavedLocationsAction) => void;
  isSaved: (id: string) => boolean;
}

/**
 * Saved-locations collection: reducer-style updates persisted via useLocalStorage.
 *
 * Decision (see CHANGELOG.md): the state container is the useState-powered useLocalStorage
 * hook rather than useReducer. All update logic still lives in the pure `savedLocationsReducer`
 * and every dispatch applies it inside the setter — the same `state => reducer(state, action)`
 * composition useReducer itself is built on — but persistence stays atomic with each
 * transition: single source of truth, no sync effect, no dual-state divergence risk.
 */
export function useSavedLocations(): UseSavedLocationsResult {
  const [locations, setLocations] = useLocalStorage<SavedLocation[]>(STORAGE_KEY, []);

  const dispatch = useCallback(
    (action: SavedLocationsAction) => {
      setLocations((current) => savedLocationsReducer(current, action));
    },
    [setLocations],
  );

  const isSaved = useCallback(
    (id: string) => locations.some((location) => location.id === id),
    [locations],
  );

  return { locations, dispatch, isSaved };
}
