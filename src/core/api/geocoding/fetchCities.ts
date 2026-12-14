import type { CityResult } from '../../types.ts';
import { fetchJson } from '../fetchJson.ts';
import { WeatherApiError } from '../errors.ts';
import type { GeocodingResponseDto } from './geocoding.dto.ts';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

/** Matches user-facing display, e.g. "Berlin, Germany". */
export function formatCityName(city: CityResult): string {
  const region = [city.admin1, city.country].filter(Boolean).join(', ');
  return region ? `${city.name} — ${region}` : city.name;
}

function isValidResult(entry: { name?: string; latitude?: number; longitude?: number }): boolean {
  return (
    typeof entry.name === 'string' &&
    typeof entry.latitude === 'number' &&
    typeof entry.longitude === 'number'
  );
}

/**
 * Resolve a city name into a list of matching places.
 * A city name is ambiguous — "Minsk" matches the capital, small towns and districts —
 * so the API is asked for several candidates and the user picks the right one.
 * An empty result list means "nothing found" — it is not an error.
 */
export async function fetchCities(query: string, signal: AbortSignal): Promise<CityResult[]> {
  const trimmed = query.trim();
  if (trimmed.length === 0) {
    throw new WeatherApiError('Enter a city name to search.');
  }
  const url =
    `${GEOCODING_URL}?name=${encodeURIComponent(trimmed)}` + '&count=10&language=en&format=json';
  const data = (await fetchJson(url, signal)) as GeocodingResponseDto;
  const results = data.results ?? [];
  return results.filter(isValidResult).map((entry) => ({
    name: entry.name as string,
    latitude: entry.latitude as number,
    longitude: entry.longitude as number,
    country: entry.country,
    countryCode: entry.country_code,
    admin1: entry.admin1,
    population: entry.population,
    timezone: entry.timezone,
  }));
}
