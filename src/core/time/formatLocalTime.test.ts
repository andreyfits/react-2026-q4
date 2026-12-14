import { describe, expect, it } from 'vitest';
import { formatLocalTime } from './formatLocalTime.ts';

// 2026-12-15T20:53:00Z — a fixed instant so every assertion below is deterministic.
const AT = new Date('2026-12-15T20:53:00Z');

describe('formatLocalTime', () => {
  it('converts the instant into the location wall clock, not the host clock', () => {
    // Minsk is UTC+3 all year: 20:53 UTC is 23:53 there regardless of the host TZ.
    expect(formatLocalTime('Europe/Minsk', AT)).toBe('23:53, 15 Dec');
  });

  it('handles zones behind UTC, including the date boundary', () => {
    // New York is UTC-5 in December: the same instant is still the 15th there, 15:53.
    expect(formatLocalTime('America/New_York', AT)).toBe('15:53, 15 Dec');
  });

  it('rolls the date forward when the zone crosses midnight', () => {
    // Sydney is UTC+11 in December: 20:53 UTC is already 07:53 on the next day.
    expect(formatLocalTime('Australia/Sydney', AT)).toBe('07:53, 16 Dec');
  });

  it('keeps midnight as 00, never as 24', () => {
    const midnight = new Date('2026-12-15T21:00:00Z'); // exactly 00:00 in Minsk
    expect(formatLocalTime('Europe/Minsk', midnight)).toBe('00:00, 16 Dec');
  });

  it('respects DST rules from the IANA database rather than a fixed offset', () => {
    // New York in July is UTC-4, not the winter UTC-5: 20:53 UTC is 16:53.
    expect(formatLocalTime('America/New_York', new Date('2026-07-15T20:53:00Z'))).toBe(
      '16:53, 15 Jul',
    );
  });

  it('returns null for an unknown timezone instead of throwing', () => {
    expect(formatLocalTime('Not/AZone', AT)).toBeNull();
    expect(formatLocalTime('', AT)).toBeNull();
  });
});
