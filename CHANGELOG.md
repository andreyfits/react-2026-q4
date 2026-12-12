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
