# Module: server app (`server/src/app.js`, `index.js`)
Refs: NFR-8, NFR-9, T4, Plan §5.8.
## Rules
- `createApp(db)` returns an Express app (testable); `index.js` listens on `PORT` (default 3000).
- JSON body limit 100kb; malformed JSON -> 400 JSON; unhandled -> 500 generic JSON, details only in console.
- Serves `client/dist` with SPA fallback (non-`/api`) when it exists.
- Port-in-use / DB open failure: readable message, exit 1.
