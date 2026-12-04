const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const setup = () => { const db = openDb(':memory:'); return { db, app: createApp(db) }; };
const mk = (app, o = {}) => request(app).post('/api/incidents').send({ title: 'DB down', severity: 'SEV2', actorId: 1, ...o });
const step = (app, id, s, actorId = 1) => request(app).post(`/api/incidents/${id}/transition`).send({ targetStatus: s, actorId });
const resolve = async (app, id) => { for (const s of ['Investigating', 'Mitigated', 'Resolved']) await step(app, id, s); };

test('users are seeded once', () => {
  const { db } = setup();
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 4);
});
test('create -> Open with log', async () => {
  const { app } = setup();
  const r = await mk(app);
  assert.equal(r.status, 201); assert.equal(r.body.status, 'Open'); assert.equal(r.body.log[0].event_type, 'created');
});
test('create validation', async () => {
  const { app } = setup();
  for (const o of [{ title: '' }, { title: '   ' }, { title: 5 }, { severity: 'SEV9' }, { actorId: 999 }, { actorId: undefined }, { title: 'x'.repeat(201) }])
    assert.equal((await mk(app, o)).status, 400, JSON.stringify(o));
});
test('valid transitions set resolved_at', async () => {
  const { app } = setup();
  const { body } = await mk(app);
  for (const s of ['Investigating', 'Mitigated']) { const r = await step(app, body.id, s); assert.equal(r.status, 200); assert.equal(r.body.resolved_at, null); }
  const r = await step(app, body.id, 'Resolved');
  assert.ok(r.body.resolved_at);
});
test('illegal transitions rejected, state unchanged, no log', async () => {
  const { app, db } = setup();
  const { body } = await mk(app);
  for (const s of ['Mitigated', 'Resolved', 'Open']) assert.equal((await step(app, body.id, s)).status, 400);
  for (const s of ['resolved', 'Closed', '', undefined, 5]) assert.equal((await step(app, body.id, s)).status, 400);
  assert.equal(db.prepare('SELECT status FROM incidents').get().status, 'Open');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM incident_log').get().n, 1);
  await resolve(app, body.id);
  assert.equal((await step(app, body.id, 'Resolved')).status, 400);
  assert.equal((await step(app, body.id, 'Mitigated')).status, 400);
});
test('404s and malformed ids', async () => {
  const { app } = setup();
  for (const id of ['999', 'abc', '-1', '0', '99999999999999999999']) {
    assert.equal((await request(app).get(`/api/incidents/${id}`)).status, 404);
    assert.equal((await request(app).get(`/api/incidents/${id}/postmortem`)).status, 404);
    assert.equal((await request(app).patch(`/api/incidents/${id}`).send({ title: 'x', actorId: 1 })).status, 404);
    assert.equal((await step(app, id, 'Investigating')).status, 404);
  }
});
test('severity change logged, no-op ignored, blocked after Resolved', async () => {
  const { app } = setup();
  const { body } = await mk(app);
  const url = `/api/incidents/${body.id}`;
  let r = await request(app).patch(url).send({ severity: 'SEV1', actorId: 2 });
  assert.equal(r.body.severity, 'SEV1');
  assert.equal(r.body.log.at(-1).event_type, 'severity_changed');
  const n = r.body.log.length;
  r = await request(app).patch(url).send({ severity: 'SEV1', actorId: 2 });
  assert.equal(r.body.log.length, n);
  assert.equal((await request(app).patch(url).send({ severity: 'SEV9', actorId: 1 })).status, 400);
  assert.equal((await request(app).patch(url).send({ actorId: 1 })).status, 400);
  await resolve(app, body.id);
  assert.equal((await request(app).patch(url).send({ severity: 'SEV3', actorId: 1 })).status, 400);
});
test('PATCH cannot change status', async () => {
  const { app } = setup();
  const { body } = await mk(app);
  const r = await request(app).patch(`/api/incidents/${body.id}`).send({ status: 'Resolved', title: 'new', actorId: 1 });
  assert.equal(r.body.status, 'Open');
});
test('log order and actors', async () => {
  const { app } = setup();
  const { body } = await mk(app, { actorId: 1 });
  await step(app, body.id, 'Investigating', 2);
  await request(app).patch(`/api/incidents/${body.id}`).send({ severity: 'SEV1', actorId: 3 });
  await step(app, body.id, 'Mitigated', 4);
  await step(app, body.id, 'Resolved', 1);
  const { log } = (await request(app).get(`/api/incidents/${body.id}`)).body;
  assert.deepEqual(log.map((l) => l.event_type), ['created', 'status_changed', 'severity_changed', 'status_changed', 'status_changed']);
  assert.deepEqual(log.map((l) => l.actor_id), [1, 2, 3, 4, 1]);
});
test('SQL metacharacters stored literally', async () => {
  const { app } = setup();
  const t = "'; DROP TABLE incidents; --";
  const r = await mk(app, { title: t });
  assert.equal(r.body.title, t);
  assert.equal((await request(app).get('/api/incidents')).body.length, 1);
});
test('malformed JSON -> 400 JSON', async () => {
  const { app } = setup();
  const r = await request(app).post('/api/incidents').set('Content-Type', 'application/json').send('{bad');
  assert.equal(r.status, 400); assert.ok(r.body.error);
});
test('list is newest first', async () => {
  const { app } = setup();
  await mk(app, { title: 'a' }); await mk(app, { title: 'b' });
  assert.deepEqual((await request(app).get('/api/incidents')).body.map((i) => i.title), ['b', 'a']);
});
test('transaction rolls back when log insert fails', async () => {
  const { app, db } = setup();
  const { body } = await mk(app);
  db.exec(`CREATE TRIGGER fail_log BEFORE INSERT ON incident_log BEGIN SELECT RAISE(ABORT, 'boom'); END;`);
  assert.equal((await step(app, body.id, 'Investigating')).status, 500);
  assert.equal(db.prepare('SELECT status FROM incidents').get().status, 'Open');
});
test('restart does not reseed', () => {
  const os = require('node:os'); const path = require('node:path'); const fs = require('node:fs');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'it-')), 'x.db');
  openDb(f).close();
  const db = openDb(f);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 4);
});
test('postmortem gated, deterministic, complete', async () => {
  const { app } = setup();
  const { body } = await mk(app, { description: 'line1\n# not a heading' });
  assert.equal((await request(app).get(`/api/incidents/${body.id}/postmortem`)).status, 400);
  await resolve(app, body.id);
  const a = await request(app).get(`/api/incidents/${body.id}/postmortem`);
  const b = await request(app).get(`/api/incidents/${body.id}/postmortem`);
  assert.equal(a.status, 200); assert.equal(a.body.markdown, b.body.markdown);
});
