import { fetchCities, formatCityName } from './fetchCities.ts';
import { jsonResponse, createFetchMock, MINSK_GEOCODING } from '../../../testing/test-utils.ts';

function stubOnce(payload: unknown, status = 200): typeof fetch {
  const mock = createFetchMock(() => jsonResponse(payload, { status }));
  vi.stubGlobal('fetch', mock);
  return mock;
}

const controller = () => new AbortController();

describe('fetchCities', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns every matching place, not just the first one', async () => {
    stubOnce(MINSK_GEOCODING);
    const results = await fetchCities('Minsk', controller().signal);
    expect(results).toHaveLength(3);
    expect(results[0]).toMatchObject({ name: 'Minsk', country: 'Belarus', admin1: 'Minsk City' });
    expect(results[1]).toMatchObject({ country: 'United States' });
  });

  it('maps the ISO country code and the place timezone from the wire format', async () => {
    stubOnce(MINSK_GEOCODING);
    const results = await fetchCities('Minsk', controller().signal);
    // snake_case over the wire (country_code) becomes camelCase in the domain model.
    expect(results[0]).toMatchObject({ countryCode: 'BY', timezone: 'Europe/Minsk' });
    expect(results[1]).toMatchObject({ countryCode: 'US', timezone: 'America/New_York' });
  });

  it('passes the encoded query and asks for several candidates', async () => {
    const mock = stubOnce(MINSK_GEOCODING);
    await fetchCities('San Francisco', controller().signal);
    const url = String((mock as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toContain('name=San%20Francisco');
    expect(url).toContain('count=10');
  });

  it('returns an empty list when nothing matches — not an error', async () => {
    stubOnce({});
    await expect(fetchCities('Zxqwv', controller().signal)).resolves.toEqual([]);
  });

  it('drops entries without a name or coordinates', async () => {
    stubOnce({
      results: [
        { name: 'Valid', latitude: 1, longitude: 2 },
        { name: 'No coordinates' },
        { latitude: 3, longitude: 4 },
      ],
    });
    const results = await fetchCities('x', controller().signal);
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Valid');
  });

  it('throws a readable message for an empty query', async () => {
    stubOnce(MINSK_GEOCODING);
    await expect(fetchCities('   ', controller().signal)).rejects.toThrow(
      'Enter a city name to search.',
    );
  });

  it('throws a readable message on HTTP failure', async () => {
    stubOnce({}, 503);
    await expect(fetchCities('Minsk', controller().signal)).rejects.toThrow(
      /unavailable right now \(HTTP 503\)/u,
    );
  });

  it('throws a network message when fetch itself fails', async () => {
    vi.stubGlobal(
      'fetch',
      createFetchMock(() => new TypeError('Failed to fetch')),
    );
    await expect(fetchCities('Minsk', controller().signal)).rejects.toThrow(/network error/iu);
  });

  it('throws a readable message on malformed JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(new Response('not json', { status: 200 })),
      ) as unknown as typeof fetch,
    );
    await expect(fetchCities('Minsk', controller().signal)).rejects.toThrow(/unreadable response/u);
  });

  it('re-throws abort errors untouched', async () => {
    const abortError = new DOMException('The operation was aborted', 'AbortError');
    vi.stubGlobal(
      'fetch',
      createFetchMock(() => abortError),
    );
    await expect(fetchCities('Minsk', controller().signal)).rejects.toBe(abortError);
  });
});

describe('formatCityName', () => {
  it('joins name, admin1 and country', () => {
    expect(
      formatCityName({
        name: 'Minsk',
        latitude: 1,
        longitude: 2,
        admin1: 'Minsk City',
        country: 'Belarus',
      }),
    ).toBe('Minsk — Minsk City, Belarus');
  });

  it('falls back to country only and to the bare name', () => {
    expect(formatCityName({ name: 'Berlin', latitude: 1, longitude: 2, country: 'Germany' })).toBe(
      'Berlin — Germany',
    );
    expect(formatCityName({ name: 'Nowhere', latitude: 1, longitude: 2 })).toBe('Nowhere');
  });
});
