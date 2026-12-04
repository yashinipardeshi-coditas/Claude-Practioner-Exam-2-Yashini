const { openDb } = require('./db');
const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3000;
let db;
try { db = openDb(); } catch (e) { console.error(`Cannot open database: ${e.message}`); process.exit(1); }
createApp(db).listen(port, () => console.log(`Incident Tracker on http://localhost:${port}`))
  .on('error', (e) => { console.error(`Cannot listen on port ${port}: ${e.message}`); process.exit(1); });
