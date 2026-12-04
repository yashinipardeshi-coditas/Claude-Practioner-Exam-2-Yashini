# Evaluation

Run on 2026-12-04, Node v20.20.2. Automated: `npm test` → **32 tests, 32 pass, 0 fail** (`node:test` + `supertest`, in-memory SQLite). Manual server check: `npm start` path run by hand. Client checks need a browser; none is available in this environment, so they were **not executed**.

Result key: PASS (executed, passed) · NOT RUN (not executed; no result claimed).

## db (`specs/db/test.md`)
| ID | Case | Result | Evidence |
|---|---|---|---|
| T1 | Fresh DB has 4 users | PASS | `users are seeded once` |
| T2 | Reopen does not duplicate users | PASS | `restart does not reseed` |
| T3 | Bad severity/status rejected (CHECK) | PASS | `schema constraints enforced` |
| T4 | Unknown `created_by` rejected (FK) | PASS | `schema constraints enforced` |
| T5 | Data dir created | PASS | `creates data directory` |
| T6 | Bad log `event_type` rejected | PASS | `schema constraints enforced` |

## validation
| ID | Case | Result | Evidence |
|---|---|---|---|
| T1 | title rules | PASS | `title` |
| T2 | description rules | PASS | `description` |
| T3 | severity rules | PASS | `severity` |
| T4 | status rules | PASS | `status` |
| T5 | actor rules (`"1"` and `1`) | PASS | `actor` |
| T6 | parseId rules | PASS | `parseId` |

## incident-service
| ID | Case | Result | Evidence |
|---|---|---|---|
| T1 | create → Open + `created` log; invalid → 400 | PASS | `create -> Open with log`, `create validation` |
| T2 | transitions, `resolved_at` | PASS | `valid transitions set resolved_at` |
| T3 | illegal transitions rejected, no change/log | PASS | `illegal transitions rejected, state unchanged, no log` |
| T4 | severity change / no-op / invalid / after Resolved | PASS | `severity change logged, no-op ignored, blocked after Resolved` |
| T5 | PATCH ignores `status`; empty → 400 | PASS | `PATCH cannot change status`, empty PATCH assertion in T4 test |
| T6 | log order and actors | PASS | `log order and actors` |
| T7 | rollback on log failure | PASS | `transaction rolls back when log insert fails` |
| T8 | newest first | PASS | `list is newest first` |
| T9 | SQL metacharacters literal | PASS | `SQL metacharacters stored literally` |

## api-routes
| ID | Case | Result | Evidence |
|---|---|---|---|
| T1 | endpoint success shapes | PASS | `endpoint shapes` (+ flow tests) |
| T2 | 404 on every `:id` route | PASS | `404s and malformed ids` |
| T3 | postmortem gate | PASS | `postmortem gated, deterministic, complete` |
| T4 | unknown `/api/*` → JSON 404 | PASS | `unknown /api path -> JSON 404` |
| T5 | DELETE/PUT not supported | PASS | `DELETE/PUT not supported` |

## postmortem
| ID | Case | Result | Evidence |
|---|---|---|---|
| T1 | `fmtDuration` boundaries | PASS | `fmtDuration` |
| T2 | sections, durations, order | PASS | `contains all sections, durations, order, peak` |
| T3 | peak severity | PASS | same test (raise-then-lower) and `deterministic and no-severity-change case` |
| T4 | deterministic | PASS | `deterministic…`, `postmortem gated…` |
| T5 | instant resolve → `0s` | PASS | `instant resolve gives 0s` |
| T6 | `# heading` in description inert | PASS | assertion in `contains all sections…` |

## server-app
| ID | Case | Result | Evidence |
|---|---|---|---|
| T1 | malformed JSON → 400 | PASS | `malformed JSON -> 400 JSON` |
| T2 | oversized body → 413 | PASS | `oversized body -> 413 JSON` |
| T3 | injected failure → generic 500 | PASS | `500 is generic, no stack leak` |
| T4 | start serves UI+API on one port; busy port gives clear error | PASS | Manual: server on :3918 returned UI HTTP 200 with `id="root"` and API 200; second start printed `Cannot listen on port 3918: listen EADDRINUSE…`, exit 1. "Fresh clone" not exercised (used existing checkout). |

## client-core (manual checklist)
| ID | Case | Result |
|---|---|---|
| T1 | write controls disabled until user picked; survives reload | NOT RUN |
| T2 | stale `localStorage` id cleared | NOT RUN |
| T3 | backend down → banner, Retry recovers | NOT RUN |
| T4 | server error text shown verbatim | NOT RUN |

## client-ui (manual checklist)
| ID | Case | Result |
|---|---|---|
| T1 | create appears at top; empty title error | NOT RUN |
| T2 | advance ×3; controls disabled at Resolved | NOT RUN |
| T3 | postmortem disabled before Resolved | NOT RUN |
| T4 | `<script>` title rendered as text | NOT RUN |
| T5 | double-click Advance advances once | NOT RUN |

Client verification so far is limited to: `npm run build` succeeds, and the built page is served with the root element. The server behaviour the client depends on (gating, 400 messages, 404) is covered by the passing API tests.

## Summary
- Server: 32/32 automated + 1 manual check passed.
- Client: 9 manual cases NOT RUN (no browser). They remain open until someone runs them in a browser.
- No failures were found, so no code was changed during this evaluation.
