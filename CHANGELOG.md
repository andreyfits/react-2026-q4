# Decision log — Character Catalog (Task 2)

## 2026-12-16 — Router choice: React Router over TanStack Router

- **Did:** Chose the routing library the whole task stands on, before writing any routing code. Installed `react-router` v8.
- **Options considered:** (1) React Router. (2) TanStack Router. Criteria: which API the task's graded concepts (nested layouts, `Outlet`, params, search params) are documented against in the course materials; the data-loading model and how much machinery it needs at this app's size; bundle/learning cost; how the choice pairs with the state/query libraries later in the program. Reading: `docs/router.md` → _Getting Started_ / _API Reference_.
- **Decision & justification:** Chose (1). The course theory module and `docs/router.md` teach React Router directly — there is no translation gap between the reading and the doing. Its declarative API is close to plain React thinking (routes as composition), while TanStack Router would add a second mental model (type-safe search schemas, route-tree configuration) on top of learning routing itself. TanStack's first-class type safety for search params is genuinely attractive for a URL-driven app like this one — the tradeoff was accepted consciously: this task grades routing fundamentals, and learning them in the ecosystem's incumbent library transfers better. Nothing in the choice closes a later door — React Router composes with either of the program's state/query paths.
- **Concepts explained:** the difference between a router as a component-composition primitive versus a router as a typed state machine for the URL; why "what will I debug at 1am" is a legitimate selection criterion.
- **TODO:** none.

## 2026-12-16 — Project structure: co-location by feature, core separate from UI

- **Did:** Laid out `src/` as `core/` (domain types + API layer, one file per concern), `components/` (one folder per component: component + CSS module + test together), `pages/` (route-level components, same layout) and `testing/` (shared harness). Domain types (`core/types.ts`) are defined independently of the API payload shapes (`core/api/rickAndMorty.dto.ts`).
- **Options considered:** (1) Mirror the API's DTO shape everywhere — fewer lines, but the UI then depends on a third-party payload. (2) Own domain types mapped at the API boundary. Criteria: what breaks when the API renames a field; where a newcomer looks for the test of X. Reading: React docs on thinking in components; common community conventions.
- **Decision & justification:** Chose (2). The API boundary is the one place that should know about `origin.name` being nested or `episode` being a URL list — inside the app a character has an `origin: string` and an `episodeCount: number`. Co-location means deleting a feature's folder deletes the feature.
- **Concepts explained:** an anti-corruption layer in miniature — why mapping at the boundary is cheap insurance even when the shapes are similar today.
- **TODO:** none.

## 2026-12-16 — API layer: a filter-miss 404 is data, not failure

- **Did:** Implemented `fetchCharacters(page, search, signal?)`. The Rick & Morty API answers a filter that matched nothing with HTTP 404 and an `{ error }` body — the fetcher translates exactly that case into a `NoResultsError` domain error; any other non-OK status throws a plain error.
- **Options considered:** (1) Treat every 404 as a failure and show the error state. (2) Inspect the 404 body and treat the documented filter-miss as a valid empty result. (3) Catch 404s in the component. Criteria: whose job is it to know the API's 404 semantics; what the UI should distinguish (empty result vs broken request). Reading: the API's REST docs — filtering section.
- **Decision & justification:** Chose (2), at the boundary. Semantically "nothing matched" is a successful query with an empty answer set — the user typed a name that doesn't exist, which is not a failure and shouldn't look like one. The component decides how to render each case, but it shouldn't have to know that this particular API overloads 404.
- **Concepts explained:** why `instanceof` domain errors beat string-sniffing at call sites; why the fetcher accepts an `AbortSignal` even though nothing cancels yet — pagination and search will make requests supersede each other within a day.
- **TODO:** none.

## 2026-12-17 — Router mode: declarative over data mode

- **Did:** Chose how React Router is wired: `<Routes>`/`<Route>` composition with fetching inside components, not a data router with loaders.
- **Options considered:** (1) Data mode (`createBrowserRouter`, loaders/actions). (2) Declarative mode with component-driven fetching. Criteria: this app's size (two small GETs); where loading/error should be handled (per-panel — the list must not block on the detail and vice versa); testability with the harness knowledge already acquired. Reading: `docs/router.md` → _Getting Started_ and the data-router links.
- **Decision & justification:** Chose (2). Loaders pay off when mutations, revalidation and coordinated pending states enter the picture; here they would mostly relocate the same logic behind a bigger API surface. Testing stays close to what the course already practiced — stub `fetch`, render with `MemoryRouter`, assert on behavior — instead of `createMemoryRouter` boilerplate that buys nothing at this size.
- **Concepts explained:** what a loader actually is (a data-fetching contract hoisted into the route tree so the router can coordinate it) and why coordination is exactly what this app doesn't need yet.
- **TODO:** none.

## 2026-12-17 — Pagination: a windowed control, and the ES2023 bump

- **Did:** Built the pagination as a window of pages around the current one with first/last always reachable and ellipses for the gaps, plus prev/next controls with proper disabled and `aria-current` states. Bumped `tsconfig` target/lib to ES2023 because the window builder uses `Array#toSorted` (the lint-preferred non-mutating sort) and ES2022 doesn't type it.
- **Options considered:** (1) Prev/next only. (2) Every page number (the API reports ~42 pages). (3) A windowed control. Criteria: what a user can actually operate; what survives a cross-checker clicking around. Reading: common pagination UX patterns.
- **Decision & justification:** Chose (3). Forty-two buttons is noise; prev/next alone can't jump. The window is small pure logic (`pageItems`) — exactly the kind of function that earns its unit tests. On the language bump: every evergreen browser and Node 24 implement ES2023 natively, so targeting it is not a compatibility risk.
- **Concepts explained:** why non-mutating array methods (`toSorted`, `toSpliced`) exist — mutation during render logic is a React footgun the language now helps avoid.
- **TODO:** none.

## 2026-12-17 — URL schema: query string for list state, path param for the detail

- **Did:** Fixed the URL design before building pages on it: `/?page=2&search=rick` carries the list state; `/character/:id` is a nested child route rendering the detail through the catalog's `<Outlet>`; a shared layout wraps everything with its own `<Outlet>`. Wired `BrowserRouter` with a basename derived from Vite's base so the app can live under a subpath when deployed.
- **Options considered:** (1) Everything in the query string (`/?page=2&details=1`). (2) Everything in the path (`/page/2/character/1`). (3) Hybrid: query for the list's filter state, path param for the detail. Criteria: the FAQ's requirement that `?page=1` is always present; the spec's demand that the detail be "a route with a param"; shareable links; back/forward behavior. Reading: `docs/router.md` → _Basic Routing_ and _Hooks_ (`useSearchParams`, `useParams`).
- **Decision & justification:** Chose (3) — it's the only reading that satisfies both hard requirements at once: the FAQ nails the page into the query string, and `?details=1` would not be "a route with a param" while `/character/1` is. It also composes correctly: `/character/1?page=2&search=rick` carries everything, and closing the detail is just navigating back to `/` with the query string preserved.
- **Concepts explained:** the URL as the single source of truth — if a piece of visible state isn't in the URL, a shared link can't reproduce it and the back button can't reach it.
- **TODO:** none.

## 2026-12-18 — Search: debounced write into the URL, page reset to 1

- **Did:** The search input keeps keystrokes in local state (typing must feel instant), writes `?search=` after 400 ms of quiet, drops the param when cleared, and always resets `page` to 1 on a new search. Bare URLs normalize to `?page=1` via a replace-navigation. External URL changes (back/forward, pasted links) flow back into the input by adjusting state during render.
- **Options considered:** (1) Write every keystroke straight into the URL. (2) Debounce. (3) A search button/submit. Criteria: number of history entries and requests per typed word; what the FAQ's examples imply about typed search. Reading: `useSearchParams` docs; debounce as a UI pattern.
- **Decision & justification:** Chose (2). Per-keystroke URLs spam both history and the API; a submit button contradicts the FAQ's live-search examples. The page reset is not optional: a new filter is a new list — continuing from the old page would skip results or land past the end. State adjusted during render (the React-endorsed pattern) replaces what would otherwise be a syncing effect with its extra render pass.
- **Concepts explained:** why "adjust state during render" is safe (React re-renders immediately without committing the stale pass) while setState-in-effect is a cascading-render bug farm.
- **TODO:** none.

## 2026-12-18 — Fetch state: keyed results instead of effect loading flags

- **Did:** Data fetching in both panels stores results keyed by the params that produced them (`{ key, data?, error? }`). `loading` is derived — the stored key hasn't caught up with the URL yet — so effects only write asynchronously when responses arrive. Superseded requests are aborted; an abort is not an error.
- **Options considered:** (1) `setLoading(true)` synchronously at the top of the effect. (2) Keyed results with derived loading. Criteria: the starter lints `react/set-state-in-effect` as an error — suppress it or restructure; race safety when params change mid-flight. Reading: React docs — "You Might Not Need an Effect".
- **Decision & justification:** Chose (2). The synchronous setState version is exactly what the lint rule exists to prevent — a cascading render on every param change. The keyed version is smaller, lint-clean, and removes a whole class of stale-state bugs: a late response from a superseded request simply doesn't match the current key.
- **Concepts explained:** derivation over synchronization — if a value can be computed from what you already know during render, storing it in state is a bug waiting to desynchronize.
- **TODO:** none.

## 2026-12-18 — Close interactions: button and Escape, no backdrop click

- **Did:** The detail panel closes via an explicit close button or the Escape key; either way the navigation returns to `/` with the query string intact, so page and search survive.
- **Options considered:** (1) Close button only. (2) Button + click-on-empty-list-space. (3) Button + Escape. Criteria: what the spec requires ("a close control"); accessibility — a click target on a static element is a pointer-only path keyboard users can't reach (`jsx-a11y` errors confirmed it); E2E determinism. Reading: jsx-a11y rules `click-events-have-key-events` / `no-static-element-interactions`.
- **Decision & justification:** Chose (3). The backdrop click was implemented first and then deliberately removed: it satisfied nothing in the spec, failed the a11y lint for a real reason (keyboard users), and positional clicking was already flaky in E2E. Escape is globally additive — it conflicts with nothing and matches how dialogs close platform-wide.
- **Concepts explained:** additive keyboard support vs. the a11y violation pattern — a mouse-only gesture is fine as a shortcut only when the same action has a proper interactive control, which the close button already is.
- **TODO:** none.

## 2026-12-19 — Testing strategy: behavior over implementation

- **Did:** Unit tests run through Vitest + React Testing Library with the network fully mocked: a shared harness (`testing/test-utils.ts`) routes URLs to fixture payloads — list vs detail discrimination included — so no test ever touches the real API. Assertions target user-visible behavior (text, roles, enabled/disabled states, the URL), not internals.
- **Options considered:** (1) Test implementation details (state values, effect counts). (2) Test user-visible behavior. Criteria: which tests survive refactors — the keyed-results restructure already proved the point by not breaking a single test. Reading: `docs/README.md` → Vitest / RTL links.
- **Decision & justification:** Chose (2). The components were refactored mid-task (fetch state model, close interactions) and the tests only changed where user-visible behavior actually changed — that is the payoff. One deliberate harness decision: the mock discriminates Errors structurally rather than by `instanceof`, because jsdom realms make `instanceof` unreliable for `DOMException`.
- **Concepts explained:** why deferred promises are needed to observe loading states at all — a mock that resolves instantly renders the loading state for zero measurable time.
- **TODO:** none.

## 2026-12-20 — E2E scope: the acceptance journeys, network intercepted

- **Did:** Four Playwright journeys mirroring the acceptance criteria: paginating (URL and content in sync), master-detail open/close (button and Escape), searching (filter, URL reflection, page reset, empty state), unknown route → 404 → back into the app. The API is intercepted and answered with fixed fixtures; tests run headless against `pnpm build && pnpm preview`.
- **Options considered:** (1) E2E against the real API. (2) Intercepted fixtures. (3) Page objects vs inline selectors. Criteria: determinism and speed vs realism; what these tests grade — user-visible behavior, not the network boundary. Reading: `docs/README.md` → Playwright link.
- **Decision & justification:** Fixtures (2) — a flaky external dependency in CI-grade tests is a false-negative factory; the network boundary is the unit tests' job. Inline role-based selectors (3): four specs stay readable end-to-end, and an abstraction layer would cost more than it saves at this scale.
- **Concepts explained:** the testing trophy applied — static types and unit tests carry the logic, a small number of E2E journeys carry the confidence that the assembled app actually works in a browser.
- **TODO:** none.

## 2026-12-21 — Full coverage: the last gaps were three different kinds of problem

- **Did:** Raised coverage to 100% on all four metrics. The remaining gaps turned out to be: (a) defensive branches for impossible-in-context inputs — removed instead of tested (`params.id ?? ''` in a route where the param is guaranteed); (b) genuinely untested races — requests superseded mid-flight, now covered with abort-aware deferred mocks for both panels; (c) type-only files (`core/types.ts`, `core/api/rickAndMorty.dto.ts`) showing 0% — they compile to empty modules, so there is literally no runtime code to execute; excluded from coverage accounting with a comment saying exactly that.
- **Options considered:** For (c): (1) leave the 0% rows and explain; (2) exclude with justification; (3) contrive runtime content into type files. Criteria: honesty of the metric — coverage measures what tests execute, and nothing in those files is executable. Reading: vitest coverage docs — exclude semantics.
- **Decision & justification:** (2) — an exclusion that documents itself is honest measurement, not gaming: the alternative would be testing that an interface exists, which means nothing. For (a): a branch defending against a state the type system plus the route already make impossible is not robustness, it's noise — deleting it is the fix. For (b): the abort races were the only real behavioral gaps, and testing them required the harness to model what a browser actually does — reject the promise when the signal fires.
- **Concepts explained:** why 100% coverage is a floor for scrutiny rather than a finish line — the valuable part of this exercise was classifying the gaps, not the number.
- **TODO:** none.

## 2026-12-21 — Verification results

- `pnpm test` — 40/40 green across 4 files (behavior-focused, no real network).
- `pnpm coverage` — 100% statements / branches / functions / lines (thresholds in the starter: 80/50).
- `pnpm lint` — zero errors. `pnpm format` — clean. `tsc --noEmit` — clean.
- `pnpm e2e` — 4/4 Playwright journeys green headless against the production build.
- `pnpm verify:harness` — intact; husky hooks are the template's originals.
- Live URL: https://andreyfits.github.io/react-2026-q4/routing/

## 2026-12-21 — Deployment layout: subfolder build, root-level SPA fallback

- **Did:** Deployed into `routing/` on the `gh-pages` branch — the repo hosts one Pages site for all course tasks, each in a subfolder — built with `--base=/react-2026-q4/routing/` so asset URLs are absolute and correct at that subpath. SPA fallback: the site root's `404.html` is a copy of the routing app's built `index.html`.
- **Options considered:** (1) Relative base (`./`) like the previous task. (2) Absolute base + root 404.html. (3) HashRouter to avoid server config entirely. Criteria: the spec requires the index.html fallback so direct visits to nested URLs work; coexistence with the other tasks' subfolders. Reading: Vite `base` docs; GitHub Pages custom-404 docs.
- **Decision & justification:** Chose (2) after discovering why the naive version fails: GitHub Pages only honors a `404.html` at the site root — one inside `routing/` is never consulted. The absolute base is what makes the root-level copy work from any unmatched path: assets resolve to `/react-2026-q4/routing/assets/…` regardless of the URL depth, so the app boots and the router renders the route the user actually asked for. HashRouter (3) dodges the server question but leaves hash in every URL and doesn't satisfy the fallback requirement in spirit. GitHub Pages still answers with a 404 status — unavoidable on a static host and harmless: the browser renders the app's HTML either way.
- **Concepts explained:** why absolute asset paths are required for fallback-booted SPAs (a relative `assets/…` resolves against the unmatched URL's depth and breaks); the tradeoff accepted — a bogus URL outside the routing subfolder also boots this app, which is the right failure mode for a single-project Pages site.
- **TODO:** none.
