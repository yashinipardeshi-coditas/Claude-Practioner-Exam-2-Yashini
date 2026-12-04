# Tests: API routes (supertest, in-memory DB)
- T1 each endpoint's success status and shape.
- T2 404 for unknown/malformed id on every `:id` route.
- T3 postmortem 400 before Resolved, 200 after.
- T4 unknown `/api/*` path -> JSON 404.
- T5 DELETE/PUT on incidents -> not 2xx.
