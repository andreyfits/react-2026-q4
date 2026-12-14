import type { CachedWeather, Units } from '../../types.ts';
import { fetchJson } from '../fetchJson.ts';
import { WeatherApiError } from '../errors.ts';
import type { ForecastResponseDto } from './weather.dto.ts';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const CURRENT_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'weather_code',
  'wind_speed_10m',
  'wind_direction_10m',
].join(',');

function temperatureUnitParam(units: Units): string {
  return units === 'imperial' ? 'fahrenheit' : 'celsius';
}

function windSpeedUnitParam(units: Units): string {
  return units === 'imperial' ? 'mph' : 'kmh';
}

function requireNumber(value: number | undefined): value is number {
  return typeof value === 'number';
}

/**
 * Fetch the current weather for coordinates in the given units.
 * The units are passed straight to the API — the response already arrives in the
 * units the user asked for, so values are stored and displayed exactly as returned.
 */
export async function fetchWeather(
  latitude: number,
  longitude: number,
  units: Units,
  signal: AbortSignal,
): Promise<CachedWeather> {
  const url =
    `${FORECAST_URL}?latitude=${latitude}&longitude=${longitude}` +
    `&current=${CURRENT_FIELDS}` +
    `&temperature_unit=${temperatureUnitParam(units)}` +
    `&wind_speed_unit=${windSpeedUnitParam(units)}` +
    // timezone=auto: the API resolves the coordinates' timezone itself and reports
    // current.time already as local clock reading — no offset arithmetic on our side.
    '&timezone=auto';
  const data = (await fetchJson(url, signal)) as ForecastResponseDto;
  const current = data.current;
  if (
    !current ||
    typeof current.time !== 'string' ||
    typeof data.timezone !== 'string' ||
    !requireNumber(current.temperature_2m) ||
    !requireNumber(current.apparent_temperature) ||
    !requireNumber(current.relative_humidity_2m) ||
    !requireNumber(current.weather_code) ||
    !requireNumber(current.wind_speed_10m) ||
    !requireNumber(current.wind_direction_10m)
  ) {
    throw new WeatherApiError('The weather service returned incomplete data. Please try again.');
  }
  return {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    windSpeed: current.wind_speed_10m,
    windDirection: current.wind_direction_10m,
    code: current.weather_code,
    time: current.time,
    timezone: data.timezone,
    fetchedAt: Date.now(),
  };
}

/** Build a stable, dedupe-friendly id for a pair of coordinates. */
export function locationId(latitude: number, longitude: number): string {
  return `loc_${latitude.toFixed(4)}_${longitude.toFixed(4)}`;
}
