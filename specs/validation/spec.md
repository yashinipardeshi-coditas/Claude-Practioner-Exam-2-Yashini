# Module: validation (`server/src/validation.js`)
Refs: FR-4, FR-5, FR-23, FR-24, NFR-9, Plan §5.3–5.5.
## Interface
`HttpError(status,msg)`, `parseId`, `actor(db,raw)`, `title`, `description`, `severity`, `status`.
## Rules
- `parseId`: positive integer string up to 15 digits, else null (-> 404 upstream).
- `actor`: number or digit string; must exist in `users`; else 400.
- `title`: string, trimmed, non-empty, <= 200.
- `description`: undefined/null -> `''`; must be string, <= 5000 (not trimmed).
- `severity` in SEV1–SEV4 exactly (case-sensitive); `targetStatus` in the four statuses exactly.
- All failures throw `HttpError(400)` with a human-readable message.
