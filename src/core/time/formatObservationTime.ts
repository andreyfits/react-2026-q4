const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Format the observation time the API reports with timezone=auto.
 * The input is local ISO *without* offset ("2026-12-14T15:30") — already the clock
 * reading at the location — so it is formatted as a plain string, never shifted
 * through the host timezone. Returns null for malformed input so callers can hide
 * the line instead of showing garbage.
 */
export function formatObservationTime(localIso: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(localIso);
  if (!match) {
    return null;
  }
  const [, , month, day, hours, minutes] = match;
  const monthName = MONTHS[Number(month) - 1];
  if (!monthName) {
    return null;
  }
  return `${hours}:${minutes}, ${Number(day)} ${monthName}`;
}
