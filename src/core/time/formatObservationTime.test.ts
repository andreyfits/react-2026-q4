import { describe, expect, it } from 'vitest';
import { formatObservationTime } from './formatObservationTime.ts';

describe('formatObservationTime', () => {
  it('formats the API local ISO reading as clock time plus short date', () => {
    expect(formatObservationTime('2026-12-14T15:30')).toBe('15:30, 14 Dec');
  });

  it('keeps single-digit days unpadded and zero-padded clock parts as-is', () => {
    expect(formatObservationTime('2026-01-05T08:05')).toBe('08:05, 5 Jan');
  });

  it('never shifts the reading — no host timezone arithmetic is involved', () => {
    // Midnight at the location stays midnight regardless of where the tests run.
    expect(formatObservationTime('2026-12-14T00:00')).toBe('00:00, 14 Dec');
  });

  it('returns null for malformed input so callers can hide the line', () => {
    expect(formatObservationTime('not a date')).toBeNull();
    expect(formatObservationTime('')).toBeNull();
  });

  it('returns null for a month number outside the calendar even though the shape matches', () => {
    // "13" satisfies the two-digit regex but has no month name — formatting it
    // would print garbage, so the caller gets null and hides the line instead.
    expect(formatObservationTime('2026-13-01T10:00')).toBeNull();
    expect(formatObservationTime('2026-00-01T10:00')).toBeNull();
  });
});
