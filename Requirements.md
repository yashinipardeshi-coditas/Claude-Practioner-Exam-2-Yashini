# Requirements: Incident Management Tool

Sources: `scenario.txt` (problem statement), `decission.md` (decisions Rounds 1–2), and clarifications answered during requirements drafting (Round 3, below).

## 1. Project

**Name:** Incident Tracker (working title)

**Problem statement:** When a production system goes down, engineering teams need to coordinate people, understand what's broken, communicate updates, track actions, and document what happened.

**Goal:** Deliver a focused full-stack web app that lets a team declare an incident, classify its severity, move it through a defined lifecycle, and generate a postmortem draft after it is resolved. The scope is deliberately narrow because of the 75-minute evaluation limit.

## 2. Overview

| Item | Decision |
|---|---|
| Product type | Full-stack web application |
| Frontend | React |
| Backend | Node.js + Express (REST API) |
| Database | SQLite |
| Users | Seeded user picker, no authentication |
| Postmortem | Template-based, no AI |
| Deliverables | Code, `Requirements.md`, `README.md`, automated tests |

**Users:** Engineers and incident participants who pick an identity from a seeded list. All users have the same permissions.

**Core flow:** Create incident (Open) → Investigating → Mitigated → Resolved → View/generate postmortem draft.

## 3. Scope

### In scope
1. **Incident lifecycle and severity**: create, view, list, update, and transition incidents; assign a severity.
2. **Postmortem generator**: template-based draft for a Resolved incident, built from incident fields and its automatic status-change log.
3. **User picker**: seeded users to identify who declared or changed an incident (no auth).
4. **Internal status-change log**: each state/severity change is recorded with timestamp and actor. It is used only as postmortem input and is not a user-facing timeline feature.

### Critical features not covered by this scope
The problem statement names five needs: coordinate people, understand what's broken, communicate updates, track actions, document what happened. The agreed scope covers only the last (plus severity and lifecycle). These are critical to a usable incident tool but were excluded by decision (`decission.md`, Round 2):

| Critical feature | Problem-statement need | Why it matters |
|---|---|---|
| Responders and roles (e.g. incident commander) | Coordinate people | Without it nobody is shown as owning the incident. |
| Affected services and impact | Understand what's broken | The incident record cannot say what is down. |
| Status updates / timeline | Communicate updates | Stakeholders get no updates; the postmortem log holds only state changes. |
| Action item tracking | Track actions | Follow-ups and mitigations cannot be assigned or tracked. |

**Recommendation:** add all four in minimal form if time allows. This needs your approval, since it reverses the Round 2 decision.

## 4. Functional Requirements

### 4.1 Users
- **FR-1** The system seeds a fixed set of users (at least 4) on first start.
- **FR-2** The UI provides a user picker. The selected user persists across page reloads (e.g. localStorage) and is sent with write requests.
- **FR-3** Write actions are blocked in the UI until a user is selected.

### 4.2 Incident lifecycle and severity
- **FR-4** A user can create an incident with: title (required), description (optional), severity (required).
- **FR-5** Severity values: `SEV1` (critical), `SEV2` (major), `SEV3` (minor), `SEV4` (low).
- **FR-6** Lifecycle states: `Open` → `Investigating` → `Mitigated` → `Resolved`. New incidents start `Open`.
- **FR-7** Allowed transitions are forward-only, one step at a time. Skipping states or moving backwards is rejected (HTTP 400/409 with message). The sole exception is **FR-8**.
- **FR-8** `Resolved` is terminal; a resolved incident cannot change state.
- **FR-9** A user can change an incident's severity at any state before `Resolved`.
- **FR-10** The incident list shows ID, title, severity, status, creator, created time. It sorts newest first.
- **FR-11** The incident detail view shows all fields, current status, severity, and an action to advance status.
- **FR-12** The system records `created_at`, `updated_at`, and `resolved_at` (set on Resolved).

### 4.3 Status-change log (internal)
- **FR-14** Every creation, status transition, and severity change appends a log entry: incident ID, event type, from/to values, acting user, timestamp.
- **FR-15** Log entries are immutable and not editable through the UI or API.
- **FR-16** The log is readable via API for the postmortem. The UI may show it read-only inside the postmortem view only.

### 4.4 Postmortem generator
- **FR-17** A postmortem can be generated only for `Resolved` incidents. Otherwise the API returns an error.
- **FR-18** The draft is Markdown produced from a fixed template with these sections:
  1. Title, incident ID, severity (current and peak)
  2. Summary (title and description)
  3. Impact window: start (`created_at`), end (`resolved_at`), total duration
  4. Event sequence: chronological list from the status-change log
  5. Time in each state (e.g. time to mitigate, time to resolve)
  6. Placeholders to fill in manually: Root cause, Resolution, Lessons learned, Follow-ups
- **FR-19** Generation is deterministic: same data gives the same output. No external API calls.
- **FR-20** The user can view the draft in the UI.
- **FR-21** Edits to the draft are not stored. The draft is regenerated from current data on each request.

### 4.5 API (REST/JSON)
- **FR-22** Endpoints (indicative):
  - `GET /api/users`
  - `GET /api/incidents`
  - `POST /api/incidents`
  - `GET /api/incidents/:id`
  - `PATCH /api/incidents/:id` (title, description, severity)
  - `POST /api/incidents/:id/transition` (target status)
  - `GET /api/incidents/:id/postmortem`
- **FR-23** Write requests carry the acting user ID. An unknown user returns 400.
- **FR-24** Invalid input returns 400 with a JSON error body; unknown incident returns 404.

## 5. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-2 | Reliability | State transitions and log writes occur in a single DB transaction, so an incident and its log never diverge. |
| NFR-3 | Data integrity | Foreign keys enforced; status and severity constrained to allowed values at DB and API level. |
| NFR-4 | Usability | Core flow (create → resolve → postmortem) is completable in a few clicks; clear error messages. |
| NFR-6 | Maintainability | Separate `client/` and `server/`; routes, DB access and postmortem logic in separate modules; postmortem builder is a pure function. |
| NFR-7 | Testability | Automated tests for the API and the postmortem generator (see §6). Tests use an isolated in-memory or temp SQLite DB. |
| NFR-8 | Portability | Runs with Node LTS and `npm install && npm start`; no external services; SQLite file created automatically. |
| NFR-9 | Security | Parameterized SQL queries only; input validated and length-limited; output rendered escaped (no raw HTML injection). No authentication by design, so the tool is for local/demo use only. |
| NFR-10 | Documentation | `README.md` covers setup, run, test, API summary, and known limitations. |

## 6. Acceptance Criteria

**AC-1 (Create):** *Given* a selected user, *when* they submit a title and severity, *then* an incident is created as `Open` and appears at the top of the list. *Given* no title, *then* the request is rejected with a clear error.

**AC-2 (Lifecycle):** *Given* an `Open` incident, *when* the user advances it three times, *then* it passes through Investigating, Mitigated, Resolved, and `resolved_at` is set. *When* a transition skips a state (e.g. Open → Resolved), *then* it is rejected and the state is unchanged.

**AC-3 (Severity):** *Given* an unresolved incident, *when* severity is changed to a valid value, *then* it updates and is logged. An invalid value (e.g. `SEV9`) is rejected.

**AC-5 (Log):** *Given* an incident taken from creation to Resolved with one severity change, *then* the log holds the correct entries in chronological order, each with actor and timestamp.

**AC-6 (Postmortem gate):** *Given* an incident that is not Resolved, *when* a postmortem is requested, *then* the API returns an error and the UI hides or disables the action.

**AC-7 (Postmortem content):** *Given* a Resolved incident, *when* a postmortem is generated, *then* the Markdown contains all sections in FR-18, with correct duration and event order, and manual-fill placeholders. Two requests for unchanged data return identical output.

**AC-9 (User picker):** *Given* a first visit, *then* write actions are disabled until a user is chosen; after choosing and reloading, the choice persists.

**AC-10 (Tests):** `npm test` runs and passes, covering at minimum: transition rules (valid and invalid), validation errors, 404s, severity change, log creation, and postmortem generation (content, durations, gating).

**AC-11 (Run):** A fresh clone runs by following the README alone (install, start, test) with no manual DB setup.

**AC-12 (Deliverables):** Repository contains `Requirements.md`, `README.md`, source code, tests, and the progressive session exports in `conversations/`.

## 7. Constraints

- **Time:** 75-minute evaluation window. The final repository link must be sent within it; late submission is a FAIL.
- **Stack:** React, Node/Express, SQLite are fixed.
- **Scope:** Limited to decisions in `decission.md`.
- **No AI at runtime:** the postmortem is template-based.
- **No authentication:** users are seeded and picked; unsuitable for production exposure.
- **Submission:**
  - Session exports pushed progressively to the repo (`sess1`, `sess2`, …); a submission without conversations is an automatic fail.
  - Add collaborator `aniruddha-coditas` to the repository and DM them the repo link.
  - Do **not** send session exports in chat.
- **Environment:** Local single-user/demo deployment.

## 8. Assumptions

- A1: Seeded users are fixed (e.g. Alice, Bob, Carol, Dan); there is no user management.
- A3: Postmortem narrative fields (root cause, lessons) are filled in outside the app.
- A4: One incident has one creator; there is no assignee or responder concept.

## 9. Decisions Log

| # | Decision | Source |
|---|---|---|
| 1 | Full-stack web app | decission.md R1 |
| 2 | React + Node/Express + SQLite | decission.md R1 |
| 3 | Features: lifecycle and severity; postmortem generator | decission.md R1 |
| 4 | Only selected features; all others out of scope | decission.md R2 |
| 5 | Template-based postmortem | decission.md R2 |
| 6 | Seeded user picker, no auth | decission.md R1 |
| 7 | Deliverables: Requirements.md, README, tests | decission.md R1 |
| 8 | Postmortem uses an auto status-change log (no timeline UI) | Round 3 |
| 9 | Severity scale SEV1–SEV4 | Round 3 |
| 10 | States: Open → Investigating → Mitigated → Resolved | Round 3 |
| 11 | File named `Requirements.md` | Round 3 |

## 10. Future Work
The four critical features listed in §3.
