import { useEffect, useState } from 'react';
import type { CachedWeather, CityResult, Status, Units } from '../../../core/types.ts';
import { fetchWeather, locationId } from '../../../core/api/weather/fetchWeather.ts';
import { formatCityName } from '../../../core/api/geocoding/fetchCities.ts';
import { isAbortError, toUserMessage } from '../../../core/api/errors.ts';
import { WeatherDetails } from '../../WeatherDetails/WeatherDetails.tsx';
import { CountryFlag } from '../../CountryFlag/CountryFlag.tsx';
import styles from './CityCard.module.css';

interface CityCardProps {
  city: CityResult;
  units: Units;
  isSaved: boolean;
  onSave: (city: CityResult, weather: CachedWeather, weatherUnits: Units) => void;
}

interface CardFetchState {
  status: Status;
  weather?: CachedWeather;
  error?: string;
  /** Units the fetched weather is actually in — fixed at fetch time so a saved
   * location always stores a consistent value+units pair. */
  weatherUnits: Units;
}

function formatCoordinates(latitude: number, longitude: number): string {
  const lat = `${Math.abs(latitude).toFixed(2)}° ${latitude >= 0 ? 'N' : 'S'}`;
  const lon = `${Math.abs(longitude).toFixed(2)}° ${longitude >= 0 ? 'E' : 'W'}`;
  return `${lat}, ${lon}`;
}

/**
 * One geocoding match. Weather is fetched on demand ("Show weather") through an effect:
 * the click only records the intent (status -> loading) and the effect performs the
 * request with abort cleanup — the same status-driven lifecycle as saved locations.
 */
export function CityCard({ city, units, isSaved, onSave }: CityCardProps) {
  const [fetchState, setFetchState] = useState<CardFetchState>({
    status: 'idle',
    weatherUnits: units,
  });
  const { status, weather, error, weatherUnits } = fetchState;
  const id = locationId(city.latitude, city.longitude);

  useEffect(() => {
    if (status !== 'loading') {
      return;
    }
    const controller = new AbortController();
    fetchWeather(city.latitude, city.longitude, units, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setFetchState({ status: 'success', weather: result, weatherUnits: units });
        }
      })
      .catch((fetchError: unknown) => {
        if (!controller.signal.aborted && !isAbortError(fetchError)) {
          setFetchState({
            status: 'error',
            error: toUserMessage(fetchError),
            weatherUnits: units,
          });
        }
      });
    return () => controller.abort();
  }, [status, city.latitude, city.longitude, units]);

  function handleShowWeather(): void {
    // Every control that calls this exists only in idle/error/success states —
    // in the loading state there is no button on screen that could retrigger it.
    setFetchState((previous) => ({ ...previous, status: 'loading' }));
  }

  return (
    <li className={styles.card} data-testid={`city-card-${id}`}>
      <div className={styles.header}>
        <span className={styles.nameRow}>
          <CountryFlag countryCode={city.countryCode} country={city.country} />
          <span className={styles.name}>{formatCityName(city)}</span>
        </span>
        <span className={styles.geo}>
          {formatCoordinates(city.latitude, city.longitude)}
          {city.population ? ` · pop. ${city.population.toLocaleString()}` : ''}
          {city.timezone ? ` · ${city.timezone}` : ''}
        </span>
      </div>

      {status === 'idle' ? (
        <button type="button" className="button" onClick={handleShowWeather}>
          Show weather
        </button>
      ) : null}

      {status === 'loading' ? <output className={styles.loading}>Loading weather…</output> : null}

      {status === 'error' ? (
        <div className={styles.errorRow}>
          <p className={styles.error} role="alert">
            {error}
          </p>
          <button type="button" className="button" onClick={handleShowWeather}>
            Try again
          </button>
        </div>
      ) : null}

      {status === 'success' && weather ? (
        <div className={styles.weatherRow}>
          <WeatherDetails weather={weather} units={weatherUnits} />
          <div className={styles.actions}>
            <button
              type="button"
              className="button"
              // Renders only inside the success branch, where weather is already
              // narrowed to present — no runtime re-check needed.
              onClick={() => onSave(city, weather, weatherUnits)}
              disabled={isSaved}
              aria-label={`Save ${city.name}`}
            >
              {isSaved ? 'Saved ✓' : 'Save'}
            </button>
            <button
              type="button"
              className="button button--ghost"
              onClick={handleShowWeather}
              aria-label={`Refresh weather for ${city.name}`}
            >
              Refresh
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
