# Decision log — Weather Dashboard (Task 1)

## 2026-12-12 — Units: passed to the API, stored as fetched

- **Did:** Decided how metric/imperial units flow through the app — types in `src/types.ts`, unit parameters in `src/core/api/weather/fetchWeather.ts`.
- **Options considered:** (1) Always fetch in Celsius and convert for display, storing canonical Celsius. (2) Pass the selected units to the API request itself (`temperature_unit`, `wind_speed_unit`) and store the values exactly as returned, together with the units they belong to. Criteria: what the task text literally requires, how much conversion logic exists to get wrong, what "units preserved per saved location" means for stored data. Reading: `docs/TASK.md` Feature 2–3; Open-Meteo docs linked from the task.
- **Decision & justification:** Chose (2). The task says the selected units are _passed to the API request_, so the request itself carries them — the response arrives ready for display, no conversion layer exists at all, and a saved location's value+units pair is always consistent by construction. A hidden conversion layer would be extra code whose only job is to potentially introduce rounding drift.
- **Concepts explained:** why a value without its unit is meaningless data; how making illegal states unrepresentable (storing the pair together) beats remembering to convert correctly at every usage site.
- **TODO:** When the UI exists, verify visually that switching units and re-fetching actually changes what the API returns.

## 2026-12-12 — One city name, many places: multi-result search

- **Did:** `src/core/api/geocoding/fetchCities.ts` asks the geocoding API for up to 10 candidates and returns them all instead of silently taking `results[0]`.
- **Options considered:** (1) Take the first match only — simpler, one weather card. (2) Show every match as a card and let the user pick the place they meant. Criteria: correctness for ambiguous names ("Minsk" is also a township in Pennsylvania), what the geocoding API is actually designed for (its `count` parameter exists precisely because names are ambiguous). Reading: Open-Meteo geocoding docs.
- **Decision & justification:** Chose (2). Auto-picking the first match is wrong data presented confidently — the ranking is population-based, not intent-based. The user knows which Minsk they mean; the API does not.
- **Concepts explained:** the difference between search-as-lookup (exactly one answer) and search-as-disambiguation (a set of candidates); why `encodeURIComponent` is mandatory for user input inside URLs.
- **TODO:** Done — resolved in the UI as one card per match with per-card "Show weather".

## 2026-12-12 — `useLocalStorage` earns extraction into a custom hook

- **Did:** Extracted `src/hooks/useLocalStorage/useLocalStorage.ts`: lazy initial read, JSON (de)serialization, silent fallback when storage is unavailable or corrupted, setter mirroring the `useState` API (value or updater function).
- **Options considered:** (1) Inline `localStorage` calls wherever persistence is needed. (2) A reusable hook. Criteria: reusability, testability in isolation, whether storage failure handling (private mode, quota, corrupted JSON) should be reimplemented at every call site. Reading: `docs/hooks.md` → Custom Hooks.
- **Decision & justification:** Chose (2) — the failure-handling logic alone is worth writing once, and the updater-function support turns out to be load-bearing later: it is what lets a pure reducer compose through the hook (see 2026-12-13).
- **Concepts explained:** lazy `useState` initializers (the function form runs once, not on every render); why writing inside the updater keeps persistence atomic with the state transition instead of needing a sync effect.
- **TODO:** none.

## 2026-12-13 — Saved locations: pure reducer composed through useState-backed persistence

- **Did:** Built the collection as `savedLocationsReducer` (pure, in `src/state/savedLocations/`) + `useSavedLocations` hook that applies it inside the `useLocalStorage` setter.
- **Options considered:** (1) `useReducer` for the collection + a sync effect writing to storage. (2) `useState` for everything, inline update logic. (3) Pure reducer + useState-powered persistence composing it. Criteria: consistency of add/remove/refetch transitions, expressing the per-item `idle → loading → success/error` lifecycle, unit-testability of the update logic, single source of truth. Reading: `docs/hooks.md` → Basic Hooks (`useState`), Advanced Hooks (`useReducer`).
- **Decision & justification:** Chose (3). The update logic is exactly reducer-shaped — several related transitions over one collection — so it lives in a pure reducer that is trivially unit-testable. But `useReducer` cannot persist: it would need a mirroring effect, which is a second source of truth that can diverge (and double-writes in StrictMode). `useReducer(reducer, initial)` is documented in React's own source as `useState`-powered — composing the pure reducer through the persisted setter is the same architecture with persistence built into the transition itself.
- **Concepts explained:** what a reducer actually is (a pure `(state, action) => state` function — nothing React-specific); why effects that mirror state into storage are a synchronization smell; the remove-while-fetching race and why the reducer ignores lifecycle actions for unknown ids.
- **TODO:** none — the race is covered by a reducer unit test.

## 2026-12-13 — Error Boundary design

- **Did:** `src/components/ErrorBoundary/ErrorBoundary.tsx` at the app root in `main.tsx`; fallback shows a calm message plus the technical detail in a `<pre>`, logging happens once in `componentDidCatch`, and a "Try again" button resets the boundary state. `ThrowButton` triggers a render error on demand.
- **Options considered:** Recovery — (A) reset button in the fallback; (B) tell the user to reload the page; (C) nothing. Criteria: can the user continue without losing everything, what is surfaced vs logged, how the test-trigger demonstrates it. Reading: `docs/README.md` → Error Boundary link.
- **Decision & justification:** Chose (A). On catch the subtree is already unmounted, so recovery means resetting boundary state and letting it re-render fresh — cheap to implement, much better than a dead page. The error message is shown because this is a learning project; a production app might show less.
- **Concepts explained:** why the boundary must be a class (hooks have no `getDerivedStateFromError`/`componentDidCatch` equivalent — the one allowed class component); why errors in event handlers do NOT propagate to boundaries — so `ThrowButton` throws during the render _after_ the click, not inside the handler.
- **TODO:** none.

## 2026-12-14 — Fetching in effects: the status-driven lifecycle

- **Did:** Every request — city search, per-card weather, saved-item refresh — runs through `useEffect` with `AbortController` cleanup. User-triggered transitions to `loading` happen in event handlers; the effect observes `status` and performs the network synchronization.
- **Options considered:** (1) Fetch directly in event handlers (`onClick` async), effects unused. (2) Fetch in effects keyed on artificial counters. (3) Status-driven: handlers only record intent (`loading`), effects perform the fetch whenever status says a request should be in flight. Criteria: cleanup on unmount/removal, no duplicate requests, no state updates after unmount, no artificial dependencies. Reading: `docs/hooks.md` → Basic Hooks (`useEffect`).
- **Decision & justification:** Chose (3). Handlers are outside React's cleanup model — nothing aborts their promises on unmount. Counters retrigger effects but are artificial dependencies linters rightly flag. When `status` itself is the trigger, the dependency list is exactly the values the effect uses, and "a request is in flight" has a single source of truth. For saved items, the reducer ignoring unknown ids covers the remove-while-fetching race; the abort covers unmount.
- **Concepts explained:** why this is not the discouraged "fetching in effects" pattern — effects-for-external-synchronization is the canonical legitimate use; the discouragement targets deriving renderable state in effects. Also: why cleanup must both abort AND guard the resolution handler (abort events race with already-resolved promises).
- **TODO:** none.

## 2026-12-14 — Project structure: co-location by component

- **Did:** Organized `src/` as `core/` (API + pure helpers, one folder per domain), `hooks/`, `state/`, and `components/` with one folder per component containing the component, its CSS module and its test together.
- **Options considered:** (1) Flat `components/` with one global stylesheet and a separate `tests/` tree. (2) Co-located folders with CSS modules. Criteria: how easy it is to move or delete a feature, whether class names can collide, where a newcomer looks for the test of X. Reading: React docs on thinking in components; common community conventions.
- **Decision & justification:** Chose (2). A component is its logic + its styles + its tests — deleting or moving the folder deletes or moves the feature. CSS modules make class names local by construction, so names stay short and never collide; the few genuinely shared styles (buttons, tokens) stay in one small global stylesheet.
- **Concepts explained:** co-location as a dependency-direction tool; what CSS modules compile to and why `:local` scoping removes the need for BEM-style name hygiene.
- **TODO:** none.

## 2026-12-14 — Testing strategy

- **Did:** Vitest + React Testing Library + `user-event`; every network call mocked through a small shared helper (`src/test-utils.ts`) that routes URLs to fixture payloads. Behavior-focused assertions: what the user sees (text, roles, enabled/disabled), not internals.
- **Options considered:** (1) Test implementation details (state values, dispatch spy assertions). (2) Test user-visible behavior. Criteria: which tests survive refactors, what actually protects the grade-relevant requirements. Reading: `docs/README.md` → Vitest / RTL links.
- **Decision & justification:** Chose (2), with one deliberate consequence: because the per-item lifecycle is status-driven, a mocked `dispatch` makes nothing happen — so item tests wire the component to the _real_ reducer through a tiny harness, exactly how `useSavedLocations` composes it in production. That pushed the tests even further toward real behavior.
- **Concepts explained:** why `jsdom`'s `DOMException` fails `instanceof` checks across realms and the fetch mock must discriminate structurally; why deferred promises are needed to observe loading states at all.
- **TODO:** none.

## 2026-12-14 — Deployment layout

- **Did:** The same repository will host several course tasks over time, so each task deploys into a subfolder named after its branch: the built app goes to `<pages>/functional-components/`. `vite.config.ts` uses `base: './'` so asset paths are relative and the build works at any subpath without hardcoding repository or branch names.
- **Options considered:** (1) Deploy at the pages root. (2) Subfolder per task/branch. Criteria: one repo, many tasks, one Pages site — collisions vs coexistence. Reading: Vite `base` docs; GitHub Pages project-site docs.
- **Decision & justification:** Chose (2) — root deployment would be overwritten by the next task. Relative base keeps the build portable.
- **Concepts explained:** why absolute asset paths (`/assets/…`) break on project sites (`user.github.io/repo/`) but work on user sites and custom domains.
- **TODO:** verify the live URL end-to-end after publishing.

## 2026-12-14 — Verification results

- `pnpm test` — all tests passing (behavior-focused, no real network).
- `pnpm coverage` — thresholds enforced by the starter config (statements ≥80%, branches/functions/lines ≥50%); actual coverage is well above them.
- `pnpm lint` — zero errors. `pnpm format` — clean. `pnpm build` — clean.
- `pnpm verify:harness` — intact.
- Husky hooks are the template's originals: pre-commit runs verify+lint+format, pre-push runs verify+test.
- Live URL: https://andreyfits.github.io/react-2026-q4/functional-components/

## 2026-12-14 — Timezone and observation time: resolved by the API, not by us

- **Did:** The weather request now passes `timezone=auto`; the snapshot carries `time` (observation time as local ISO without offset) and `timezone` (the IANA name) and the details view shows them. Geocoding results carry the place's `timezone` too, so cards can show it before any weather is loaded.
- **Options considered:** (1) Compute local time on the client from `utc_offset_seconds` — correct but arithmetic we have to get right at every usage site. (2) Ask the API for `timezone=auto` so `current.time` arrives already as the location's clock reading. (3) Show only the fetch time in the user's own timezone. Criteria: whose clock does the user actually care about (the location's — "it's 15:30 and raining _there_"), how much conversion logic exists to get wrong. Reading: Open-Meteo docs → timezone parameter.
- **Decision & justification:** Chose (2). The API already knows the coordinates' timezone — replicating that resolution client-side is pure liability. The stored string is a local clock reading _without_ offset, so displaying it is plain string formatting (`core/time/formatObservationTime.ts`) with zero timezone arithmetic anywhere in the app. The formatter intentionally does not go through `Date` — parsing "2026-12-14T15:30" as a Date would reinterpret it in the host timezone and undo the whole point.
- **Concepts explained:** the difference between an instant (timestamp) and a clock reading (local time); why "ISO without offset" is exactly the right shape for "the time as observed there".
- **TODO:** none.

## 2026-12-14 — Imagery: flags from open-meteo itself, conditions as inline SVG

- **Did:** Search cards and saved locations show the country's flag; the weather readout shows a condition pictograph (clear sun, sun behind clouds, overcast, fog, drizzle, rain, snow, thunderstorm).
- **Options considered:** Flags — (A) emoji regional indicators; (B) bundle flag assets; (C) a third-party flag CDN; (D) open-meteo's own country-flag set, keyed by the same ISO country code the geocoding API already returns. Weather icons — (A) emoji; (B) an icon font/service; (C) inline SVG grouped from WMO codes. Criteria: does it render everywhere (flag emoji are letters on Windows), bundle cost (flags for ~250 countries), runtime dependencies, accessibility of the result.
- **Decision & justification:** Flags: (D) — `open-meteo.com/images/country-flags/<code>.svg`. Same provider as the data itself, so no extra third-party dependency; vector SVG, so one asset is crisp at any density and no `srcset` variants are needed. Bundling hundreds of flags for a handful of saved cities would be dead weight, and emoji flags don't render on Windows at all. The component renders nothing when the API reports no code — an empty box would be noise. Icons: (C) — a handful of hand-drawn inline SVGs. Many WMO codes differ in intensity, not in kind ("slight rain" vs "violent rain showers"), so `weatherCodeGroup` maps them onto one pictograph per kind; SVG means zero extra requests and no icon service dependency. The glyph is decorative (`aria-hidden`): the human-readable description is always rendered next to it, so a redundant accessible name would double-announce the same information.
- **Concepts explained:** why a pictograph palette is fixed instead of inheriting theme colors (a sun must read as a sun in dark mode too); vector vs raster assets and when `srcset` is actually needed.
- **TODO:** none.

## 2026-12-15 — Full coverage: the gaps were three different kinds of problem

- **Did:** Coverage is now 100/100/100/100 with 149 tests. Inspecting the gaps line by line showed they were not one problem but three, and each got a different treatment.
- **Options considered:** (1) Genuinely reachable but untested behavior — stale responses arriving after a request was superseded (units flipped mid-fetch, card removed mid-load), southern/western coordinate formatting, the singular form of the results count, malformed-input fallbacks, the reference-preserving update of untouched items. (2) Branches unreachable by construction — guards whose callers can only exist in non-loading states (the control is disabled or unmounted while loading), a transform variant no caller uses. For those: (A) cover with contrived tests, (B) hide behind ignore-comments, (C) delete the dead code. (3) Type-only files (interfaces erase at compile time) and the shared test harness — do they distort the measurement enough to warrant exclusion from it?
- **Decision & justification:** (1) Write the tests — the supersede paths are real race conditions a user can actually hit, and they pinned down behavior that was previously only hoped for. (2) Delete the dead code — a guard that cannot fire is not defense in depth, it is noise every reader must reason about; the disabled/absent control already _is_ the guard. Contrived tests for unreachable branches would test the test harness, not the app, and ignore-comments would permanently blur the line between "unreachable" and "untested". (3) No exclusions at all — but only after measuring instead of assuming: type-only files contribute zero statements to the totals (they render as cosmetic 0% rows in the report yet cannot dilute the aggregate), so the baseline coverage config stays exactly as the starter ships it. The one real diluter turned out to be inside the harness itself — the fetch-router mock carried a fallback branch no test could ever fire; it became a binary route with both sides exercised, same dead-code treatment as (2). Also fixed along the way: the error boundary's retry button was missing the shared button class — the one unstyled control in the app.
- **Concepts explained:** branch coverage vs line coverage — a line can execute on every test run while one side of its condition never does; why 100% at this codebase size is a floor rather than a ceiling: its real value is exposing dead code and measurement artifacts, not proving the absence of bugs.
- **TODO:** none.

## 2026-12-15 — Module placement and what "local time" actually means

- **Did:** Moved the shared domain types from the `src` root into `core/` and the shared test harness into `testing/`; replaced the observation-time display with the real wall-clock time at the location, ticking every second.
- **Options considered:** Placement — the `src` root is where files land when there is no better answer; the shared types are exactly the domain vocabulary `core` exists for, and the test harness is not production code, so it gets its own home instead of sitting next to `App.tsx`. Local time — (A) keep showing the API's `current.time` as-is; (B) relabel it honestly as "observed at"; (C) compute the actual wall-clock time from the IANA timezone the API reports — and within (C), compute once per render or tick like a clock.
- **Decision & justification:** (C), ticking. Open-Meteo's `current.time` is quantized to 15-minute model steps — at 23:53 it still reads 23:45 no matter how often you refresh, because it says when the data was measured, not what time it is. Relabeling would be honest but answers a question nobody asks; a label that says "Local time" owes the user the local time. `Intl.DateTimeFormat` carries the full IANA database including DST, so the conversion is exact for any zone with zero manual offset arithmetic — `hourCycle: 'h23'` because the default cycle prints midnight as 24:0x. The display re-renders once a second: a clock that freezes in a long-lived tab is just the next bug report. Formatters are cached per timezone because constructing them is the expensive part, and unknown zones hide the cell — a wrong clock is worse than no clock.
- **Concepts explained:** observation time vs wall-clock time — weather data is a snapshot, a clock is not; why API quirks (15-minute quantization) must shape UI semantics instead of leaking into the interface unexplained.
- **TODO:** none.

## 2026-12-15 — Final verification after imagery, timezone and coverage work

- `pnpm test` — 151 tests passing: flag rendering, icon grouping across all WMO kinds, local-time conversion and ticking, stale-request supersede races, and the integration flow end to end.
- `pnpm coverage` — 100% statements, branches, functions and lines on production code.
- `pnpm lint` — zero errors. `pnpm format` — clean. `pnpm build` — clean. `pnpm verify:harness` — intact.
- Live URL re-verified after redeploy: https://andreyfits.github.io/react-2026-q4/functional-components/
