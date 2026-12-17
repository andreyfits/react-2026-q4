import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CityCard } from './CityCard.tsx';
import {
  jsonResponse,
  createFetchMock,
  makeCity,
  MINSK_FORECAST,
} from '../../../testing/test-utils.ts';

function stubWeather(payload: unknown = MINSK_FORECAST, status = 200): void {
  vi.stubGlobal(
    'fetch',
    createFetchMock(() => jsonResponse(payload, { status })),
  );
}

function renderCard(overrides: Partial<Parameters<typeof CityCard>[0]> = {}): {
  onSave: ReturnType<typeof vi.fn>;
} {
  // The spy is created outside the props object so its type stays a Mock —
  // spreading overrides would otherwise widen it to a union with the plain signature.
  const onSave = vi.fn();
  const props = {
    city: makeCity(),
    units: 'metric' as const,
    isSaved: false,
    ...overrides,
  };
  render(<CityCard {...props} onSave={onSave} />);
  return { onSave };
}

describe('CityCard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows geo details without fetching anything', () => {
    const fetchMock = createFetchMock(() => jsonResponse(MINSK_FORECAST));
    vi.stubGlobal('fetch', fetchMock);
    renderCard();

    expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    expect(screen.getByText(/53.90° N, 27.57° E/u)).toBeInTheDocument();
    expect(screen.getByText(/pop\. 1,742,124/u)).toBeInTheDocument();
    expect(screen.getByText(/Europe\/Minsk/u)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Flag of Belarus' })).toHaveAttribute(
      'src',
      'https://open-meteo.com/images/country-flags/by.svg',
    );
    expect(screen.getByRole('button', { name: 'Show weather' })).toBeInTheDocument();
    // No automatic request: weather is strictly on demand.
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('formats southern and western coordinates and omits missing metadata', () => {
    stubWeather();
    renderCard({
      city: makeCity({
        name: 'Rio',
        latitude: -22.9068,
        longitude: -43.1729,
        population: undefined,
        timezone: undefined,
      }),
    });

    expect(screen.getByText(/22.91° S, 43.17° W/u)).toBeInTheDocument();
    expect(screen.queryByText(/pop\./u)).not.toBeInTheDocument();
    expect(screen.queryByText(/Europe\//u)).not.toBeInTheDocument();
  });

  it('discards the stale response when a units change supersedes the in-flight request', async () => {
    let resolveFirst!: (response: Response) => void;
    let call = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        call += 1;
        if (call === 1) {
          return new Promise<Response>((resolve) => {
            resolveFirst = resolve;
          });
        }
        return Promise.resolve(jsonResponse(MINSK_FORECAST));
      }) as unknown as typeof fetch,
    );
    const user = userEvent.setup();
    const onSave = vi.fn();
    const city = makeCity();
    const { rerender } = render(
      <CityCard city={city} units="metric" isSaved={false} onSave={onSave} />,
    );

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    // The user flips units mid-flight: the first request is aborted, a fresh one starts.
    rerender(<CityCard city={city} units="imperial" isSaved={false} onSave={onSave} />);
    // The stale metric response arrives late — it must not overwrite the imperial one.
    resolveFirst(
      jsonResponse({
        ...MINSK_FORECAST,
        current: { ...MINSK_FORECAST.current, temperature_2m: 99 },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('4°F')).toBeInTheDocument();
    });
    expect(screen.queryByText('99°F')).not.toBeInTheDocument();
  });

  it('discards a stale failure when a units change supersedes the in-flight request', async () => {
    let rejectFirst!: (error: unknown) => void;
    let call = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        call += 1;
        if (call === 1) {
          return new Promise<Response>((_resolve, reject) => {
            rejectFirst = reject;
          });
        }
        return Promise.resolve(jsonResponse(MINSK_FORECAST));
      }) as unknown as typeof fetch,
    );
    const user = userEvent.setup();
    const onSave = vi.fn();
    const city = makeCity();
    const { rerender } = render(
      <CityCard city={city} units="metric" isSaved={false} onSave={onSave} />,
    );

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    rerender(<CityCard city={city} units="imperial" isSaved={false} onSave={onSave} />);
    // The superseded request fails late — its error must not surface.
    rejectFirst(new TypeError('network down'));

    await waitFor(() => {
      expect(screen.getByText('4°F')).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('fetches and displays rich weather after clicking Show weather', async () => {
    stubWeather();
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Show weather' }));

    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    expect(screen.getByText('Overcast')).toBeInTheDocument();
    expect(screen.getByText('87%')).toBeInTheDocument();
    expect(screen.getByText(/14 km\/h SW/u)).toBeInTheDocument();
  });

  it('shows a loading state while the request is in flight', async () => {
    // Never resolving fetch keeps the card in the loading state.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    expect(screen.getByText('Loading weather…')).toBeInTheDocument();
  });

  it('requests the API in the currently selected units', async () => {
    const mock = createFetchMock(() => jsonResponse(MINSK_FORECAST));
    vi.stubGlobal('fetch', mock);
    const user = userEvent.setup();
    renderCard({ units: 'imperial' });

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    await waitFor(() => {
      expect(screen.getByText('4°F')).toBeInTheDocument();
    });
    const url = String((mock as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toContain('temperature_unit=fahrenheit');
  });

  it('shows a readable error and a retry path on failure', async () => {
    stubWeather({}, 500);
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable/u);
    });

    stubWeather();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
  });

  it('hands city, weather and the units-at-fetch to onSave', async () => {
    stubWeather();
    const user = userEvent.setup();
    const props = renderCard();

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Save Minsk' }));

    expect(props.onSave).toHaveBeenCalledTimes(1);
    const [city, weather, weatherUnits] = props.onSave.mock.calls[0];
    expect(city.name).toBe('Minsk');
    expect(weather.temperature).toBe(4.2);
    expect(weatherUnits).toBe('metric');
  });

  it('shows Saved state and disables the save button when already saved', async () => {
    stubWeather();
    const user = userEvent.setup();
    renderCard({ isSaved: true });

    await user.click(screen.getByRole('button', { name: 'Show weather' }));
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Save Minsk' })).toBeDisabled();
  });
});
