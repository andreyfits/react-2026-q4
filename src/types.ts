export type Units = 'metric' | 'imperial';

export type Status = 'idle' | 'loading' | 'success' | 'error';

/** One match of the geocoding search — a place the user can inspect or save. */
export interface CityResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  population?: number;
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
  /** Unix timestamp (ms) of when this snapshot was fetched. */
  fetchedAt: number;
}

export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** Per-location units, fixed at the moment the location was saved. */
  units: Units;
  /** Cached weather result, if any. */
  weather?: CachedWeather;
  /** Per-item fetch lifecycle. */
  status: Status;
  error?: string;
}
