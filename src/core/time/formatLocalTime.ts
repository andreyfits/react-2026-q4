/**
 * The wall-clock time right now at the location — computed from the IANA timezone
 * the API reports, not from the observation timestamp. Open-Meteo's `current.time`
 * is the moment the weather model produced the reading, quantized to 15-minute
 * steps, so it can lag real time by up to a quarter of an hour; it says when the
 * data was measured, not what time it is.
 *
 * `Intl.DateTimeFormat` carries the full IANA database (DST included), so the
 * conversion is exact for any zone — no manual offset arithmetic.
 */

// Constructing a formatter is the expensive part; the zones repeat across cards
// and re-renders, so keep one per timezone.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timezone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
      // h23 keeps midnight as 00 — the default h24 cycle would print 24:0x.
      hourCycle: 'h23',
    });
    formatters.set(timezone, formatter);
  }
  return formatter;
}

/** Formats `at` in the given IANA zone as "23:53, 15 Dec". Null when the zone is unknown. */
export function formatLocalTime(timezone: string, at: Date = new Date()): string | null {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = formatterFor(timezone).formatToParts(at);
  } catch {
    // An invalid timezone string throws in the constructor — a broken API payload
    // must never crash the whole card.
    return null;
  }
  // formatToParts always emits every requested component, so a plain lookup
  // needs no guards — picking the parts by type frees the output from locale ordering.
  const values: Record<string, string> = {};
  for (const entry of parts) {
    values[entry.type] = entry.value;
  }
  return `${values.hour}:${values.minute}, ${values.day} ${values.month}`;
}
