import { useState } from 'react';
import type { CachedWeather, CityResult, Units } from './core/types.ts';
import { useSavedLocations } from './hooks/useSavedLocations/useSavedLocations.ts';
import { locationId } from './core/api/weather/fetchWeather.ts';
import { formatCityName } from './core/api/geocoding/fetchCities.ts';
import { Search } from './components/Search/Search.tsx';
import { SavedLocations } from './components/SavedLocations/SavedLocations.tsx';
import { ThrowButton } from './components/ThrowButton/ThrowButton.tsx';
import styles from './App.module.css';

export function App() {
  // Units live at the top level: they shape the next search/fetch request and are
  // snapshotted into each saved location at the moment it is saved.
  const [units, setUnits] = useState<Units>('metric');
  const { locations, dispatch, isSaved } = useSavedLocations();

  function handleSave(city: CityResult, weather: CachedWeather, weatherUnits: Units): void {
    dispatch({
      type: 'added',
      location: {
        id: locationId(city.latitude, city.longitude),
        name: formatCityName(city),
        latitude: city.latitude,
        longitude: city.longitude,
        countryCode: city.countryCode,
        timezone: city.timezone,
        units: weatherUnits,
        weather,
        status: 'success',
      },
    });
  }

  return (
    <main className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.title}>Weather Dashboard</h1>
        <ThrowButton />
      </header>

      <Search units={units} onUnitsChange={setUnits} isSaved={isSaved} onSave={handleSave} />

      <SavedLocations locations={locations} dispatch={dispatch} />
    </main>
  );
}
