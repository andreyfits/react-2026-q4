import { useCallback, useState } from 'react';

function readValue<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    // Corrupted JSON or storage unavailable (private mode, quota, SSR) — fall back cleanly.
    return fallback;
  }
}

function writeValue<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable or full — the app keeps working in-memory.
  }
}

/**
 * useState-backed value persisted to localStorage.
 *
 * The setter mirrors the useState API (accepts a value or an updater function), which
 * lets consumers compose pure update functions — including reducers — through it.
 * Writes happen inside the updater so every transition is persisted atomically with
 * the state change itself, with no synchronization effect and no dual source of truth.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
): [T, (value: T | ((previous: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => readValue(key, initialValue));

  const setValue = useCallback(
    (value: T | ((previous: T) => T)) => {
      setStoredValue((previous) => {
        const next = typeof value === 'function' ? (value as (previous: T) => T)(previous) : value;
        writeValue(key, next);
        return next;
      });
    },
    [key],
  );

  return [storedValue, setValue];
}
