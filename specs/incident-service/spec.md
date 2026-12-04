# Module: incident service (`server/src/services/incidents.js`)
Refs: FR-4…16, NFR-2, AC-1…5, Plan §3 Step 2, §5.1–5.2, §5.6.
## Interface
`listIncidents`, `getIncident` (adds `log`), `createIncident`, `updateIncident`, `transitionIncident`.
## Rules
- Create: status `Open`; one log row `created` (to=`Open`); returns incident + log.
- Transition: only `Open→Investigating→Mitigated→Resolved`; sets `resolved_at` only on Resolved; logs `status_changed`.
- Resolved incident: transition and PATCH return 400.
- Illegal step (skip, back, same state): 400, no change, no log.
- Update: title/description/severity only; unknown fields ignored (status cannot change here); empty update -> 400 "nothing to update".
- Severity change logs `severity_changed` (from,to). Same value is a no-op (no log, `updated_at` unchanged).
- Every write = incident row + log row in one `db.transaction`; state is read inside the transaction.
- List order `created_at DESC, id DESC`. Log order `id ASC`.
- Rejected requests write no log row.
