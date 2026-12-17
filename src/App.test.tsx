import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App.tsx';
import { weatherServiceFetch, MINSK_GEOCODING, MINSK_FORECAST } from './testing/test-utils.ts';

function stubService(geocoding: unknown = MINSK_GEOCODING, forecast: unknown = MINSK_FORECAST) {
  vi.stubGlobal('fetch', weatherServiceFetch(geocoding, forecast));
}

async function searchFor(user: ReturnType<typeof userEvent.setup>, query: string) {
  await user.type(screen.getByRole('searchbox', { name: /city name/iu }), query);
  await user.click(screen.getByRole('button', { name: 'Search' }));
}

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('runs the full flow: search, pick a match, show weather, save it', async () => {
    stubService();
    const user = userEvent.setup();
    render(<App />);

    await searchFor(user, 'Minsk');

    // Several matches for the ambiguous name.
    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });
    expect(screen.getByText('Minsk — Pennsylvania, United States')).toBeInTheDocument();

    // Weather on demand for the chosen match.
    const cards = screen.getAllByRole('button', { name: 'Show weather' });
    await user.click(cards[0]);
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    expect(screen.getByText('87%')).toBeInTheDocument();

    // Save it — the location appears in the saved section with its weather.
    await user.click(screen.getByRole('button', { name: 'Save Minsk' }));
    await waitFor(() => {
      expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Save Minsk' })).toBeDisabled();
  });

  it('passes the selected units to the weather request', async () => {
    stubService();
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('radio', { name: '°F' }));
    await searchFor(user, 'Minsk');
    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('button', { name: 'Show weather' })[0]);
    await waitFor(() => {
      expect(screen.getByText('4°F')).toBeInTheDocument();
    });
    const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) =>
      String(c[0]),
    );
    const forecastCall = calls.find((url) => url.includes('/v1/forecast'));
    expect(forecastCall).toContain('temperature_unit=fahrenheit');
  });

  it('preserves the units of a saved location even after switching units', async () => {
    stubService();
    const user = userEvent.setup();
    render(<App />);

    // Save in metric.
    await searchFor(user, 'Minsk');
    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });
    await user.click(screen.getAllByRole('button', { name: 'Show weather' })[0]);
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Save Minsk' }));

    // Switch units — the saved card keeps its original Celsius.
    await user.click(screen.getByRole('radio', { name: '°F' }));
    const savedCard = screen.getByTestId('saved-location-loc_53.9002_27.5665');
    expect(savedCard).toHaveTextContent('4°C');
  });

  it('persists saved locations across a remount', async () => {
    stubService();
    const user = userEvent.setup();
    const first = render(<App />);

    await searchFor(user, 'Minsk');
    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });
    await user.click(screen.getAllByRole('button', { name: 'Show weather' })[0]);
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Save Minsk' }));
    await waitFor(() => {
      expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toBeInTheDocument();
    });

    first.unmount();
    render(<App />);

    // The hydrated card renders immediately from cache — no new fetch needed.
    expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toHaveTextContent('4°C');
  });

  it('removes a saved location', async () => {
    stubService();
    const user = userEvent.setup();
    render(<App />);

    await searchFor(user, 'Minsk');
    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });
    await user.click(screen.getAllByRole('button', { name: 'Show weather' })[0]);
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Save Minsk' }));
    await waitFor(() => {
      expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Remove Minsk — Minsk City, Belarus' }));
    expect(screen.queryByTestId('saved-location-loc_53.9002_27.5665')).not.toBeInTheDocument();
    expect(screen.getByText(/nothing saved yet/iu)).toBeInTheDocument();
  });

  it('refreshes a saved location with fresh weather', async () => {
    stubService();
    const user = userEvent.setup();
    render(<App />);

    await searchFor(user, 'Minsk');
    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });
    await user.click(screen.getAllByRole('button', { name: 'Show weather' })[0]);
    await waitFor(() => {
      expect(screen.getByText('4°C')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Save Minsk' }));
    await waitFor(() => {
      expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toBeInTheDocument();
    });

    // A colder front moves in — same place, same timezone, new readings.
    stubService(MINSK_GEOCODING, {
      ...MINSK_FORECAST,
      current: {
        ...MINSK_FORECAST.current,
        temperature_2m: -8,
        apparent_temperature: -13,
        relative_humidity_2m: 92,
        weather_code: 71,
        wind_speed_10m: 20,
        wind_direction_10m: 310,
      },
    });
    await user.click(
      screen.getByRole('button', { name: 'Refresh weather for Minsk — Minsk City, Belarus' }),
    );
    await waitFor(() => {
      expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toHaveTextContent('-8°C');
    });
    expect(screen.getByTestId('saved-location-loc_53.9002_27.5665')).toHaveTextContent(
      'Slight snow fall',
    );
  });
});
