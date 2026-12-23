# Decision log — Mini-shop (Task 3)

## 2026-12-23 — State library: Redux Toolkit over Zustand

- **Did:** Chose the global-state library before writing any state code. Installed `@reduxjs/toolkit` + `react-redux`.
- **Options considered:** (1) Redux Toolkit. (2) Zustand. Criteria from `docs/state-management.md` → _Questions to weigh_: structure vs boilerplate; selective subscriptions; immutability mechanics; tooling (DevTools, persistence); testing ergonomics; pairing with the Task 4 query library.
- **Decision & justification:** Chose (1). Three task-specific reasons outweigh the boilerplate cost: (a) **pairing** — the Redux path leads to RTK Query in Task 4, keeping the program's stack coherent; (b) **Immer** inside `createSlice` reducers makes immutable updates the path of least resistance — the "no direct mutation" penalty is structurally hard to trip, whereas Zustand's `set` relies on the author remembering spreads; (c) **slices + `useSelector`** directly demonstrate the selective-subscription requirement the task grades (Feature 3). Accepted cost honestly: more ceremony (`configureStore`, `Provider`, `createSlice`, `createAsyncThunk`) and a larger bundle than Zustand's ~1kb + `set()`. Zustand's built-in `persist` middleware is the one concrete feature RTK lacks — compensated by a hand-rolled localStorage layer (see the store-shape entry).
- **Concepts explained:** the two philosophies — RTK as "conventions + tooling that shape your code" vs Zustand as "minimal primitive you compose yourself".
- **TODO:** none.
