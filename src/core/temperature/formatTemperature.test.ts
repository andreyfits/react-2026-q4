import {
  compassDirection,
  formatTemperature,
  unitSymbol,
  windSpeedUnit,
} from './formatTemperature.ts';

describe('formatTemperature', () => {
  it('rounds and appends the Celsius symbol for metric', () => {
    expect(formatTemperature(18.4, 'metric')).toBe('18°C');
    expect(formatTemperature(18.6, 'metric')).toBe('19°C');
  });

  it('appends the Fahrenheit symbol for imperial — no conversion', () => {
    // The API is queried in the user's units, so the value is already correct;
    // formatting must never convert it again.
    expect(formatTemperature(64.4, 'imperial')).toBe('64°F');
  });

  it('handles negative temperatures', () => {
    expect(formatTemperature(-7.5, 'metric')).toBe('-7°C');
  });
});

describe('unitSymbol / windSpeedUnit', () => {
  it('maps units to symbols', () => {
    expect(unitSymbol('metric')).toBe('°C');
    expect(unitSymbol('imperial')).toBe('°F');
  });

  it('maps units to wind speed units', () => {
    expect(windSpeedUnit('metric')).toBe('km/h');
    expect(windSpeedUnit('imperial')).toBe('mph');
  });
});

describe('compassDirection', () => {
  it('maps cardinal directions', () => {
    expect(compassDirection(0)).toBe('N');
    expect(compassDirection(90)).toBe('E');
    expect(compassDirection(180)).toBe('S');
    expect(compassDirection(270)).toBe('W');
  });

  it('maps intercardinal directions', () => {
    expect(compassDirection(45)).toBe('NE');
    expect(compassDirection(220)).toBe('SW');
  });

  it('wraps values outside 0..360', () => {
    expect(compassDirection(360)).toBe('N');
    expect(compassDirection(-90)).toBe('W');
  });
});
