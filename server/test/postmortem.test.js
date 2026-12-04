const test = require('node:test');
const assert = require('node:assert');
const { buildPostmortem, fmtDuration } = require('../src/postmortem');

const inc = { id: 7, title: 'API\nslow', description: '# injected\nmore', severity: 'SEV3',
  created_at: '2026-01-01T10:00:00.000Z', resolved_at: '2026-01-01T11:23:05.000Z' };
const L = (id, event_type, from_value, to_value, created_at, actor_name = 'Alice') =>
  ({ id, event_type, from_value, to_value, created_at, actor_name, actor_id: 1 });
const log = [
  L(1, 'created', null, 'Open', '2026-01-01T10:00:00.000Z'),
  L(2, 'status_changed', 'Open', 'Investigating', '2026-01-01T10:10:00.000Z', 'Bob'),
  L(3, 'severity_changed', 'SEV2', 'SEV1', '2026-01-01T10:15:00.000Z'),
  L(4, 'severity_changed', 'SEV1', 'SEV3', '2026-01-01T10:20:00.000Z'),
  L(5, 'status_changed', 'Investigating', 'Mitigated', '2026-01-01T10:30:00.000Z'),
  L(6, 'status_changed', 'Mitigated', 'Resolved', '2026-01-01T11:23:05.000Z'),
];

test('fmtDuration', () => {
  assert.equal(fmtDuration(0), '0s'); assert.equal(fmtDuration(-5), '0s'); assert.equal(fmtDuration(NaN), '0s');
  assert.equal(fmtDuration(4985000), '1h 23m 05s');
  assert.equal(fmtDuration((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000), '2d 3h 04m 05s');
});
test('contains all sections, durations, order, peak', () => {
  const md = buildPostmortem(inc, log);
  for (const h of ['## Summary', '## Impact window', '## Event sequence', '## Time in each state', '## Root cause', '## Resolution', '## Lessons learned', '## Follow-ups'])
    assert.equal(md.split(h).length, 2, h);
  assert.match(md, /# Postmortem: API slow/);
  assert.match(md, /Severity \(peak\):\*\* SEV1/);
  assert.match(md, /Total duration:\*\* 1h 23m 05s/);
  assert.match(md, /Open: 10m 00s/); assert.match(md, /Investigating: 20m 00s/); assert.match(md, /Mitigated: 53m 05s/);
  assert.match(md, /Time to mitigate:\*\* 30m 00s/);
  assert.ok(md.indexOf('10:10:00') < md.indexOf('10:30:00'));
  assert.ok(!/^# injected/m.test(md));
});
test('deterministic and no-severity-change case', () => {
  const simple = log.filter((l) => l.event_type !== 'severity_changed');
  const a = buildPostmortem({ ...inc, severity: 'SEV2' }, simple);
  assert.equal(a, buildPostmortem({ ...inc, severity: 'SEV2' }, simple));
  assert.match(a, /current\):\*\* SEV2/); assert.match(a, /peak\):\*\* SEV2/);
});
test('instant resolve gives 0s', () => {
  const t = '2026-01-01T10:00:00.000Z';
  const md = buildPostmortem({ ...inc, created_at: t, resolved_at: t }, [
    L(1, 'created', null, 'Open', t), L(2, 'status_changed', 'Open', 'Investigating', t),
    L(3, 'status_changed', 'Investigating', 'Mitigated', t), L(4, 'status_changed', 'Mitigated', 'Resolved', t)]);
  assert.match(md, /Total duration:\*\* 0s/); assert.ok(!md.includes('NaN'));
});
