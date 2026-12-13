import { render, screen } from '@testing-library/react';
import { WeatherDetails } from './WeatherDetails.tsx';
import { makeWeather } from '../../test-utils.ts';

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
});
