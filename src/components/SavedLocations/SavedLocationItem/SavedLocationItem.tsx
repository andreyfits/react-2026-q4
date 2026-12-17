import { useEffect } from 'react';
import type { SavedLocation } from '../../../core/types.ts';
import type { SavedLocationsAction } from '../../../state/savedLocations/savedLocationsReducer.ts';
import { fetchWeather } from '../../../core/api/weather/fetchWeather.ts';
import { isAbortError, toUserMessage } from '../../../core/api/errors.ts';
import { WeatherDetails } from '../../WeatherDetails/WeatherDetails.tsx';
import { CountryFlag } from '../../CountryFlag/CountryFlag.tsx';
import styles from './SavedLocationItem.module.css';

interface SavedLocationItemProps {
  location: SavedLocation;
  dispatch: (action: SavedLocationsAction) => void;
}

/**
 * One saved location with its per-item fetch lifecycle.
 *
 * Status-driven fetching: the effect is keyed on `status` and performs the request
 * whenever the item is `loading`. Refresh clicks only dispatch `fetchStarted` (in the
 * event handler, where user-triggered transitions belong); a persisted item restored
 * without cached weather is flipped to `loading` first, and the effect's next run
 * performs the one and only request. Cleanup aborts the in-flight request, and the
 * reducer ignores resolutions for items that no longer exist.
 */
export function SavedLocationItem({ location, dispatch }: SavedLocationItemProps) {
  // id/latitude/longitude/units are immutable for a given saved item; destructuring them
  // lets the effect depend on the primitives directly instead of the whole object.
  const { id, latitude, longitude, units, status } = location;

  const isLoading = status === 'loading';
  // Fetch when a refetch was requested (loading) or when a persisted item was restored
  // without any cached weather and has never been fetched (idle + no cache).
  const shouldFetch = isLoading || (status === 'idle' && location.weather === undefined);

  useEffect(() => {
    if (!shouldFetch) {
      return;
    }
    // The idle-without-cache case enters through here rather than a click: flip to
    // 'loading' first, and let the re-run of this effect perform the single fetch.
    if (status === 'idle') {
      dispatch({ type: 'fetchStarted', id });
      return;
    }
    const controller = new AbortController();

    fetchWeather(latitude, longitude, units, controller.signal)
      .then((weather) => {
        if (!controller.signal.aborted) {
          dispatch({ type: 'fetchSucceeded', id, weather });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          dispatch({ type: 'fetchFailed', id, error: toUserMessage(error) });
        }
      });

    return () => {
      controller.abort();
    };
  }, [shouldFetch, status, id, latitude, longitude, units, dispatch]);

  function handleRefetch() {
    // The Refresh button is disabled while loading, so this can only fire
    // from a non-loading state — dispatching unconditionally is safe.
    dispatch({ type: 'fetchStarted', id });
  }

  return (
    <li className={styles.card} data-testid={`saved-location-${location.id}`}>
      <div className={styles.info}>
        <div className={styles.titleRow}>
          <CountryFlag countryCode={location.countryCode} />
          <span className={styles.name}>{location.name}</span>
          {location.weather && !isLoading ? (
            <span className={styles.meta}>
              Updated {new Date(location.weather.fetchedAt).toLocaleTimeString()}
            </span>
          ) : null}
        </div>

        {location.weather ? (
          <div className={isLoading ? styles.refreshing : undefined}>
            <WeatherDetails weather={location.weather} units={location.units} />
            {isLoading ? <span className={styles.refreshNote}>refreshing…</span> : null}
          </div>
        ) : (
          <span className={styles.muted}>{isLoading ? 'Loading…' : 'No data yet'}</span>
        )}

        {location.status === 'error' && location.error ? (
          <span className={styles.error} role="alert">
            {location.error}
          </span>
        ) : null}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className="button"
          onClick={handleRefetch}
          disabled={isLoading}
          aria-label={`Refresh weather for ${location.name}`}
        >
          {isLoading ? '…' : 'Refresh'}
        </button>
        <button
          type="button"
          className="button button--danger"
          onClick={() => dispatch({ type: 'removed', id: location.id })}
          aria-label={`Remove ${location.name}`}
        >
          Remove
        </button>
      </div>
    </li>
  );
}
