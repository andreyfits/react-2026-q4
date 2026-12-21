import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { App } from '../../App.tsx';
import {
  catalogFetch,
  jsonResponse,
  makeCharacterDto,
  makePageDto,
  MORTY,
  RICK,
  SUMMER,
} from '../../testing/test-utils.ts';

/** Renders the real route tree at the given URL and exposes the location for assertions. */
function renderApp(initialEntry: string) {
  let locationRef: { current: string } = { current: '' };
  function LocationProbe() {
    const location = useLocation();
    useEffect(() => {
      locationRef.current = location.pathname + location.search;
    }, [location]);
    return null;
  }
  const utils = render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationProbe />
      <Routes>
        <Route path="/*" element={<App />} />
      </Routes>
    </MemoryRouter>,
  );
  return { ...utils, locationRef };
}

function stubCatalogList() {
  const three = makePageDto([RICK, MORTY, SUMMER], { count: 42, pages: 3 });
  vi.stubGlobal(
    'fetch',
    catalogFetch(
      () => jsonResponse(three),
      () => jsonResponse(RICK),
    ),
  );
}

describe('CatalogPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('renders the list once data loads and shows pagination after it', async () => {
    stubCatalogList();
    renderApp('/?page=1');

    expect(screen.getByText('Loading characters…')).toBeInTheDocument();
    expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();
    expect(screen.getByText('Morty Smith')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  });

  it('normalizes a bare URL to ?page=1', async () => {
    stubCatalogList();
    const { locationRef } = renderApp('/');

    await screen.findByText('Rick Sanchez');
    expect(locationRef.current).toBe('/?page=1');
  });

  it('writes the clicked page into the URL and the visible page matches it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubCatalogList();
    const { locationRef } = renderApp('/?page=1');

    await screen.findByText('Rick Sanchez');
    await user.click(screen.getByRole('button', { name: '2' }));

    expect(locationRef.current).toBe('/?page=2');
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });

  it('refetches when the page param changes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const requestedUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        requestedUrls.push(String(input));
        return Promise.resolve(jsonResponse(makePageDto([RICK], { count: 42, pages: 3 })));
      }),
    );
    renderApp('/?page=1');
    await screen.findByText('Rick Sanchez');

    await user.click(screen.getByRole('button', { name: /next/iu }));
    await waitFor(() => {
      expect(requestedUrls.some((url) => url.includes('page=2'))).toBe(true);
    });
  });

  it('debounces search input into the URL and resets the page to 1', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubCatalogList();
    const { locationRef } = renderApp('/?page=2');

    await screen.findByText('Rick Sanchez');
    await user.type(screen.getByLabelText('Search characters'), 'rick');

    // Before the debounce elapses the URL is untouched.
    expect(locationRef.current).not.toContain('search=');
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(locationRef.current).toBe('/?page=1&search=rick');
  });

  it('drops the search param when the input is cleared', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubCatalogList();
    const { locationRef } = renderApp('/?page=1&search=rick');

    await screen.findByText('Rick Sanchez');
    await user.clear(screen.getByLabelText('Search characters'));
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(locationRef.current).toBe('/?page=1');
  });

  it('shows the empty state when the API answers a filter miss', async () => {
    vi.stubGlobal(
      'fetch',
      catalogFetch(
        () => jsonResponse({ error: 'There is nothing here' }, { status: 404 }),
        () => jsonResponse(RICK),
      ),
    );
    renderApp('/?page=1&search=zzzz');

    expect(await screen.findByText('Nothing found — try another name.')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
  });

  it('shows the error state when the request fails', async () => {
    vi.stubGlobal(
      'fetch',
      catalogFetch(
        () => jsonResponse({}, { status: 500 }),
        () => jsonResponse(RICK),
      ),
    );
    renderApp('/?page=1');

    expect(await screen.findByRole('alert')).toHaveTextContent('500');
  });

  it('shows no detail panel on first load', async () => {
    stubCatalogList();
    renderApp('/?page=1');

    await screen.findByText('Rick Sanchez');
    expect(screen.queryByTestId('detail-pane')).not.toBeInTheDocument();
  });

  it('opens the detail beside the list when a card is clicked', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubCatalogList();
    const { locationRef } = renderApp('/?page=1');

    await screen.findByText('Rick Sanchez');
    await user.click(screen.getByText('Rick Sanchez'));

    expect(await screen.findByTestId('detail-pane')).toBeInTheDocument();
    // The list never unmounts — that is the master-detail contract.
    expect(screen.getByText('Morty Smith')).toBeInTheDocument();
    expect(locationRef.current).toBe('/character/1?page=1');
  });

  it('closes the detail via the close button, preserving page and search', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubCatalogList();
    const { locationRef } = renderApp('/character/1?page=2&search=rick');

    await screen.findByTestId('detail-pane');
    await user.click(await screen.findByRole('button', { name: 'Close details' }));

    expect(screen.queryByTestId('detail-pane')).not.toBeInTheDocument();
    expect(locationRef.current).toBe('/?page=2&search=rick');
  });

  it('ignores the superseded request when the page changes mid-flight', async () => {
    const user = userEvent.setup();
    let call = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        call += 1;
        if (call === 1) {
          // The first request hangs until the component aborts it.
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('The operation was aborted', 'AbortError'));
            });
          });
        }
        return Promise.resolve(jsonResponse(makePageDto([MORTY], { count: 42, pages: 3 })));
      }),
    );
    renderApp('/?page=1');
    expect(screen.getByText('Loading characters…')).toBeInTheDocument();

    // Change the search before the first response arrives: the params change aborts
    // the in-flight request, and its late rejection must not clobber the newer state.
    await user.type(screen.getByLabelText('Search characters'), 'm');
    await waitFor(() => {
      expect(call).toBeGreaterThanOrEqual(2);
    });

    expect(await screen.findByText('Morty Smith')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a network failure message when fetch itself rejects', async () => {
    vi.stubGlobal(
      'fetch',
      catalogFetch(
        () => new TypeError('network down'),
        () => jsonResponse(RICK),
      ),
    );
    renderApp('/?page=1');

    expect(await screen.findByRole('alert')).toHaveTextContent('network down');
  });

  it('shows the generic list error when the rejection is not an Error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject('unexpected non-error rejection')),
    );
    renderApp('/?page=1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load characters');
  });

  it('ignores a superseded detail request when the character changes mid-flight', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    let detailCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        if (/\/character\/\d+($|\?)/u.test(String(input))) {
          detailCalls += 1;
          if (detailCalls === 1) {
            // The first detail request hangs until the component aborts it.
            return new Promise<Response>((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                reject(new DOMException('The operation was aborted', 'AbortError'));
              });
            });
          }
          return Promise.resolve(jsonResponse(SUMMER));
        }
        return Promise.resolve(jsonResponse(makePageDto([RICK, MORTY, SUMMER])));
      }),
    );
    renderApp('/character/1?page=1');

    await screen.findByTestId('detail-pane');
    expect(screen.getByText('Loading details…')).toBeInTheDocument();
    // Switch to another character before the first detail response arrives.
    await user.click(screen.getByText('Summer Smith'));
    await waitFor(() => {
      expect(detailCalls).toBe(2);
    });

    expect(await screen.findByText('Citadel of Ricks')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the generic detail error when the rejection is not an Error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (/\/character\/\d+($|\?)/u.test(String(input))) {
          return Promise.reject('unexpected non-error rejection');
        }
        return Promise.resolve(jsonResponse(makePageDto([RICK])));
      }),
    );
    renderApp('/character/1?page=1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load the character');
  });

  it('switches the detail when another card is clicked and closes it on Escape', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    stubCatalogList();
    const { locationRef } = renderApp('/character/1?page=1');

    await screen.findByTestId('detail-pane');
    // Clicking another card switches the detail instead of closing it.
    await user.click(screen.getByText('Summer Smith'));
    expect(locationRef.current).toBe('/character/3?page=1');
    expect(screen.getByTestId('detail-pane')).toBeInTheDocument();

    // Other keys leave the detail alone; Escape is the keyboard way out.
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('detail-pane')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('detail-pane')).not.toBeInTheDocument();
    expect(locationRef.current).toBe('/?page=1');
  });
});

describe('App routing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the About page with the course link', async () => {
    renderApp('/about');

    expect(await screen.findByRole('heading', { name: 'About' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'RS School React course' })).toHaveAttribute(
      'href',
      'https://rs.school/courses/reactjs',
    );
  });

  it('renders the 404 page for unknown routes with a way back', async () => {
    renderApp('/definitely-not-a-route');

    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to the catalog/iu })).toBeInTheDocument();
  });

  it('navigates to About through the header nav link', async () => {
    const user = userEvent.setup();
    stubCatalogList();
    renderApp('/?page=1');

    await screen.findByText('Rick Sanchez');
    await user.click(screen.getByRole('link', { name: 'About' }));

    expect(await screen.findByRole('heading', { name: 'About' })).toBeInTheDocument();
  });

  it('shows the not-found message inside the detail for an unknown character id', async () => {
    vi.stubGlobal(
      'fetch',
      catalogFetch(
        () => jsonResponse(makePageDto([RICK])),
        () => jsonResponse({ error: 'Character not found' }, { status: 404 }),
      ),
    );
    renderApp('/character/99999?page=1');

    expect(await screen.findByRole('alert')).toHaveTextContent('does not exist');
  });

  it('maps detail facts into the panel', async () => {
    vi.stubGlobal(
      'fetch',
      catalogFetch(
        () => jsonResponse(makePageDto([RICK])),
        () => jsonResponse(makeCharacterDto({ name: 'Rick Sanchez', gender: 'Male' })),
      ),
    );
    renderApp('/character/1?page=1');

    expect(await screen.findByText('Citadel of Ricks')).toBeInTheDocument();
    expect(screen.getByText('Earth (C-137)')).toBeInTheDocument();
    expect(screen.getByText('Episodes')).toBeInTheDocument();
  });
});
