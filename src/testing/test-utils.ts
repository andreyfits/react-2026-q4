/**
 * Shared helpers for mocking fetch in tests. No real network ever happens:
 * every test that exercises the service layer stubs globalThis.fetch first.
 */
import type { CachedWeather, CityResult } from '../core/types.ts';

export function jsonResponse(body: unknown, init: { status?: number } = {}): Response {
  const status = init.status ?? 200;
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** A multi-match geocoding payload — several places share one city name. */
export const MINSK_GEOCODING = {
  results: [
    {
      name: 'Minsk',
      latitude: 53.90019,
      longitude: 27.56653,
      country: 'Belarus',
      country_code: 'BY',
      admin1: 'Minsk City',
      population: 1742124,
      timezone: 'Europe/Minsk',
    },
    {
      name: 'Minsk',
      latitude: 40.45,
      longitude: -79.93,
      country: 'United States',
      country_code: 'US',
      admin1: 'Pennsylvania',
      timezone: 'America/New_York',
    },
    {
      name: 'Minsky',
      latitude: 55.7,
      longitude: 37.6,
      country: 'Russia',
      country_code: 'RU',
      timezone: 'Europe/Moscow',
    },
  ],
};

export const BERLIN_GEOCODING = {
  results: [
    {
      name: 'Berlin',
      latitude: 52.52437,
      longitude: 13.41053,
      country: 'Germany',
      country_code: 'DE',
      admin1: 'Land Berlin',
      population: 3426354,
      timezone: 'Europe/Berlin',
    },
  ],
};

export const MINSK_FORECAST = {
  timezone: 'Europe/Minsk',
  current: {
    time: '2026-12-14T15:30',
    temperature_2m: 4.2,
    apparent_temperature: 0.8,
    relative_humidity_2m: 87,
    weather_code: 3,
    wind_speed_10m: 14.4,
    wind_direction_10m: 220,
  },
};

/** A ready-made weather snapshot in the shape CachedWeather uses. */
export function makeWeather(overrides: Partial<CachedWeather> = {}): CachedWeather {
  return {
    temperature: 4.2,
    feelsLike: 0.8,
    humidity: 87,
    windSpeed: 14.4,
    windDirection: 220,
    code: 3,
    time: '2026-12-14T15:30',
    timezone: 'Europe/Minsk',
    fetchedAt: 1700000000000,
    ...overrides,
  };
}

export function makeCity(overrides: Partial<CityResult> = {}): CityResult {
  return {
    name: 'Minsk',
    latitude: 53.90019,
    longitude: 27.56653,
    country: 'Belarus',
    countryCode: 'BY',
    admin1: 'Minsk City',
    population: 1742124,
    timezone: 'Europe/Minsk',
    ...overrides,
  };
}

function isErrorLike(value: unknown): value is Error {
  // Responses carry no `message`; Errors and DOMExceptions do — and DOMException is not
  // guaranteed to be instanceof Error in every realm (jsdom), so discriminate structurally.
  return typeof value === 'object' && value !== null && 'message' in value;
}

/** A fetch mock (vi.fn spy) routing URLs to the given payloads. */
export function createFetchMock(
  handler: (url: string) => Response | Promise<Response> | Error,
): typeof fetch {
  const mock = vi.fn((input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    const outcome = handler(url);
    if (isErrorLike(outcome)) {
      return Promise.reject(outcome);
    }
    return Promise.resolve(outcome);
  });
  return mock as unknown as typeof fetch;
}

export function stubFetch(handler: (url: string) => Response | Error): void {
  vi.stubGlobal('fetch', createFetchMock(handler));
}

/** Route geocoding vs forecast URLs to different payloads in one mock. */
export function weatherServiceFetch(geocoding: unknown, forecast: unknown): typeof fetch {
  return createFetchMock((url) =>
    // The app only ever talks to these two hosts — a ternary keeps both sides
    // exercised instead of carrying a fallback branch no test can reach.
    url.includes('geocoding-api') ? jsonResponse(geocoding) : jsonResponse(forecast),
  );
}
