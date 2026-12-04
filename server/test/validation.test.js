const test = require('node:test');
const assert = require('node:assert');
const v = require('../src/validation');
const { openDb } = require('../src/db');
const bad = (fn) => assert.throws(fn, (e) => e instanceof v.HttpError && e.status === 400);

test('title', () => {
  for (const t of [undefined, '', '   ', 5, 'x'.repeat(201)]) bad(() => v.title(t));
  assert.equal(v.title('x'.repeat(200)).length, 200);
  assert.equal(v.title('  hi  '), 'hi');
});
test('description', () => {
  bad(() => v.description(5)); bad(() => v.description({})); bad(() => v.description('x'.repeat(5001)));
  assert.equal(v.description(null), ''); assert.equal(v.description(undefined), '');
});
test('severity', () => { for (const s of ['SEV9', 'sev1', null, 1]) bad(() => v.severity(s)); assert.equal(v.severity('SEV1'), 'SEV1'); });
test('status', () => { for (const s of ['resolved', 'Closed', '', 5]) bad(() => v.status(s)); assert.equal(v.status('Open'), 'Open'); });
test('actor', () => {
  const db = openDb(':memory:');
  for (const a of [undefined, 'abc', 999]) bad(() => v.actor(db, a));
  assert.equal(v.actor(db, '1'), 1); assert.equal(v.actor(db, 1), 1);
});
test('parseId', () => { for (const i of ['abc', '-1', '0', '99999999999999999999']) assert.equal(v.parseId(i), null); assert.equal(v.parseId('12'), 12); });
