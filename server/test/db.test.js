const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { openDb } = require('../src/db');

test('schema constraints enforced', () => {
  const db = openDb(':memory:');
  const ins = (sev, st, by) => db.prepare(`INSERT INTO incidents (title,severity,status,created_by,created_at,updated_at) VALUES ('t',?,?,?,'x','x')`).run(sev, st, by);
  assert.throws(() => ins('SEV9', 'Open', 1));
  assert.throws(() => ins('SEV1', 'Foo', 1));
  assert.throws(() => ins('SEV1', 'Open', 999));
  assert.throws(() => db.prepare(`INSERT INTO incident_log (incident_id,event_type,actor_id,created_at) VALUES (1,'bogus',1,'x')`).run());
});
test('creates data directory', () => {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'it-')), 'nested', 'dir');
  openDb(path.join(dir, 'a.db')).close();
  assert.ok(fs.existsSync(path.join(dir, 'a.db')));
});
test('oversized body -> 413 JSON', async () => {
  const request = require('supertest'); const { createApp } = require('../src/app');
  const r = await request(createApp(openDb(':memory:'))).post('/api/incidents').set('Content-Type', 'application/json').send(JSON.stringify({ title: 'x'.repeat(200000) }));
  assert.equal(r.status, 413); assert.ok(r.body.error);
});
