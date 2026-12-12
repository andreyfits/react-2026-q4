# Decision log — Weather Dashboard (Task 1)

## 2026-12-12 — Units: passed to the API, stored as fetched

- **Did:** Decided how metric/imperial units flow through the app — types in `src/types.ts`, unit parameters in `src/core/api/weather/fetchWeather.ts`.
- **Options considered:** (1) Always fetch in Celsius and convert for display, storing canonical Celsius. (2) Pass the selected units to the API request itself (`temperature_unit`, `wind_speed_unit`) and store the values exactly as returned, together with the units they belong to. Criteria: what the task text literally requires, how much conversion logic exists to get wrong, what "units preserved per saved location" means for stored data. Reading: `docs/TASK.md` Feature 2–3; Open-Meteo docs linked from the task.
- **Decision & justification:** Chose (2). The task says the selected units are _passed to the API request_, so the request itself carries them — the response arrives ready for display, no conversion layer exists at all, and a saved location's value+units pair is always consistent by construction. A hidden conversion layer would be extra code whose only job is to potentially introduce rounding drift.
- **Concepts explained:** why a value without its unit is meaningless data; how making illegal states unrepresentable (storing the pair together) beats remembering to convert correctly at every usage site.
- **TODO:** When the UI exists, verify visually that switching units and re-fetching actually changes what the API returns.
