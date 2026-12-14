import { act, render, screen } from '@testing-library/react';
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

  it('shows the current wall-clock time in the location timezone', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T20:53:00Z'));
    render(<WeatherDetails weather={makeWeather({ timezone: 'Europe/Minsk' })} units="metric" />);

    // 20:53 UTC is 23:53 in Minsk — the live clock, not the 15-minute observation step.
    expect(screen.getByText('Local time')).toBeInTheDocument();
    expect(screen.getByText(/23:53, 15 Dec/u)).toBeInTheDocument();
    expect(screen.getByText(/Europe\/Minsk/u)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('advances the displayed minute like a real clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T20:53:30Z'));
    render(<WeatherDetails weather={makeWeather({ timezone: 'Europe/Minsk' })} units="metric" />);
    expect(screen.getByText(/23:53, 15 Dec/u)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(31_000);
    });

    expect(screen.getByText(/23:54, 15 Dec/u)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('hides the local time cell when the timezone is unknown', () => {
    render(<WeatherDetails weather={makeWeather({ timezone: 'garbage' })} units="metric" />);

    // A wrong clock is worse than no clock.
    expect(screen.queryByText('Local time')).not.toBeInTheDocument();
  });
});
