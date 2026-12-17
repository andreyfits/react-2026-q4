import { fetchWeather, locationId } from './fetchWeather.ts';
import { jsonResponse, createFetchMock, MINSK_FORECAST } from '../../../testing/test-utils.ts';

function stubOnce(payload: unknown, status = 200): typeof fetch {
  const mock = createFetchMock(() => jsonResponse(payload, { status }));
  vi.stubGlobal('fetch', mock);
  return mock;
}

const controller = () => new AbortController();

describe('fetchWeather', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps the raw response into a rich weather snapshot', async () => {
    stubOnce(MINSK_FORECAST);
    const weather = await fetchWeather(53.9, 27.56, 'metric', controller().signal);
    expect(weather).toMatchObject({
      temperature: 4.2,
      feelsLike: 0.8,
      humidity: 87,
      windSpeed: 14.4,
      windDirection: 220,
      code: 3,
      time: '2026-12-14T15:30',
      timezone: 'Europe/Minsk',
    });
    expect(typeof weather.fetchedAt).toBe('number');
  });

  it('requests the full set of current fields', async () => {
    const mock = stubOnce(MINSK_FORECAST);
    await fetchWeather(53.9, 27.56, 'metric', controller().signal);
    const url = String((mock as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    for (const field of [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
    ]) {
      expect(url).toContain(field);
    }
  });

  it('passes metric units as celsius + km/h', async () => {
    const mock = stubOnce(MINSK_FORECAST);
    await fetchWeather(53.9, 27.56, 'metric', controller().signal);
    const url = String((mock as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toContain('temperature_unit=celsius');
    expect(url).toContain('wind_speed_unit=kmh');
  });

  it('passes imperial units as fahrenheit + mph', async () => {
    const mock = stubOnce(MINSK_FORECAST);
    await fetchWeather(53.9, 27.56, 'imperial', controller().signal);
    const url = String((mock as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toContain('temperature_unit=fahrenheit');
    expect(url).toContain('wind_speed_unit=mph');
  });

  it('asks the API to resolve the location timezone itself', async () => {
    const mock = stubOnce(MINSK_FORECAST);
    await fetchWeather(53.9, 27.56, 'metric', controller().signal);
    const url = String((mock as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    // timezone=auto — current.time arrives already local to the location.
    expect(url).toContain('timezone=auto');
  });

  it('rejects the payload when the observation time or timezone is missing', async () => {
    stubOnce({ current: { ...MINSK_FORECAST.current, time: undefined } });
    await expect(fetchWeather(1, 2, 'metric', controller().signal)).rejects.toThrow(
      /incomplete data/u,
    );

    stubOnce({ ...MINSK_FORECAST, timezone: undefined });
    await expect(fetchWeather(1, 2, 'metric', controller().signal)).rejects.toThrow(
      /incomplete data/u,
    );
  });

  it('throws a readable message when fields are missing', async () => {
    stubOnce({ current: { temperature_2m: 5 } });
    await expect(fetchWeather(1, 2, 'metric', controller().signal)).rejects.toThrow(
      /incomplete data/u,
    );
  });

  it('throws a readable message on HTTP failure', async () => {
    stubOnce({}, 500);
    await expect(fetchWeather(1, 2, 'metric', controller().signal)).rejects.toThrow(/HTTP 500/u);
  });
});

describe('locationId', () => {
  it('is stable for identical coordinates', () => {
    expect(locationId(53.9, 27.56653)).toBe(locationId(53.9, 27.56653));
  });

  it('differs for different coordinates', () => {
    expect(locationId(53.9, 27.5)).not.toBe(locationId(53.9, 27.6));
  });

  it('rounds to 4 decimal places so tiny float noise collapses', () => {
    expect(locationId(53.900001, 27.566531)).toBe(locationId(53.900002, 27.566532));
  });
});
