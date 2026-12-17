import { act, renderHook } from '@testing-library/react';
import { useLocalStorage } from './useLocalStorage.ts';

const KEY = 'test-key';

beforeEach(() => {
  window.localStorage.clear();
});

describe('useLocalStorage', () => {
  it('returns the initial value when storage is empty', () => {
    const { result } = renderHook(() => useLocalStorage(KEY, ['fallback']));
    expect(result.current[0]).toEqual(['fallback']);
  });

  it('reads a previously persisted value', () => {
    window.localStorage.setItem(KEY, JSON.stringify(['persisted']));
    const { result } = renderHook(() => useLocalStorage(KEY, ['fallback']));
    expect(result.current[0]).toEqual(['persisted']);
  });

  it('persists updates written with a plain value', () => {
    const { result } = renderHook(() => useLocalStorage<string[]>(KEY, []));

    act(() => {
      result.current[1](['one']);
    });

    expect(result.current[0]).toEqual(['one']);
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? 'null')).toEqual(['one']);
  });

  it('supports updater functions applied to the latest state', () => {
    const { result } = renderHook(() => useLocalStorage<string[]>(KEY, []));

    act(() => {
      result.current[1]((previous) => [...previous, 'a']);
    });
    act(() => {
      result.current[1]((previous) => [...previous, 'b']);
    });

    expect(result.current[0]).toEqual(['a', 'b']);
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? 'null')).toEqual(['a', 'b']);
  });

  it('keeps a stable setter identity across renders', () => {
    const { result, rerender } = renderHook(() => useLocalStorage(KEY, 0));
    const first = result.current[1];
    rerender();
    expect(result.current[1]).toBe(first);
  });

  it('falls back cleanly when stored JSON is corrupted', () => {
    window.localStorage.setItem(KEY, '{not valid json');
    const { result } = renderHook(() => useLocalStorage(KEY, 'fallback'));
    expect(result.current[0]).toBe('fallback');
  });

  it('keeps working in-memory when storage writes fail', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceeded', 'QuotaExceededError');
    });
    const { result } = renderHook(() => useLocalStorage(KEY, 0));

    act(() => {
      result.current[1](42);
    });

    expect(result.current[0]).toBe(42);
    vi.restoreAllMocks();
  });

  it('falls back when storage reads fail', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError', 'SecurityError');
    });
    const { result } = renderHook(() => useLocalStorage(KEY, 'safe'));
    expect(result.current[0]).toBe('safe');
    vi.restoreAllMocks();
  });
});
