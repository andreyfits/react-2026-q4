import type { Units } from '../../types.ts';

export function unitSymbol(units: Units): string {
  return units === 'imperial' ? '°F' : '°C';
}

export function windSpeedUnit(units: Units): string {
  return units === 'imperial' ? 'mph' : 'km/h';
}

/** Format a temperature for display. The value is already in the target units —
 * the API is queried with the user's units, so no conversion happens here. */
export function formatTemperature(temperature: number, units: Units): string {
  return `${Math.round(temperature)}${unitSymbol(units)}`;
}

/** Compass direction (16-wind) for a degree value, e.g. 90 → "E". */
export function compassDirection(degrees: number): string {
  const directions = [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
  ];
  const index = Math.round(((degrees % 360) + 360) / 22.5) % 16;
  return directions[index];
}
