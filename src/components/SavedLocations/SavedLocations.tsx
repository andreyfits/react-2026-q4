import type { SavedLocation } from '../../core/types.ts';
import type { SavedLocationsAction } from '../../state/savedLocations/savedLocationsReducer.ts';
import { SavedLocationItem } from './SavedLocationItem/SavedLocationItem.tsx';
import styles from './SavedLocations.module.css';

interface SavedLocationsProps {
  locations: SavedLocation[];
  dispatch: (action: SavedLocationsAction) => void;
}

/** The persisted collection — each item owns its refresh lifecycle. */
export function SavedLocations({ locations, dispatch }: SavedLocationsProps) {
  return (
    <section className={styles.section} aria-label="Saved locations">
      <h2 className={styles.heading}>Saved locations</h2>
      {locations.length === 0 ? (
        <p className={styles.empty}>
          Nothing saved yet — search for a city, show its weather and press Save.
        </p>
      ) : (
        <ul className={styles.list}>
          {locations.map((location) => (
            <SavedLocationItem key={location.id} location={location} dispatch={dispatch} />
          ))}
        </ul>
      )}
    </section>
  );
}
