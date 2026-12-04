# Module: client core (`client/src/api.js`, `UserContext.jsx`, `App.jsx`, `main.jsx`)
Refs: FR-2, FR-3, AC-9, Plan §5.4, §5.8.
## Rules
- `api.js`: fetch wrapper; non-2xx throws Error with server `error` text and `status`; network failure -> "Cannot reach the server". Write helpers add `actorId`.
- `UserContext`: loads users; persists selection in `localStorage`; clears stale id; works if storage is unavailable.
- `App`: list view / detail view; error banner with Retry and Dismiss.
