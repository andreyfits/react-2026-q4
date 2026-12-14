import { useEffect, useState } from 'react';
import type { CachedWeather, Units } from '../../core/types.ts';
import {
  compassDirection,
  formatTemperature,
  windSpeedUnit,
} from '../../core/temperature/formatTemperature.ts';
import { describeWeatherCode } from '../../core/weatherCodes/weatherCodes.ts';
import { formatLocalTime } from '../../core/time/formatLocalTime.ts';
import { WeatherIcon } from '../WeatherIcon/WeatherIcon.tsx';
import styles from './WeatherDetails.module.css';

interface WeatherDetailsProps {
  weather: CachedWeather;
  units: Units;
}

/** Shared detailed weather readout — used by search result cards and saved locations alike. */
export function WeatherDetails({ weather, units }: WeatherDetailsProps) {
  // "Local time" is a clock, so it must advance like one: re-render once a second
  // and the displayed minute is never stale, even in a long-lived tab.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  const localTime = formatLocalTime(weather.timezone, now);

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
        {localTime !== null ? (
          <div className={styles.cell}>
            <dt>Local time</dt>
            <dd>
              {localTime}
              <span className={styles.timezone}> {weather.timezone}</span>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
