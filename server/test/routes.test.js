const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('endpoint shapes', async () => {
  const app = createApp(openDb(':memory:'));
  assert.equal((await request(app).get('/api/users')).body.length, 4);
  assert.deepEqual((await request(app).get('/api/incidents')).body, []);
  const c = await request(app).post('/api/incidents').send({ title: 't', severity: 'SEV4', actorId: 1 });
  assert.equal(c.status, 201);
  const g = await request(app).get(`/api/incidents/${c.body.id}`);
  assert.ok(Array.isArray(g.body.log));
  assert.equal((await request(app).get('/api/incidents')).body[0].created_by_name, 'Alice');
});
test('unknown /api path -> JSON 404', async () => {
  const r = await request(createApp(openDb(':memory:'))).get('/api/nope');
  assert.equal(r.status, 404); assert.ok(r.body.error);
});
test('DELETE/PUT not supported', async () => {
  const app = createApp(openDb(':memory:'));
  for (const m of ['delete', 'put']) assert.ok((await request(app)[m]('/api/incidents/1')).status >= 400);
});
test('500 is generic, no stack leak', async () => {
  const db = openDb(':memory:'); const app = createApp(db);
  await request(app).post('/api/incidents').send({ title: 't', severity: 'SEV4', actorId: 1 });
  db.exec(`CREATE TRIGGER f BEFORE INSERT ON incident_log BEGIN SELECT RAISE(ABORT,'secret-detail'); END;`);
  const r = await request(app).post('/api/incidents/1/transition').send({ targetStatus: 'Investigating', actorId: 1 });
  assert.equal(r.status, 500); assert.equal(r.body.error, 'Internal server error');
  assert.ok(!JSON.stringify(r.body).includes('secret-detail'));
});
