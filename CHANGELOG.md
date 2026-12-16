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
