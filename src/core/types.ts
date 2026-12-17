export type Units = 'metric' | 'imperial';

export type Status = 'idle' | 'loading' | 'success' | 'error';

/** One match of the geocoding search — a place the user can inspect or save. */
export interface CityResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  /** ISO 3166-1 alpha-2 country code (lowercased by the flag helper) — drives the flag image. */
  countryCode?: string;
  admin1?: string;
  population?: number;
  /** IANA timezone of the place, e.g. "Europe/Minsk" — reported by the geocoding API. */
  timezone?: string;
}

/**
 * A point-in-time weather snapshot.
 * Values are stored in the units they were fetched with — the API is asked for the
 * user's units directly, so no conversion layer is needed anywhere (see CHANGELOG.md).
 */
export interface CachedWeather {
  /** Temperature in the location's units. */
  temperature: number;
  /** Apparent ("feels like") temperature in the same units. */
  feelsLike: number;
  /** Relative humidity, percent. */
  humidity: number;
  /** Wind speed in km/h (metric) or mph (imperial). */
  windSpeed: number;
  /** Wind direction, degrees clockwise from north. */
  windDirection: number;
  /** WMO weather interpretation code (see core/weatherCodes). */
  code: number;
  /**
   * Observation time as local ISO without offset ("2026-12-14T15:30") — the API is
   * asked for timezone=auto, so the clock reading is already local to the location.
   */
  time: string;
  /** IANA timezone the observation time is expressed in, e.g. "Europe/Minsk". */
  timezone: string;
  /** Unix timestamp (ms) of when this snapshot was fetched. */
  fetchedAt: number;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** ISO country code carried over from the geocoding match — drives the flag image. */
  countryCode?: string;
  /** IANA timezone of the place, carried over from the geocoding match. */
  timezone?: string;
  /** Per-location units, fixed at the moment the location was saved. */
  units: Units;
  /** Cached weather result, if any. */
  weather?: CachedWeather;
  /** Per-item fetch lifecycle. */
  status: Status;
  error?: string;
}
