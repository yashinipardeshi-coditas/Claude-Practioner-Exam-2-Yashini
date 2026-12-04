# Plan: Incident Tracker

Sources: `Requirements.md` (FR/NFR/AC IDs referenced below), `decission.md` (Rounds 1–2), `scenario.txt`.

## 1. Goal

Deliver a focused full-stack web app where a team can declare an incident, set its severity, move it through `Open → Investigating → Mitigated → Resolved`, and generate a deterministic, template-based Markdown postmortem draft once it is resolved.

**Fixed decisions:** React + Node/Express + SQLite; seeded user picker (no auth); template postmortem (no AI); only lifecycle/severity + postmortem in scope (no responders, services, timeline UI, action items, real-time).

**Constraints:** 75-minute window; final repo link must be sent within it. Session exports (`sess1`, `sess2`, …) pushed progressively to `conversations/`; add collaborator `aniruddha-coditas` and DM the link. Never send exports in chat.

**Definition of done:** AC-1…AC-12 pass; `npm install && npm start` and `npm test` work on a fresh clone.

## 2. Architecture

```
┌────────────┐  fetch /api/*   ┌──────────────────────────────┐
│ React SPA  │ ─────────────▶ │ Express server               │
│ (Vite)     │ ◀───────────── │  routes → services → db      │
└────────────┘     JSON        │  postmortem.js (pure fn)     │
                               └──────────────┬───────────────┘
                                              │ better-sqlite3
                                       ┌──────▼──────┐
                                       │ SQLite file │
                                       └─────────────┘
```

### Repository layout
```
/
├── Requirements.md  Plan.md  README.md  decission.md  scenario.txt
├── conversations/            # sess1, sess2, ... exports
├── package.json              # root scripts: install/start/test/dev
├── server/
│   ├── package.json
│   ├── src/
│   │   ├── index.js          # starts listener
│   │   ├── app.js            # createApp(db): express app (testable)
│   │   ├── db.js             # open DB, schema, seed, pragma foreign_keys=ON
│   │   ├── constants.js      # SEVERITIES, STATUSES, transition map, limits
│   │   ├── validation.js     # input validation, returns {error} or clean value
│   │   ├── routes/           # users.js, incidents.js
│   │   ├── services/incidents.js   # transactional create/patch/transition
│   │   └── postmortem.js     # pure buildPostmortem(incident, log) → markdown
│   └── test/                 # api.test.js, postmortem.test.js
└── client/
    ├── package.json
    └── src/
        ├── main.jsx  App.jsx
        ├── api.js            # fetch wrapper, attaches actor id
        ├── UserContext.jsx   # picker state + localStorage
        └── components/       # UserPicker, IncidentList, IncidentForm,
                              # IncidentDetail, PostmortemView, ErrorBanner
```

### Data model
- `users(id PK, name UNIQUE)` — seeded: Alice, Bob, Carol, Dan.
- `incidents(id PK, title NOT NULL, description, severity CHECK IN (SEV1..SEV4), status CHECK IN (Open,Investigating,Mitigated,Resolved), created_by FK users, created_at, updated_at, resolved_at NULL)`
- `incident_log(id PK, incident_id FK, event_type CHECK IN (created,status_changed,severity_changed), from_value, to_value, actor_id FK users, created_at)` — append-only; no update/delete code paths.
- Timestamps stored as ISO-8601 UTC strings.

### API (all JSON)
| Method & path | Behaviour | Errors |
|---|---|---|
| `GET /api/users` | list seeded users | — |
| `GET /api/incidents` | list, newest first | — |
| `POST /api/incidents` | `{title, description?, severity, actorId}` → 201, status `Open`, log `created` | 400 |
| `GET /api/incidents/:id` | incident (+ log array, read-only) | 404 |
| `PATCH /api/incidents/:id` | `{title?, description?, severity?, actorId}`; severity change logged | 400, 404, 409 if Resolved |
| `POST /api/incidents/:id/transition` | `{targetStatus, actorId}`; only next step; sets `resolved_at` on Resolved | 400 (invalid), 404, 409 (illegal transition / terminal) |
| `GET /api/incidents/:id/postmortem` | `{markdown}` regenerated each call | 404, 409 if not Resolved |

Error body: `{ "error": "<message>" }`. Unknown `actorId` → 400.

### Key design rules
- **Transactions (NFR-2):** each write (incident row + log row) runs inside one `db.transaction`.
- **Transition map:** `{Open:'Investigating', Investigating:'Mitigated', Mitigated:'Resolved'}`; anything else rejected.
- **Postmortem (FR-18/19):** pure function of incident + log; no `Date.now()`; sections: header (current & peak severity), summary, impact window + duration, event sequence, time in each state, manual placeholders (Root cause, Resolution, Lessons learned, Follow-ups). Peak severity = lowest SEV number seen in log.
- **Security (NFR-9):** parameterized SQL only; length limits (title ≤ 200, description ≤ 5000); React escapes output; the postmortem is shown in a `<pre>`/escaped text, never `dangerouslySetInnerHTML`.
- **Testability:** `createApp(db)` accepts a DB handle so tests use `:memory:`.

## 3. Step-by-step implementation

Time budget fits inside 75 min; commit and push at each checkpoint, and export the session at the checkpoints marked 📌.

### Step 0 — Setup (≈5 min)
1. Add `.gitignore` (`node_modules`, `*.db`, `client/dist`).
2. Create root `package.json` with scripts: `postinstall` (installs `server` and `client`), `start` (build client, run server serving `client/dist`), `dev`, `test` (runs server tests).
3. Commit `Requirements.md`, `Plan.md`, `decission.md`, `scenario.txt`. 📌 Export `sess1` into `conversations/`, push.

### Step 1 — Server foundation (≈10 min)
1. `constants.js`: severities, statuses, transition map, length limits.
2. `db.js`: open file DB (`server/data/incidents.db`, directory auto-created) or `:memory:`; `PRAGMA foreign_keys=ON`; `CREATE TABLE IF NOT EXISTS` for the three tables; seed users if table empty.
3. `app.js` / `index.js`: express, `express.json()`, mount routes, JSON 404 and error handler, serve `client/dist` in production.
4. `GET /api/users`.

### Step 2 — Incident API (≈15 min)
1. `validation.js`: validate title, description, severity, targetStatus, actorId (exists in `users`).
2. `services/incidents.js`: `createIncident`, `updateIncident`, `transitionIncident`, `getIncident`, `listIncidents`; each write in a transaction and appends log rows. Maintain `updated_at`; set `resolved_at` on Resolved.
3. `routes/incidents.js`: wire endpoints, map service errors to 400/404/409.
4. Manual smoke test with curl.

### Step 3 — Postmortem generator (≈8 min)
1. `postmortem.js`: `buildPostmortem(incident, logEntries)` with the six FR-18 sections; duration helper (`1h 23m 05s`); per-state durations from consecutive log timestamps.
2. Route `GET /api/incidents/:id/postmortem` with Resolved gate (409 otherwise).

### Step 4 — Server tests (≈10 min) 📌
Using Node's built-in `node:test` (or Vitest/Jest) plus `supertest`, against in-memory DB:
- **Transitions:** each valid step; skip (Open→Resolved), backward, same-state, from Resolved all rejected, state unchanged.
- **Validation:** missing title, bad severity (`SEV9`), unknown actor, oversize title → 400.
- **404s:** get/patch/transition/postmortem for unknown id.
- **Severity change:** works pre-Resolved, logged; rejected after Resolved.
- **Log:** create → 3 transitions + 1 severity change yields correct ordered entries with actor/timestamp.
- **Postmortem:** gated before Resolved; all sections present; fixed-timestamp fixtures verify durations and event order; two calls identical; peak severity correct.
- **Edge cases:** every item marked 🧪 in §5 (malformed ids, no-op severity change, rollback on log failure, rejected requests write no log entry, idempotent restart/seed, SQL metacharacters, unknown-field PATCH).

Run `npm test`; fix failures. Commit, export `sess2`, push.

### Step 5 — React client (≈20 min)
1. Scaffold Vite + React in `client/`; dev proxy `/api` → server.
2. `api.js`: fetch wrapper that throws on non-2xx with the server's `error` message; adds `actorId` to writes.
3. `UserContext` + `UserPicker`: fetch users, persist selection in `localStorage`; all write controls disabled until selected (FR-2/3, AC-9).
4. `IncidentList`: table (ID, title, severity, status, creator, created), newest first, row click opens detail.
5. `IncidentForm`: title, description, severity select → create; show server errors.
6. `IncidentDetail`: all fields, severity dropdown (disabled when Resolved), "Advance to <next status>" button (hidden when Resolved), inline edit of title/description.
7. `PostmortemView`: button enabled only for Resolved (AC-6); fetches and renders Markdown as escaped preformatted text; optional read-only log table; "Copy" button.
8. Basic CSS: severity colour badges, clear error banner.

### Step 6 — Integration check (≈4 min)
Run `npm start` from a clean state; walk the core flow: pick user → create → advance ×3 → postmortem. Reload to confirm persistence of the picked user. Test a non-Resolved postmortem attempt.

### Step 7 — Docs and submission (≈6 min)
1. `README.md`: prerequisites (Node LTS), `npm install`, `npm start`, `npm test`, project layout, API summary table, known limitations (no auth, no real-time, edits to the postmortem are not saved, out-of-scope features listed in `Requirements.md` §3).
2. Final export `sess3` (and later if needed) into `conversations/`; commit and push.
3. Add collaborator `aniruddha-coditas` on GitHub; DM the repo link (not the exports) **before the 75-minute deadline**.

## 4. Dependencies

**Runtime / tooling:** Node.js LTS (≥ 20), npm, git.

| Package | Where | Purpose |
|---|---|---|
| `express` | server | REST API |
| `better-sqlite3` | server | SQLite driver with synchronous transactions (needs a prebuilt binary; fallback `node:sqlite` if install fails) |
| `supertest` | server (dev) | HTTP-level API tests |
| `node:test` (built-in) | server | test runner, no extra dependency |
| `react`, `react-dom` | client | UI |
| `vite`, `@vitejs/plugin-react` | client (dev) | dev server and build |

Optional: `concurrently` (root, dev only) for running both processes; `cors` is not needed because the Vite proxy / same-origin serving is used.

**No external services, no auth libraries, no AI SDKs.**

## 5. Edge cases

Each edge case lists the expected behaviour; those marked 🧪 get an automated test in Step 4.

### 5.1 Lifecycle and transitions
| Edge case | Expected behaviour |
|---|---|
| Skip a state (Open → Mitigated / Resolved) 🧪 | 409, state unchanged, no log row |
| Move backwards (Mitigated → Investigating) 🧪 | 409, state unchanged |
| Transition to the current state (Open → Open) 🧪 | 409 |
| Transition from Resolved 🧪 | 409 (terminal) |
| Unknown or misspelled target status (`resolved`, `Closed`, empty) 🧪 | 400 |
| `targetStatus` missing or not a string 🧪 | 400 |
| Two users advance the same incident at once (double-click or two tabs) | The second request sees the new state inside its transaction and is rejected as an illegal step (409), so the incident is never advanced twice. The UI disables the button while a request is in flight. |
| Stale UI: user clicks "Advance" on a view that is already out of date | 409 with a clear message; UI refetches the incident. |
| `resolved_at` | Set only on the transition to Resolved; stays NULL otherwise 🧪 |

### 5.2 Severity and field edits
| Edge case | Expected behaviour |
|---|---|
| Invalid severity (`SEV9`, `sev1`, `null`, number) 🧪 | 400 |
| Change severity to the same value | Accepted as no-op: no log entry, `updated_at` unchanged |
| Change severity or edit fields on a Resolved incident 🧪 | 409 |
| `PATCH` with an empty body or only `actorId` | 400 "nothing to update" |
| `PATCH` with unknown fields (`status`, `id`, `created_at`) | Ignored or rejected with 400; status can change only via `/transition` 🧪 |
| Severity raised then lowered | Both changes logged; peak severity in the postmortem is the highest ever seen |

### 5.3 Input validation
| Edge case | Expected behaviour |
|---|---|
| Missing, empty or whitespace-only title 🧪 | 400 (title is trimmed before checking) |
| Title over 200 chars or description over 5000 chars 🧪 | 400 |
| Description omitted, `null` or empty | Stored as empty string or NULL; rendered as "(none)" in the postmortem |
| Non-string title or description (number, object, array) | 400 |
| Malformed JSON body, wrong content type | 400 JSON error, not an HTML stack trace |
| Unicode, emoji, very long words, newlines in title | Stored and rendered unchanged; newlines in a title are collapsed to a space in the postmortem heading so Markdown stays valid |
| HTML or script in title/description (`<script>`) | Stored as text; displayed escaped, never executed |
| SQL metacharacters (`'; DROP TABLE`) 🧪 | Stored literally (parameterized queries) |
| Markdown characters in user text (`#`, `*`, backticks) | Postmortem keeps them as text and does not let them break the section structure (escape or place on its own quoted line) |

### 5.4 Users and actor handling
| Edge case | Expected behaviour |
|---|---|
| Write request without `actorId` or with an unknown id 🧪 | 400 |
| `actorId` sent as string `"1"` vs number | Normalised to an integer; non-numeric is 400 |
| `localStorage` holds a user id that no longer exists (e.g. DB reset) | Picker clears the stale value and disables writes |
| `localStorage` unavailable (private mode) | Picker still works for the session; shows that the choice will not persist |
| User switches identity mid-session | Next write uses the new actor; the log records each actor correctly |
| Users list fails to load | Error banner, writes stay disabled |

### 5.5 IDs, lookups and listing
| Edge case | Expected behaviour |
|---|---|
| Non-numeric, negative, zero or huge `:id` (`abc`, `-1`, `99999999999999999999`) 🧪 | 404 (or 400 for malformed); never a 500 |
| Unknown incident on every `:id` route 🧪 | 404 JSON |
| Empty list (fresh DB) | `[]`; UI shows an empty state with a "Create incident" prompt |
| Incidents created within the same second | Ordered by `created_at DESC, id DESC` so the order is stable |
| Many incidents | Acceptable for the demo; no pagination (documented limitation) |

### 5.6 Status-change log
| Edge case | Expected behaviour |
|---|---|
| Log insert fails mid-write (simulated) 🧪 | Whole transaction rolls back; incident row unchanged |
| Entries created in the same millisecond | Ordered by `id` ASC, not by timestamp alone |
| Attempt to edit or delete a log entry | No route exists (404/405); no code path in the service |
| Rejected requests (400/404/409) | Write no log entry 🧪 |
| Incident deleted | Not supported; there is no delete endpoint. Foreign keys prevent orphan log rows. |

### 5.7 Postmortem
| Edge case | Expected behaviour |
|---|---|
| Requested for Open, Investigating or Mitigated 🧪 | 409; UI button disabled with a tooltip |
| Requested for Resolved incident with no severity changes 🧪 | Current severity equals peak severity; event list has creation and transitions only |
| Many severity changes | All appear in chronological order |
| Incident resolved almost instantly (duration under 1 s, or equal timestamps) | Durations show `0s`, never negative or `NaN` |
| Very long durations (days) | Formatted as `2d 3h 04m 05s` |
| Per-state durations when a state was entered in the same instant as the previous one | `0s` |
| Two requests for unchanged data 🧪 | Byte-identical output (no "generated at" time, no random values) |
| Viewing the draft after editing the title was blocked | N/A, since Resolved incidents are immutable; output stays stable |
| Placeholders | Always present exactly once each: Root cause, Resolution, Lessons learned, Follow-ups |
| Timezone | All times are UTC and labelled `UTC`; the UI may add local time separately |
| User copies the draft | Copy uses the raw Markdown; edits are not saved (documented in the README) |

### 5.8 Infrastructure and runtime
| Edge case | Expected behaviour |
|---|---|
| First start with no DB file or data directory | Directory and file are created automatically |
| Restart with existing DB | Schema creation is idempotent; users are not re-seeded or duplicated 🧪 |
| Port already in use | Clear startup error; port configurable via `PORT` env var |
| Corrupt or locked DB file | Server exits with a readable message, not an unhandled exception |
| Unhandled server error | 500 with a generic JSON message; details logged to the console only |
| Backend down while the UI is open | Fetch failures show an error banner with retry; no blank screen |
| Slow request | Buttons show a busy state and are disabled to prevent duplicates |
| Tests run in parallel | Each test file builds its own in-memory DB; no shared state |
| `better-sqlite3` install fails | Fall back to `node:sqlite` (see Risks) |

### 5.9 UI-specific
| Edge case | Expected behaviour |
|---|---|
| No user selected | Create, advance, severity and edit controls disabled with a hint |
| Resolved incident | Advance button hidden, severity and edit controls disabled |
| Deep link or refresh on an incident URL | Detail loads from the API; unknown id shows "Incident not found" |
| Create form submitted twice quickly | Single incident created (button disabled while pending) |
| Very long title in the list | Truncated with ellipsis; full text in the detail view |
| API error message | Shown verbatim from the `error` field, in a dismissible banner |

## 6. Requirement traceability

| Requirement | Step |
|---|---|
| FR-1…3, AC-9 | 1, 5 |
| FR-4…12, AC-1…3 | 2, 5 |
| FR-14…16, AC-5 | 2, 4 |
| FR-17…21, AC-6, AC-7 | 3, 4, 5 |
| FR-22…24 | 1, 2 |
| NFR-2, NFR-3 | 1, 2 |
| NFR-6, NFR-7, AC-10 | 0, 4 |
| NFR-8, NFR-10, AC-11 | 0, 7 |
| AC-12 | 0, 4, 7 |

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Time overrun | Build server and tests first; keep UI plain; cut optional items (log table, copy button, inline edit) first. |
| `better-sqlite3` native install fails | Switch to built-in `node:sqlite`; only `db.js` changes. |
| Missed session exports | Export at each 📌 checkpoint, not only at the end. |
| Late submission | Reserve the last 6 minutes for docs, push, collaborator add and DM. |

## 8. Assumptions

Things this plan assumes that are not stated in `Requirements.md` or `decission.md`. Correct any that are wrong before implementation.

### Carried over from Requirements.md
- **A1** Seeded users are fixed (Alice, Bob, Carol, Dan); no user management.
- **A3** Postmortem narrative fields (root cause, lessons) are filled in outside the app.
- **A4** One incident has one creator; there is no assignee or responder.

### Added by this plan
**Product behaviour**
- **P1** Users with the same permissions may edit any incident's title, description and severity, not just its creator.
- **P2** Title and description can be edited before Resolved; after Resolved, all edits are rejected (409).
- **P3** A severity change to the current value is a silent no-op (no log entry, `updated_at` unchanged).
- **P4** "Peak severity" is the most severe value ever logged (SEV1 is the most severe).
- **P5** "Time in each state" is computed from consecutive log timestamps; Resolved has no duration.
- **P6** All timestamps are stored and shown in UTC.
- **P7** The incident ID shown to users is the database integer ID.
- **P8** There is no delete or reopen feature, and no pagination or search in the list.
- **P9** `GET /api/incidents/:id` also returns the log read-only; the list endpoint does not.

**API conventions**
- **P10** Illegal transitions and edits on a Resolved incident return 409; malformed or invalid input returns 400 (`Requirements.md` FR-7 allows either).
- **P11** The actor is sent as `actorId` in the JSON body, not in a header.
- **P12** Limits: title 200 characters, description 5000 (`Requirements.md` gives no numbers).

**Technology and tooling**
- **T1** Node 20 or newer is installed on the evaluator's machine.
- **T2** `better-sqlite3` installs from a prebuilt binary; if not, `node:sqlite` is used.
- **T3** Vite is used for the client, Node's built-in `node:test` with `supertest` for tests; no client-side tests are required (AC-10 covers the API and the postmortem generator only).
- **T4** One `npm start` at the root builds the client and serves it from Express on a single port (default 3000, via `PORT`).
- **T5** The SQLite file lives in `server/data/` and is git-ignored.
- **T6** Single server process, so no cross-process locking concerns.

**Process and submission**
- **S1** The time estimates in §3 are rough and total about 70 minutes; they leave little slack, so the optional items (inline edit, log table, copy button) are cut first.
- **S2** Session exports in `conversations/` are made by the user (for example with `/export`); Claude Code cannot create them itself.
- **S3** Numbering gaps in `Requirements.md` (FR-13, NFR-1/5, AC-4/8) are deliberate removals, not missing requirements.
- **S4** `decission.md` keeps its current spelling; `Requirements.md` refers to it by that name.
- **S5** The out-of-scope features in `Requirements.md` §3 stay excluded; the reversal recommended there has not been approved.
