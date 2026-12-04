const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const SEED_USERS = ['Alice', 'Bob', 'Carol', 'Dan'];

function openDb(file = path.join(__dirname, '..', 'data', 'incidents.db')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      severity TEXT NOT NULL CHECK (severity IN ('SEV1','SEV2','SEV3','SEV4')),
      status TEXT NOT NULL CHECK (status IN ('Open','Investigating','Mitigated','Resolved')),
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      resolved_at TEXT
    );
    CREATE TABLE IF NOT EXISTS incident_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      incident_id INTEGER NOT NULL REFERENCES incidents(id),
      event_type TEXT NOT NULL CHECK (event_type IN ('created','status_changed','severity_changed')),
      from_value TEXT,
      to_value TEXT,
      actor_id INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL
    );
  `);
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
    const ins = db.prepare('INSERT INTO users (name) VALUES (?)');
    db.transaction(() => SEED_USERS.forEach((n) => ins.run(n)))();
  }
  return db;
}
module.exports = { openDb };
