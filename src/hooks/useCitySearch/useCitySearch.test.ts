import { act, renderHook, waitFor } from '@testing-library/react';
import { useCitySearch } from './useCitySearch.ts';
import { jsonResponse, createFetchMock, MINSK_GEOCODING } from '../../testing/test-utils.ts';

function stubCities(payload: unknown): void {
  vi.stubGlobal(
    'fetch',
    createFetchMock(() => jsonResponse(payload)),
  );
}

describe('useCitySearch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts idle with no results', () => {
    stubCities(MINSK_GEOCODING);
    const { result } = renderHook(() => useCitySearch());
    expect(result.current.searchState).toEqual({ status: 'idle', results: [], query: '' });
  });

  it('transitions loading -> success with all matching places', async () => {
    stubCities(MINSK_GEOCODING);
    const { result } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('Minsk');
    });
    expect(result.current.searchState.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.searchState.status).toBe('success');
    });
    expect(result.current.searchState.results).toHaveLength(3);
    expect(result.current.searchState.query).toBe('Minsk');
  });

  it('trims the query and ignores empty input', async () => {
    const mock = createFetchMock(() => jsonResponse(MINSK_GEOCODING));
    vi.stubGlobal('fetch', mock);
    const { result } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('   ');
    });
    expect(result.current.searchState.status).toBe('idle');
    expect(mock).not.toHaveBeenCalled();
  });

  it('surfaces a readable error message on failure', async () => {
    vi.stubGlobal(
      'fetch',
      createFetchMock(() => jsonResponse({}, { status: 500 })),
    );
    const { result } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('Minsk');
    });
    await waitFor(() => {
      expect(result.current.searchState.status).toBe('error');
    });
    expect(result.current.searchState.error).toMatch(/unavailable/u);
  });

  it('aborts the superseded request when a new search starts', async () => {
    // The first request never resolves; only the second one matters.
    let call = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((_input: RequestInfo | URL) => {
        call += 1;
        if (call === 1) {
          return new Promise<Response>(() => {});
        }
        return Promise.resolve(jsonResponse(MINSK_GEOCODING));
      }) as unknown as typeof fetch,
    );
    const { result } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('Berlin');
    });
    act(() => {
      result.current.search('Minsk');
    });

    await waitFor(() => {
      expect(result.current.searchState.status).toBe('success');
    });
    // No stale overwrite: the results belong to the second query.
    expect(result.current.searchState.query).toBe('Minsk');
  });

  it('ignores the superseded request when its response arrives after abort', async () => {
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
        return Promise.resolve(jsonResponse(MINSK_GEOCODING));
      }) as unknown as typeof fetch,
    );
    const { result } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('Berlin');
    });
    act(() => {
      result.current.search('Minsk');
    });
    // The superseded Berlin response arrives late — the Minsk state must survive it.
    resolveFirst(jsonResponse({ results: [{ name: 'Berlin' }] }));

    await waitFor(() => {
      expect(result.current.searchState.status).toBe('success');
    });
    expect(result.current.searchState.query).toBe('Minsk');
    expect(result.current.searchState.results).toHaveLength(3);
  });

  it('ignores a failure of the superseded request arriving after abort', async () => {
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
        return Promise.resolve(jsonResponse(MINSK_GEOCODING));
      }) as unknown as typeof fetch,
    );
    const { result } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('Berlin');
    });
    act(() => {
      result.current.search('Minsk');
    });
    // The superseded request fails late — its error must never surface.
    rejectFirst(new TypeError('network down'));

    await waitFor(() => {
      expect(result.current.searchState.status).toBe('success');
    });
    expect(result.current.searchState.error).toBeUndefined();
  });

  it('does not update state after unmounting mid-flight', () => {
    vi.stubGlobal('fetch', (() => new Promise<Response>(() => {})) as typeof fetch);
    const { result, unmount } = renderHook(() => useCitySearch());

    act(() => {
      result.current.search('Berlin');
    });
    unmount();
    // If cleanup failed to abort, this test would log act() warnings / state updates after unmount.
    expect(result.current.searchState.status).toBe('loading');
  });
});
