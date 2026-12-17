import type { CachedWeather, CityResult, Units } from '../../../core/types.ts';
import { locationId } from '../../../core/api/weather/fetchWeather.ts';
import { CityCard } from '../CityCard/CityCard.tsx';
import styles from './SearchResults.module.css';

interface SearchResultsProps {
  results: CityResult[];
  units: Units;
  isSaved: (id: string) => boolean;
  onSave: (city: CityResult, weather: CachedWeather, weatherUnits: Units) => void;
}

/** The list of geocoding matches for one search — one card per candidate place. */
export function SearchResults({ results, units, isSaved, onSave }: SearchResultsProps) {
  return (
    <ul className={styles.list} aria-label="Search results">
      {results.map((city) => {
        const id = locationId(city.latitude, city.longitude);
        return (
          <CityCard key={id} city={city} units={units} isSaved={isSaved(id)} onSave={onSave} />
        );
      })}
    </ul>
  );
}
