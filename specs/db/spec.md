# Module: db (`server/src/db.js`, `constants.js`)
Refs: NFR-2, NFR-3, NFR-8, FR-1, FR-12, FR-14, Plan §2 data model.
## Responsibility
Open SQLite (file or `:memory:`), enforce schema, seed users.
## Interface
- `openDb(file?) -> Database` (default `server/data/incidents.db`; dir auto-created).
- `constants`: `SEVERITIES`, `STATUSES`, `NEXT_STATUS`, `LIMITS {title:200, description:5000}`.
## Rules
- `PRAGMA foreign_keys=ON`; `CREATE TABLE IF NOT EXISTS` (idempotent).
- Tables: `users`, `incidents`, `incident_log` with CHECK constraints on severity, status, event_type.
- Seed Alice, Bob, Carol, Dan only when `users` is empty.
- Timestamps are ISO-8601 UTC strings.
- Log table is append-only: no update/delete code path anywhere.
## Errors
Unopenable/locked DB: throws; `index.js` prints a readable message and exits 1.
