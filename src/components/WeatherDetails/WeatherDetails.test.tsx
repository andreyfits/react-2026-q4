import { render, screen } from '@testing-library/react';
import { WeatherDetails } from './WeatherDetails.tsx';
import { makeWeather } from '../../testing/test-utils.ts';

describe('WeatherDetails', () => {
  it('shows the temperature with the metric symbol and the weather description', () => {
    render(<WeatherDetails weather={makeWeather({ temperature: 4.4, code: 3 })} units="metric" />);
    expect(screen.getByText('4°C')).toBeInTheDocument();
    expect(screen.getByText('Overcast')).toBeInTheDocument();
  });

  it('shows feels-like, humidity and wind details', () => {
    render(
      <WeatherDetails
        weather={makeWeather({ feelsLike: 0.8, humidity: 87, windSpeed: 14.4, windDirection: 220 })}
        units="metric"
      />,
    );
    expect(screen.getByText('Feels like')).toBeInTheDocument();
    expect(screen.getByText('1°C')).toBeInTheDocument();
    expect(screen.getByText('87%')).toBeInTheDocument();
    expect(screen.getByText(/14 km\/h SW/u)).toBeInTheDocument();
  });

  it('renders imperial values as-is — never converts', () => {
    render(
      <WeatherDetails weather={makeWeather({ temperature: 40, windSpeed: 9 })} units="imperial" />,
    );
    expect(screen.getByText('40°F')).toBeInTheDocument();
    expect(screen.getByText(/9 mph/u)).toBeInTheDocument();
  });

  it('shows the condition pictograph next to the weather description text', () => {
    const { container } = render(
      <WeatherDetails weather={makeWeather({ code: 0 })} units="metric" />,
    );

    // The glyph is decorative (aria-hidden); the text carries the meaning for AT.
    expect(container.querySelector('svg[data-group="clear"]')).not.toBeNull();
    expect(screen.getByText('Clear sky')).toBeInTheDocument();
  });

  it('shows the observation time in the location timezone', () => {
    render(
      <WeatherDetails
        weather={makeWeather({ time: '2026-12-14T15:30', timezone: 'Europe/Minsk' })}
        units="metric"
      />,
    );

    expect(screen.getByText('Local time')).toBeInTheDocument();
    expect(screen.getByText(/15:30, 14 Dec/u)).toBeInTheDocument();
    expect(screen.getByText(/Europe\/Minsk/u)).toBeInTheDocument();
  });

  it('falls back to the raw time string when the API shape was unexpected', () => {
    render(<WeatherDetails weather={makeWeather({ time: 'unexpected-shape' })} units="metric" />);

    // Better to show the unformatted value than to hide the line entirely.
    expect(screen.getByText(/unexpected-shape/u)).toBeInTheDocument();
  });
});
