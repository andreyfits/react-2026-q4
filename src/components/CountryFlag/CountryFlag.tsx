import styles from './CountryFlag.module.css';

interface CountryFlagProps {
  /** ISO 3166-1 alpha-2 country code as reported by the geocoding API ("BY", "us"). */
  countryCode?: string;
  /** Country name for the accessible label — the flag is meaningless without it. */
  country?: string;
}

/**
 * Flag image for a place. The images are open-meteo's own country-flag set — the
 * same provider as the geocoding API, so no extra third-party dependency. They are
 * SVG, so one asset stays crisp at any density and no srcset is needed.
 * The files are keyed by lowercase ISO code; the API reports mixed case.
 * Renders nothing when the API did not report a code — an empty box would be noise.
 */
export function CountryFlag({ countryCode, country }: CountryFlagProps) {
  if (!countryCode) {
    return null;
  }
  const code = countryCode.toLowerCase();
  const label = country ? `Flag of ${country}` : 'Country flag';
  return (
    <img
      className={styles.flag}
      src={`https://open-meteo.com/images/country-flags/${code}.svg`}
      alt={label}
      width="20"
      height="15"
      loading="lazy"
    />
  );
}
