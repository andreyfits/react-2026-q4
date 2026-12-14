import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeatherIcon } from './WeatherIcon.tsx';

function renderIcon(code: number) {
  const { container } = render(<WeatherIcon code={code} />);
  const svg = container.querySelector('svg');
  expect(svg).not.toBeNull();
  return svg as SVGSVGElement;
}

describe('WeatherIcon', () => {
  it('is hidden from assistive technology — the adjacent text carries the meaning', () => {
    const svg = renderIcon(0);

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it.each([
    [0, 'clear'],
    [1, 'clear'],
    [2, 'partly-cloudy'],
    [3, 'overcast'],
    [45, 'fog'],
    [48, 'fog'],
    [51, 'drizzle'],
    [57, 'drizzle'],
    [61, 'rain'],
    [82, 'rain'],
    [71, 'snow'],
    [86, 'snow'],
    [95, 'thunderstorm'],
    [99, 'thunderstorm'],
    [12345, 'unknown'],
  ])('groups WMO code %i into the %s pictograph', (code, group) => {
    expect(renderIcon(code)).toHaveAttribute('data-group', group);
  });

  it('shares one pictograph across intensity variants of the same kind', () => {
    // Slight rain and violent rain showers differ in intensity, not in kind.
    expect(renderIcon(61)).toHaveAttribute('data-group', 'rain');
    expect(renderIcon(82)).toHaveAttribute('data-group', 'rain');
  });
});
