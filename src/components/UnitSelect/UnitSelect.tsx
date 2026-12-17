import type { Units } from '../../core/types.ts';
import styles from './UnitSelect.module.css';

interface UnitSelectProps {
  value: Units;
  onChange: (units: Units) => void;
}

/** Metric/imperial picker. Units chosen here are passed to the API request itself —
 * temperatures and wind speed arrive from Open-Meteo already converted. */
export function UnitSelect({ value, onChange }: UnitSelectProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>Units</legend>
      <label className={styles.option}>
        <input
          type="radio"
          name="units"
          value="metric"
          checked={value === 'metric'}
          onChange={() => onChange('metric')}
        />
        °C
      </label>
      <label className={styles.option}>
        <input
          type="radio"
          name="units"
          value="imperial"
          checked={value === 'imperial'}
          onChange={() => onChange('imperial')}
        />
        °F
      </label>
    </fieldset>
  );
}
