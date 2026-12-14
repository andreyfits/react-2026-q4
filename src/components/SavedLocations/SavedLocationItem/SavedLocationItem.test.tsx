import { useCallback, useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SavedLocation } from '../../../core/types.ts';
import {
  jsonResponse,
  stubFetch,
  makeWeather,
  MINSK_FORECAST,
} from '../../../testing/test-utils.ts';
import {
  savedLocationsReducer,
  type SavedLocationsAction,
} from '../../../state/savedLocations/savedLocationsReducer.ts';
import { SavedLocationItem } from './SavedLocationItem.tsx';

function makeLocation(overrides: Partial<SavedLocation> = {}): SavedLocation {
  return {
    id: 'loc_1_2',
    name: 'Berlin — Germany',
    latitude: 52.52,
    longitude: 13.41,
    countryCode: 'DE',
    timezone: 'Europe/Berlin',
    units: 'metric',
    weather: makeWeather({
      temperature: 20,
      feelsLike: 19,
      code: 2,
      fetchedAt: new Date('2026-12-15T10:00:00').getTime(),
    }),
    status: 'success',
    ...overrides,
  };
}

function stubForecastFetch(payload: object = MINSK_FORECAST) {
  stubFetch(() => jsonResponse(payload));
}

/**
 * The item's fetch lifecycle is status-driven, so tests wire it to the real reducer —
 * exactly how useSavedLocations composes it in the app. Assertions stay at the
 * user-visible level (what renders), not on dispatch internals.
 */
function Harness({ initial }: { initial: SavedLocation }) {
  const [locations, setLocations] = useState<SavedLocation[]>([initial]);
  const dispatch = useCallback((action: SavedLocationsAction) => {
    setLocations((current) => savedLocationsReducer(current, action));
  }, []);
  const location = locations.find((item) => item.id === initial.id);

  if (!location) {
    return null;
  }
  return <SavedLocationItem location={location} dispatch={dispatch} />;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SavedLocationItem', () => {
  it('renders cached weather without fetching', () => {
    stubForecastFetch();
    render(<Harness initial={makeLocation()} />);

    expect(screen.getByText('Berlin — Germany')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Country flag' })).toHaveAttribute(
      'src',
      'https://open-meteo.com/images/country-flags/de.svg',
    );
    expect(screen.getByText(/20°C/u)).toBeInTheDocument();
    expect(screen.getByText(/Partly cloudy/u)).toBeInTheDocument();
    expect(screen.getByText(/87%/u)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('auto-fetches on mount when there is no cached weather', async () => {
    stubForecastFetch();
    render(<Harness initial={makeLocation({ weather: undefined, status: 'idle' })} />);

    expect(screen.getByText('Loading…')).toBeInTheDocument();
    // The fetched temperature (4°C from the stub) replaces the loading state.
    expect(await screen.findByText(/4°C/u)).toBeInTheDocument();
  });

  it('shows a human-readable message when the fetch fails', async () => {
    stubFetch(() => jsonResponse({}, { status: 500 }));
    render(<Harness initial={makeLocation({ weather: undefined, status: 'idle' })} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/unavailable/iu);
  });

  it('refetches and updates the weather when Refresh is clicked', async () => {
    stubForecastFetch();
    const user = userEvent.setup();
    render(<Harness initial={makeLocation()} />);

    expect(screen.getByText(/20°C/u)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Refresh weather for Berlin — Germany' }));

    expect(await screen.findByText(/4°C/u)).toBeInTheDocument();
    expect(screen.queryByText(/20°C/u)).not.toBeInTheDocument();
  });

  it('keeps showing the cached weather while refreshing', async () => {
    // Never resolving fetch keeps the item in the refreshing state.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    const user = userEvent.setup();
    render(<Harness initial={makeLocation()} />);

    await user.click(screen.getByRole('button', { name: 'Refresh weather for Berlin — Germany' }));

    expect(screen.getByText(/20°C/u)).toBeInTheDocument();
    expect(screen.getByText(/refreshing…/u)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Refresh weather for Berlin — Germany' }),
    ).toBeDisabled();
  });

  it('removes the item when Remove is clicked', async () => {
    stubForecastFetch();
    const user = userEvent.setup();
    render(<Harness initial={makeLocation()} />);

    await user.click(screen.getByRole('button', { name: 'Remove Berlin — Germany' }));

    expect(screen.queryByText('Berlin — Germany')).not.toBeInTheDocument();
  });

  it('ignores the in-flight response when the item is removed mid-fetch', async () => {
    let resolveFetch!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ) as unknown as typeof fetch,
    );
    const user = userEvent.setup();
    render(<Harness initial={makeLocation({ weather: undefined, status: 'idle' })} />);

    expect(screen.getByText('Loading…')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Berlin — Germany' }));
    expect(screen.queryByText('Berlin — Germany')).not.toBeInTheDocument();

    // The response arrives after the item is gone — nothing may resurrect or crash.
    resolveFetch(jsonResponse(MINSK_FORECAST));
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(screen.queryByText('Berlin — Germany')).not.toBeInTheDocument();
  });

  it('ignores an in-flight failure when the item is removed mid-fetch', async () => {
    let rejectFetch!: (error: unknown) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((_resolve, reject) => {
            rejectFetch = reject;
          }),
      ) as unknown as typeof fetch,
    );
    const user = userEvent.setup();
    render(<Harness initial={makeLocation({ weather: undefined, status: 'idle' })} />);

    expect(screen.getByText('Loading…')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove Berlin — Germany' }));

    // The failure arrives after the item is gone — no error may surface anywhere.
    rejectFetch(new TypeError('network down'));
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the stored error state with the human-readable message', () => {
    render(
      <Harness
        initial={makeLocation({
          status: 'error',
          error: 'Network error. Check your internet connection and try again.',
        })}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Network error');
    // The stale cached weather stays visible next to the error.
    expect(screen.getByText(/20°C/u)).toBeInTheDocument();
  });

  it('displays the stored values in the location units as-is', () => {
    render(<Harness initial={makeLocation({ units: 'imperial' })} />);

    // Values are stored in the units they were fetched with — display never converts.
    expect(screen.getByText(/20°F/u)).toBeInTheDocument();
  });
});
