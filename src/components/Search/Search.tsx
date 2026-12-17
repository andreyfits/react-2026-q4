import { useState, type FormEvent } from 'react';
import type { CachedWeather, CityResult, Units } from '../../core/types.ts';
import { useCitySearch } from '../../hooks/useCitySearch/useCitySearch.ts';
import { UnitSelect } from '../UnitSelect/UnitSelect.tsx';
import { SearchResults } from './SearchResults/SearchResults.tsx';
import styles from './Search.module.css';

interface SearchProps {
  units: Units;
  onUnitsChange: (units: Units) => void;
  isSaved: (id: string) => boolean;
  onSave: (city: CityResult, weather: CachedWeather, weatherUnits: Units) => void;
}

/**
 * City search: controlled input + units picker, then the list of matching places.
 * A city name is ambiguous, so every match is shown as a card — the user picks
 * the right one and asks for its weather.
 */
export function Search({ units, onUnitsChange, isSaved, onSave }: SearchProps) {
  const [inputValue, setInputValue] = useState('');
  const { searchState, search } = useCitySearch();

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    search(inputValue);
  }

  return (
    <section className={styles.section} aria-label="City search">
      <search>
        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="search"
            className={styles.input}
            placeholder="Search for a city — e.g. Minsk"
            aria-label="City name"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
          />
          <UnitSelect value={units} onChange={onUnitsChange} />
          <button type="submit" className="button" disabled={searchState.status === 'loading'}>
            {searchState.status === 'loading' ? 'Searching…' : 'Search'}
          </button>
        </form>
      </search>

      <div className={styles.results} aria-live="polite">
        {searchState.status === 'loading' ? (
          <output className={styles.loading} aria-label="Searching">
            Searching…
          </output>
        ) : null}

        {searchState.status === 'error' ? (
          <p className={styles.error} role="alert">
            {searchState.error}
          </p>
        ) : null}

        {searchState.status === 'success' && searchState.results.length === 0 ? (
          <p className={styles.hint}>
            Nothing found for «{searchState.query}». Check the spelling and try again.
          </p>
        ) : null}

        {searchState.status === 'success' && searchState.results.length > 0 ? (
          <>
            <p className={styles.hint}>
              {searchState.results.length}{' '}
              {searchState.results.length === 1 ? 'place matches' : 'places match'} «
              {searchState.query}» — pick yours:
            </p>
            <SearchResults
              results={searchState.results}
              units={units}
              isSaved={isSaved}
              onSave={onSave}
            />
          </>
        ) : null}

        {searchState.status === 'idle' ? (
          <p className={styles.hint}>
            Enter a city name and press Search to see matching places and their weather.
          </p>
        ) : null}
      </div>
    </section>
  );
}
