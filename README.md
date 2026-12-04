# Incident Tracker

Declare an incident, set its severity, move it through `Open → Investigating → Mitigated → Resolved`, then generate a template-based Markdown postmortem draft. React + Node/Express + SQLite. No auth, no AI.

## Prerequisites
Node.js 20+ and npm. A C/C++ toolchain is needed only if `better-sqlite3` has no prebuilt binary for your platform (it then compiles from source; this can take a few minutes).

## Run
```
npm install     # installs root, server and client dependencies
npm start       # builds the client and serves UI + API on http://localhost:3000 (PORT to override)
npm test        # server API, DB and postmortem tests (in-memory SQLite)
npm run dev     # server with watch + Vite dev server (proxies /api)
```
The SQLite file is created automatically at `server/data/incidents.db` (git-ignored).

## Layout
- `server/src`: `app.js`, `db.js`, `constants.js`, `validation.js`, `services/incidents.js`, `routes/`, `postmortem.js` (pure function)
- `client/src`: React app (`UserContext`, `api.js`, `components/`)
- `specs/<module>/spec.md|test.md`: per-module specifications and test plans
- `Requirements.md`, `Plan.md`, `decission.md`, `scenario.txt`, `conversations/`

## API
| Method & path | Notes |
|---|---|
| `GET /api/users` | seeded users (Alice, Bob, Carol, Dan) |
| `GET /api/incidents` | newest first |
| `POST /api/incidents` | `{title, description?, severity, actorId}` → 201 |
| `GET /api/incidents/:id` | incident + read-only status-change log |
| `PATCH /api/incidents/:id` | `{title?, description?, severity?, actorId}` |
| `POST /api/incidents/:id/transition` | `{targetStatus, actorId}`; next step only |
| `GET /api/incidents/:id/postmortem` | `{markdown}`; Resolved only |

Errors are `{ "error": "message" }`: 400 invalid input or illegal state change (including edits to a Resolved incident), 404 unknown incident.

## Known limitations
- No authentication: pick a user from a list; local/demo use only.
- Postmortem is regenerated on every request; edits to the draft are not saved. Fill in root cause, resolution, lessons learned and follow-ups outside the app.
- No responders, affected services, timeline UI or action items (see `Requirements.md` §3).
- No delete, reopen, search or pagination.
- All timestamps are UTC.
