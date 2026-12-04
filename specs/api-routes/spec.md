# Module: API routes (`server/src/routes/*.js`)
Refs: FR-22…24, Plan §2 API table.
## Endpoints
| Method/path | Success | Errors |
|---|---|---|
| GET /api/users | 200 `[{id,name}]` | |
| GET /api/incidents | 200 list | |
| POST /api/incidents | 201 incident | 400 |
| GET /api/incidents/:id | 200 incident+log | 404 |
| PATCH /api/incidents/:id | 200 | 400, 404 |
| POST /api/incidents/:id/transition | 200 | 400, 404 |
| GET /api/incidents/:id/postmortem | 200 `{markdown}` | 404, 400 if not Resolved |
## Rules
Routes are thin: parse, call service, serialise. Error body always `{error}`. Actor is `actorId` in the JSON body. No delete/log-edit routes exist.
