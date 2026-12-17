import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Search } from './Search.tsx';
import { jsonResponse, createFetchMock, MINSK_GEOCODING } from '../../testing/test-utils.ts';

function renderSearch() {
  const props = {
    units: 'metric' as const,
    onUnitsChange: vi.fn(),
    isSaved: vi.fn(() => false),
    onSave: vi.fn(),
  };
  render(<Search {...props} />);
  return props;
}

function stubGeocoding(payload: unknown, status = 200): void {
  vi.stubGlobal(
    'fetch',
    createFetchMock(() => jsonResponse(payload, { status })),
  );
}

describe('Search', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the initial hint and does not fetch before submit', () => {
    const mock = createFetchMock(() => jsonResponse(MINSK_GEOCODING));
    vi.stubGlobal('fetch', mock);
    renderSearch();

    expect(screen.getByText(/enter a city name/iu)).toBeInTheDocument();
    expect(mock).not.toHaveBeenCalled();
  });

  it('lists every matching place after submitting a city', async () => {
    stubGeocoding(MINSK_GEOCODING);
    const user = userEvent.setup();
    renderSearch();

    await user.type(screen.getByRole('searchbox', { name: /city name/iu }), 'Minsk');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByText('Minsk — Minsk City, Belarus')).toBeInTheDocument();
    });
    expect(screen.getByText('Minsk — Pennsylvania, United States')).toBeInTheDocument();
    expect(screen.getByText('Minsky — Russia')).toBeInTheDocument();
    expect(screen.getByText(/3 places match/iu)).toBeInTheDocument();
  });

  it('uses the singular form when exactly one place matches', async () => {
    stubGeocoding({ results: [MINSK_GEOCODING.results[0]] });
    const user = userEvent.setup();
    renderSearch();

    await user.type(screen.getByRole('searchbox', { name: /city name/iu }), 'Minsk');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByText(/1 place matches/iu)).toBeInTheDocument();
    });
    expect(screen.queryByText(/places match/iu)).not.toBeInTheDocument();
  });

  it('explains when nothing was found, quoting the query', async () => {
    stubGeocoding({});
    const user = userEvent.setup();
    renderSearch();

    await user.type(screen.getByRole('searchbox', { name: /city name/iu }), 'Zxqwv');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByText(/nothing found for «Zxqwv»/iu)).toBeInTheDocument();
    });
  });

  it('shows a readable error on service failure', async () => {
    stubGeocoding({}, 500);
    const user = userEvent.setup();
    renderSearch();

    await user.type(screen.getByRole('searchbox', { name: /city name/iu }), 'Minsk');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable/u);
    });
  });

  it('does not search for blank input', async () => {
    const mock = createFetchMock(() => jsonResponse(MINSK_GEOCODING));
    vi.stubGlobal('fetch', mock);
    const user = userEvent.setup();
    renderSearch();

    await user.type(screen.getByRole('searchbox', { name: /city name/iu }), '   ');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(mock).not.toHaveBeenCalled();
    expect(screen.getByText(/enter a city name/iu)).toBeInTheDocument();
  });
});
