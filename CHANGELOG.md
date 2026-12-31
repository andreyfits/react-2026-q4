# Decision log — Mini-shop (Task 3)

## 2026-12-23 — State library: Redux Toolkit over Zustand

- **Did:** Chose the global-state library before writing any state code. Installed `@reduxjs/toolkit` + `react-redux`.
- **Options considered:** (1) Redux Toolkit. (2) Zustand. Criteria from `docs/state-management.md` → _Questions to weigh_: structure vs boilerplate; selective subscriptions; immutability mechanics; tooling (DevTools, persistence); testing ergonomics; pairing with the Task 4 query library.
- **Decision & justification:** Chose (1). Three task-specific reasons outweigh the boilerplate cost: (a) **pairing** — the Redux path leads to RTK Query in Task 4, keeping the program's stack coherent; (b) **Immer** inside `createSlice` reducers makes immutable updates the path of least resistance — the "no direct mutation" penalty is structurally hard to trip, whereas Zustand's `set` relies on the author remembering spreads; (c) **slices + `useSelector`** directly demonstrate the selective-subscription requirement the task grades (Feature 3). Accepted cost honestly: more ceremony (`configureStore`, `Provider`, `createSlice`, `createAsyncThunk`) and a larger bundle than Zustand's ~1kb + `set()`. Zustand's built-in `persist` middleware is the one concrete feature RTK lacks — compensated by a hand-rolled localStorage layer (see the store-shape entry).
- **Concepts explained:** the two philosophies — RTK as "conventions + tooling that shape your code" vs Zustand as "minimal primitive you compose yourself".
- **TODO:** none.

## 2026-12-24 — Store shape: products + cart slices, snapshot cart items

- **Did:** Fixed the store layout before implementing: two slices — `products` (`{ items, status, error }`, filled by a `createAsyncThunk` on app mount) and `cart` (`Record<productId, { product, quantity }>`). Cart persists to `localStorage` via a hand-rolled load/save layer (~15 lines: `preloadedState` + `store.subscribe` → `JSON.stringify`), not `redux-persist`.
- **Options considered:** (a) Products in the store vs fetched into component state — Feature 3 is literally titled "Products + cart in the store", so the store wins. (b) Cart as an array vs a `Record` keyed by id — `Record` gives O(1) add/increment/remove and trivial selectors. (c) Cart storing `id + quantity` vs a product **snapshot** — snapshot fixes name/price at add-time, matching real commerce semantics, and keeps selectors join-free. (d) `redux-persist` vs manual persistence — one key, one slice: the library's transforms/whitelist boilerplate doesn't pay for itself at this scale.
- **Decision & justification:** Chose the snapshot `Record` shape. The normalized alternative (`id → qty` + a join selector over `products`) is the textbook answer but adds a whole class of "cart item without product" edge cases for zero benefit in a mini-shop. Manual persistence is ~15 lines versus a dependency whose value appears at multi-slice/multi-key scale.
- **Concepts explained:** normalized vs embedded state; derived selectors (`selectCartCount`, `selectCartTotal`) as the mechanism behind "partial updates don't re-render unrelated UI"; why snapshot semantics differ from live references.
- **TODO:** none.

## 2026-12-25 — Context vs store: theme in Context, cart in Redux

- **Did:** Placed the theme in React Context (`ThemeProvider` + `useTheme` hook, `data-theme` attribute toggled on `<html>` in a `useEffect`) and kept cart/products in the Redux store. This doubles as the written rationale required by Feature 6.
- **Options considered:** (a) Theme in the store too — uniform, but pays selector ceremony for a value that changes on a user toggle only. (b) Cart in Context — rejected: Context has **no selective subscription**, every consumer re-renders on any value change, and the cart changes on every add/quantity click while needing fine-grained selectors so unrelated UI stays still.
- **Decision & justification:** Chose the split the task intends, with the honest reasoning: theme is a **cross-cutting, rarely-changing** concern — a stable `'light' | 'dark'` enum consumed by a toggle and the root attribute; Context's "all consumers re-render" cost is irrelevant at that frequency. The cart is **frequently-changing app state** that must support partial updates and selective re-rendering — exactly what a store with selectors is for. The theme's DOM side-effect (`document.documentElement.dataset.theme`) is orthogonal to where the state lives and belongs in an effect either way.
- **Concepts explained:** Context as dependency injection for rare-changing values vs a store for frequent state with subscription granularity; why "no selective subscription" is the load-bearing difference, not the API ergonomics.
- **TODO:** none.

## 2026-12-26 — E2E scope & structure: two domain specs, intercepted API

- **Did:** Planned the Playwright coverage as two spec files by domain — `e2e/cart.spec.ts` (add to cart, change quantity, remove, flyout totals, persistence across navigation and reload) and `e2e/theme.spec.ts` (theme toggle affects the whole app) — with the FakeStore API intercepted and answered by fixed fixtures.
- **Options considered:** (a) One `shop.spec.ts` vs two domain files — two files mirror the feature boundaries and stay readable as journeys grow. (b) Real API vs interception — interception, same reasoning as Task 2: E2E must be deterministic; the network boundary is the unit tests' job. (c) Page objects vs inline role-based selectors — inline, the app is small and an abstraction layer would cost more than it saves.
- **Decision & justification:** Chose two domain specs + interception + inline selectors. Note the structural consequence surfaced while planning: "cart persists across navigation" (Feature 4) implies the app needs at least two routes — `react-router` is required even though the task never names it; the flyout must stay mounted across route changes, which the shared-layout `<Outlet>` pattern from Task 2 provides.
- **Concepts explained:** the testing trophy applied to state-heavy UI — unit tests carry slice/selector logic, a few E2E journeys carry the assembled-app confidence.
- **TODO:** none.

## 2026-12-29 — Verification results

- `pnpm test` — 41/41 green across 9 files (slices, thunk, selectors, storage, theme context, components, app journeys).
- `pnpm coverage` — 100% statements / branches / functions / lines (thresholds in the starter: 80/50).
- `pnpm lint` — zero errors. `pnpm format` — clean. `tsc --noEmit` — clean.
- `pnpm e2e` — 3/3 Playwright journeys green headless against the production build.
- `pnpm verify:harness` — intact; husky hooks are the template's originals.
- One real bug found by E2E, not by unit tests: the fixed cart flyout overlapped the header and made the theme toggle unclickable — fixed with header z-index above the flyout. Exactly the class of issue the testing trophy exists for.
- Live URL: https://andreyfits.github.io/react-2026-q4/state-management/

## 2026-12-29 — Review fixes: closable cart drawer, persistent theme

- **Did:** Addressed two review findings. (1) The cart flyout was an always-visible sidebar on desktop that could not be dismissed and partially covered product cards — reworked into a closable drawer on all viewports: a floating summary button (count + total) opens it, backdrop/× closes it, and the panel unmounts when closed. (2) The theme choice did not survive reload — `ThemeProvider` now restores from and writes to `localStorage` (`theme` key).
- **Options considered:** (a) Cart: keep the desktop sidebar vs a universal drawer — the review required the panel to be removable; the drawer keeps count/total visible without covering products. (b) Theme: persist inside Context vs move theme to the store — persistence is a storage concern orthogonal to state location; a lazy `useState` initializer plus the existing effect keep it in Context.
- **Decision & justification:** Chose the universal drawer and localStorage-backed Context. Tests updated accordingly: unit specs open the drawer before asserting its content; E2E covers open/close, reload persistence for both cart and theme.
- **Concepts explained:** conditional rendering vs CSS hiding for overlays (a closed drawer leaves no focusable content in the DOM); lazy state initialization for reading external storage exactly once.
- **Verification after fixes:** `pnpm test` — 45/45 green across 9 files; `pnpm e2e` — 4/4 Playwright journeys green; lint/format/tsc clean; coverage back to 100% on all metrics.
- **TODO:** none.
