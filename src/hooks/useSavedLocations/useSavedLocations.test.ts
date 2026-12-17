import { act, renderHook } from '@testing-library/react';
import type { SavedLocation } from '../../core/types.ts';
import { useSavedLocations } from './useSavedLocations.ts';

const STORAGE_KEY = 'weather-dashboard:saved-locations';

function makeLocation(id: string): SavedLocation {
  return {
    id,
    name: `City ${id}`,
    latitude: 1,
    longitude: 2,
    units: 'metric',
    weather: {
      temperature: 20,
      feelsLike: 19,
      humidity: 55,
      windSpeed: 8,
      windDirection: 270,
      code: 1,
      time: '2026-12-14T12:00',
      timezone: 'Europe/Berlin',
      fetchedAt: 100,
    },
    status: 'success',
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('useSavedLocations', () => {
  it('starts empty when nothing is persisted', () => {
    const { result } = renderHook(() => useSavedLocations());
    expect(result.current.locations).toEqual([]);
  });

  it('dispatches reducer actions against the collection', () => {
    const { result } = renderHook(() => useSavedLocations());

    act(() => {
      result.current.dispatch({ type: 'added', location: makeLocation('a') });
    });

    expect(result.current.locations.map((item) => item.id)).toEqual(['a']);
  });

  it('persists every transition to localStorage', () => {
    const { result } = renderHook(() => useSavedLocations());

    act(() => {
      result.current.dispatch({ type: 'added', location: makeLocation('a') });
    });
    act(() => {
      result.current.dispatch({ type: 'fetchStarted', id: 'a' });
    });

    const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as
      | SavedLocation[]
      | null;
    expect(persisted?.[0].status).toBe('loading');
  });

  it('hydrates from localStorage on mount', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([makeLocation('persisted')]));
    const { result } = renderHook(() => useSavedLocations());
    expect(result.current.locations.map((item) => item.id)).toEqual(['persisted']);
  });

  it('keeps a stable dispatch identity across renders', () => {
    const { result, rerender } = renderHook(() => useSavedLocations());
    const first = result.current.dispatch;
    rerender();
    expect(result.current.dispatch).toBe(first);
  });

  it('isSaved reflects the collection contents', () => {
    const { result } = renderHook(() => useSavedLocations());
    expect(result.current.isSaved('a')).toBe(false);

    act(() => {
      result.current.dispatch({ type: 'added', location: makeLocation('a') });
    });

    expect(result.current.isSaved('a')).toBe(true);
    expect(result.current.isSaved('b')).toBe(false);
  });
});
