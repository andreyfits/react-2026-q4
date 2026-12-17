import { weatherCodeGroup } from '../../core/weatherCodes/weatherCodes.ts';
import type { WeatherGroup } from '../../core/weatherCodes/weatherCodes.ts';
import styles from './WeatherIcon.module.css';

interface WeatherIconProps {
  /** WMO weather interpretation code. */
  code: number;
}

const CLOUD_PATH = 'M7 18h9.5a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 8.6 4.5 4.5 0 0 0 7 18z';

function Sun({ clipped = false }: { clipped?: boolean }) {
  return (
    <g className={styles.sun}>
      <circle cx={clipped ? 9 : 12} cy={clipped ? 8 : 12} r="3.4" />
      {clipped ? null : (
        <g strokeWidth="1.6" strokeLinecap="round">
          <line x1="12" y1="4.6" x2="12" y2="6.4" />
          <line x1="12" y1="17.6" x2="12" y2="19.4" />
          <line x1="4.6" y1="12" x2="6.4" y2="12" />
          <line x1="17.6" y1="12" x2="19.4" y2="12" />
          <line x1="6.8" y1="6.8" x2="8" y2="8" />
          <line x1="16" y1="16" x2="17.2" y2="17.2" />
          <line x1="6.8" y1="17.2" x2="8" y2="16" />
          <line x1="16" y1="8" x2="17.2" y2="6.8" />
        </g>
      )}
    </g>
  );
}

function Cloud({ dy = 0 }: { dy?: number }) {
  return (
    <path
      className={styles.cloud}
      d={CLOUD_PATH}
      transform={`translate(0 ${dy})`}
      strokeWidth="1.4"
    />
  );
}

function RainDrops({ count, kind }: { count: number; kind: 'rain' | 'drizzle' }) {
  const xs = [9, 12, 15].slice(0, count);
  return (
    <g className={styles.rain} strokeWidth="1.5" strokeLinecap="round">
      {xs.map((x) =>
        kind === 'rain' ? (
          <line key={x} x1={x} y1="19.4" x2={x - 1.1} y2="22.2" />
        ) : (
          <circle key={x} cx={x} cy="20.6" r="0.9" stroke="none" />
        ),
      )}
    </g>
  );
}

function SnowFlakes() {
  return (
    <g className={styles.snow} strokeWidth="1.2" strokeLinecap="round">
      {[9, 12, 15].map((x) => (
        <g key={x}>
          <line x1={x} y1="19.6" x2={x} y2="22" />
          <line x1={x - 1} y1="20.2" x2={x + 1} y2="21.4" />
          <line x1={x + 1} y1="20.2" x2={x - 1} y2="21.4" />
        </g>
      ))}
    </g>
  );
}

function GroupGlyph({ group }: { group: WeatherGroup }) {
  switch (group) {
    case 'clear':
      return <Sun />;
    case 'partly-cloudy':
      return (
        <>
          <Sun clipped />
          <Cloud dy={2} />
        </>
      );
    case 'overcast':
      return (
        <>
          <path
            className={styles.cloudDim}
            d={CLOUD_PATH}
            transform="translate(3 -2.5) scale(0.9)"
            strokeWidth="1.4"
          />
          <Cloud dy={1.5} />
        </>
      );
    case 'fog':
      return (
        <>
          <Cloud dy={-1.5} />
          <g className={styles.fogLines} strokeWidth="1.5" strokeLinecap="round">
            <line x1="7" y1="18.6" x2="17" y2="18.6" />
            <line x1="8.5" y1="21" x2="15.5" y2="21" />
          </g>
        </>
      );
    case 'drizzle':
      return (
        <>
          <Cloud dy={-1} />
          <RainDrops count={3} kind="drizzle" />
        </>
      );
    case 'rain':
      return (
        <>
          <Cloud dy={-1} />
          <RainDrops count={3} kind="rain" />
        </>
      );
    case 'snow':
      return (
        <>
          <Cloud dy={-1} />
          <SnowFlakes />
        </>
      );
    case 'thunderstorm':
      return (
        <>
          <Cloud dy={-1} />
          <path className={styles.bolt} d="M12.6 18.6 10 22l1.7.2-1.2 3 3.4-3.8-1.8-.2z" />
        </>
      );
    case 'unknown':
      return (
        <g className={styles.unknown}>
          <circle cx="12" cy="12" r="8" fill="none" strokeWidth="1.4" strokeDasharray="2.5 2" />
          <text x="12" y="15.6" textAnchor="middle" fontSize="9">
            ?
          </text>
        </g>
      );
  }
}

/**
 * Condition glyph for a WMO weather code. Inline SVG on purpose: no extra requests,
 * no runtime dependency on an icon service, and the shapes inherit nothing from the
 * host page — the palette is fixed (see CHANGELOG.md).
 *
 * Decorative by design: the human-readable description is always rendered next to
 * the icon in WeatherDetails, so the glyph is hidden from assistive technology —
 * a redundant accessible name would double-announce the same information.
 */
export function WeatherIcon({ code }: WeatherIconProps) {
  const group = weatherCodeGroup(code);
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      data-group={group}
    >
      <GroupGlyph group={group} />
    </svg>
  );
}
