import type { CachedWeather, Units } from '../../core/types.ts';
import {
  compassDirection,
  formatTemperature,
  windSpeedUnit,
} from '../../core/temperature/formatTemperature.ts';
import { describeWeatherCode } from '../../core/weatherCodes/weatherCodes.ts';
import { formatObservationTime } from '../../core/time/formatObservationTime.ts';
import { WeatherIcon } from '../WeatherIcon/WeatherIcon.tsx';
import styles from './WeatherDetails.module.css';

interface WeatherDetailsProps {
  weather: CachedWeather;
  units: Units;
}

/** Shared detailed weather readout — used by search result cards and saved locations alike. */
export function WeatherDetails({ weather, units }: WeatherDetailsProps) {
  return (
    <div className={styles.details}>
      <div className={styles.headline}>
        <WeatherIcon code={weather.code} />
        <span className={styles.temperature}>{formatTemperature(weather.temperature, units)}</span>
        <span className={styles.description}>{describeWeatherCode(weather.code)}</span>
      </div>
      <dl className={styles.grid}>
        <div className={styles.cell}>
          <dt>Feels like</dt>
          <dd>{formatTemperature(weather.feelsLike, units)}</dd>
        </div>
        <div className={styles.cell}>
          <dt>Humidity</dt>
          <dd>{Math.round(weather.humidity)}%</dd>
        </div>
        <div className={styles.cell}>
          <dt>Wind</dt>
          <dd>
            {Math.round(weather.windSpeed)} {windSpeedUnit(units)}{' '}
            {compassDirection(weather.windDirection)}
          </dd>
        </div>
        <div className={styles.cell}>
          <dt>Local time</dt>
          <dd>
            {formatObservationTime(weather.time) ?? weather.time}
            <span className={styles.timezone}> {weather.timezone}</span>
          </dd>
        </div>
      </dl>
    </div>
  );
}
