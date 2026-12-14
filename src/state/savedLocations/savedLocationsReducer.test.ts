import type { SavedLocation } from '../../core/types.ts';
import { savedLocationsReducer } from './savedLocationsReducer.ts';

function makeLocation(overrides: Partial<SavedLocation> = {}): SavedLocation {
  return {
    id: 'loc_1_2',
    name: 'Berlin, Germany',
    latitude: 52.52,
    longitude: 13.41,
    units: 'metric',
    weather: {
      temperature: 20,
      feelsLike: 18,
      humidity: 60,
      windSpeed: 10,
      windDirection: 180,
      code: 2,
      time: '2026-12-14T12:00',
      timezone: 'Europe/Berlin',
      fetchedAt: 1000,
    },
    status: 'success',
    ...overrides,
  };
}

describe('savedLocationsReducer', () => {
  describe('added', () => {
    it('prepends a new location to the list', () => {
      const existing = makeLocation({ id: 'a' });
      const incoming = makeLocation({ id: 'b' });
      const next = savedLocationsReducer([existing], { type: 'added', location: incoming });
      expect(next).toEqual([incoming, existing]);
    });

    it('replaces in place when the id already exists instead of duplicating', () => {
      const original = makeLocation({ id: 'a', name: 'Old name' });
      const updated = makeLocation({ id: 'a', name: 'New name' });
      const next = savedLocationsReducer([original], { type: 'added', location: updated });
      expect(next).toHaveLength(1);
      expect(next[0].name).toBe('New name');
    });
  });

  describe('removed', () => {
    it('removes the item with the given id', () => {
      const next = savedLocationsReducer([makeLocation({ id: 'a' }), makeLocation({ id: 'b' })], {
        type: 'removed',
        id: 'a',
      });
      expect(next.map((item) => item.id)).toEqual(['b']);
    });

    it('is a no-op for unknown ids', () => {
      const state = [makeLocation({ id: 'a' })];
      expect(savedLocationsReducer(state, { type: 'removed', id: 'nope' })).toEqual(state);
    });
  });

  describe('fetch lifecycle', () => {
    it('fetchStarted sets status to loading, clears error and keeps cached weather', () => {
      const item = makeLocation({ id: 'a', status: 'error', error: 'boom' });
      const next = savedLocationsReducer([item], { type: 'fetchStarted', id: 'a' });
      expect(next[0].status).toBe('loading');
      expect(next[0].error).toBeUndefined();
      expect(next[0].weather).toEqual(item.weather);
    });

    it('updates only the targeted item and preserves the others by reference', () => {
      const target = makeLocation({ id: 'a', status: 'success' });
      const bystander = makeLocation({ id: 'b', name: 'Untouched' });
      const next = savedLocationsReducer([target, bystander], { type: 'fetchStarted', id: 'a' });
      expect(next[0].status).toBe('loading');
      // Reference equality matters: React re-renders only the item that actually changed.
      expect(next[1]).toBe(bystander);
    });

    it('fetchSucceeded stores the weather and marks success', () => {
      const weather = {
        temperature: 12,
        feelsLike: 10,
        humidity: 80,
        windSpeed: 15,
        windDirection: 90,
        code: 61,
        time: '2026-12-14T12:00',
        timezone: 'Europe/Berlin',
        fetchedAt: 2000,
      };
      const next = savedLocationsReducer([makeLocation({ id: 'a', status: 'loading' })], {
        type: 'fetchSucceeded',
        id: 'a',
        weather,
      });
      expect(next[0].status).toBe('success');
      expect(next[0].weather).toEqual(weather);
    });

    it('fetchFailed stores a human-readable error and keeps the stale cache', () => {
      const item = makeLocation({ id: 'a', status: 'loading' });
      const next = savedLocationsReducer([item], {
        type: 'fetchFailed',
        id: 'a',
        error: 'Network error.',
      });
      expect(next[0].status).toBe('error');
      expect(next[0].error).toBe('Network error.');
      expect(next[0].weather).toEqual(item.weather);
    });

    it.each(['fetchStarted', 'fetchSucceeded', 'fetchFailed'] as const)(
      'ignores %s for unknown ids (remove-while-fetching race)',
      (type) => {
        const state = [makeLocation({ id: 'a' })];
        const action =
          type === 'fetchSucceeded'
            ? {
                type,
                id: 'ghost',
                weather: {
                  temperature: 1,
                  feelsLike: 0,
                  humidity: 50,
                  windSpeed: 5,
                  windDirection: 0,
                  code: 1,
                  time: '2026-12-14T12:00',
                  timezone: 'Europe/Berlin',
                  fetchedAt: 1,
                },
              }
            : type === 'fetchFailed'
              ? { type, id: 'ghost', error: 'x' }
              : { type, id: 'ghost' };
        expect(savedLocationsReducer(state, action)).toEqual(state);
      },
    );
  });

  it('does not mutate the original state', () => {
    const state = [makeLocation({ id: 'a' })];
    const snapshot = structuredClone(state);
    savedLocationsReducer(state, { type: 'removed', id: 'a' });
    savedLocationsReducer(state, { type: 'fetchStarted', id: 'a' });
    expect(state).toEqual(snapshot);
  });
});
