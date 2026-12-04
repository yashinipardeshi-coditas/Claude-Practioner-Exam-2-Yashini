# Tests: server app
- T1 malformed JSON -> 400 `{error}`.
- T2 oversized body -> 413 JSON.
- T3 injected failure -> 500 with generic message (no stack).
- T4 manual: `npm start` on fresh clone serves UI and API on one port; busy port gives clear error.
