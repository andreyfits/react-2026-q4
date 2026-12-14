import type { CachedWeather, SavedLocation } from '../../core/types.ts';

/**
 * Pure, testable update logic for the saved-locations collection.
 *
 * Every transition of the per-item fetch lifecycle (idle -> loading -> success/error)
 * is expressed as one action, so the whole collection's behavior can be unit-tested
 * without rendering anything.
 */
export type SavedLocationsAction =
  | { type: 'added'; location: SavedLocation }
  | { type: 'removed'; id: string }
  | { type: 'fetchStarted'; id: string }
  | { type: 'fetchSucceeded'; id: string; weather: CachedWeather }
  | { type: 'fetchFailed'; id: string; error: string };

function updateItem(
  state: SavedLocation[],
  id: string,
  patch: Partial<SavedLocation>,
): SavedLocation[] {
  return state.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

function hasItem(state: SavedLocation[], id: string): boolean {
  return state.some((item) => item.id === id);
}

export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'added': {
      // Idempotent upsert: re-saving an existing id updates it in place instead of duplicating it.
      if (hasItem(state, action.location.id)) {
        return updateItem(state, action.location.id, action.location);
      }
      return [action.location, ...state];
    }
    case 'removed': {
      return state.filter((item) => item.id !== action.id);
    }
    case 'fetchStarted': {
      // Unknown id can happen when an item was removed while its fetch was in flight.
      if (!hasItem(state, action.id)) {
        return state;
      }
      // Keep the cached weather visible while refreshing — stale data is better than a blank card.
      return updateItem(state, action.id, { status: 'loading', error: undefined });
    }
    case 'fetchSucceeded': {
      if (!hasItem(state, action.id)) {
        return state;
      }
      return updateItem(state, action.id, {
        status: 'success',
        weather: action.weather,
        error: undefined,
      });
    }
    case 'fetchFailed': {
      if (!hasItem(state, action.id)) {
        return state;
      }
      // Keep the stale cache so the user still sees the last known weather.
      return updateItem(state, action.id, { status: 'error', error: action.error });
    }
  }
}

export const initialSavedLocations: SavedLocation[] = [];
