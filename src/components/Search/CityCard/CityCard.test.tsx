import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CityCard } from './CityCard.tsx';
import { jsonResponse, createFetchMock, makeCity, MINSK_FORECAST } from '../../../test-utils.ts';

function stubWeather(payload: unknown = MINSK_FORECAST, status = 200): void {
  vi.stubGlobal(
    'fetch',
    createFetchMock(() => jsonResponse(payload, { status })),
  );
}

function renderCard(
  overrides: Partial<Parameters<typeof CityCard>[0]> = {},
): { onSave: ReturnType<typeof vi.fn> } {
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
    expect(screen.getByRole('button', { name: 'Show weather' })).toBeInTheDocument();
    // No automatic request: weather is strictly on demand.
    expect(fetchMock).not.toHaveBeenCalled();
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
