const SEV_RANK = { SEV1: 1, SEV2: 2, SEV3: 3, SEV4: 4 };

function fmtDuration(ms) {
  let s = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000));
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60); s %= 60;
  const p2 = (n) => String(n).padStart(2, '0');
  if (d) return `${d}d ${h}h ${p2(m)}m ${p2(s)}s`;
  if (h) return `${h}h ${p2(m)}m ${p2(s)}s`;
  if (m) return `${m}m ${p2(s)}s`;
  return `${s}s`;
}
const oneLine = (t) => String(t).replace(/\s+/g, ' ').trim();
const quote = (t) => String(t).split(/\r?\n/).map((l) => `> ${l}`).join('\n');

/** Pure: same input -> same output. */
function buildPostmortem(incident, log) {
  const sevs = log.filter((e) => e.event_type === 'severity_changed').flatMap((e) => [e.from_value, e.to_value]).filter(Boolean);
  const peak = [incident.severity, ...sevs].reduce((a, b) => (SEV_RANK[b] < SEV_RANK[a] ? b : a));
  const total = Date.parse(incident.resolved_at) - Date.parse(incident.created_at);

  const events = log.map((e) => {
    const who = e.actor_name || `user #${e.actor_id}`;
    const what = e.event_type === 'created' ? `Incident created (${e.to_value})`
      : e.event_type === 'status_changed' ? `Status ${e.from_value} → ${e.to_value}`
      : `Severity ${e.from_value} → ${e.to_value}`;
    return `- ${e.created_at} UTC — ${what} by ${who}`;
  });

  const marks = log.filter((e) => e.event_type === 'created' || e.event_type === 'status_changed');
  const states = marks.slice(0, -1).map((e, i) =>
    `- ${e.to_value}: ${fmtDuration(Date.parse(marks[i + 1].created_at) - Date.parse(e.created_at))}`);
  const at = (s) => marks.find((e) => e.to_value === s);
  const since = (s) => at(s) ? fmtDuration(Date.parse(at(s).created_at) - Date.parse(incident.created_at)) : 'n/a';

  return [
    `# Postmortem: ${oneLine(incident.title)}`,
    '',
    `- **Incident ID:** ${incident.id}`,
    `- **Severity (current):** ${incident.severity}`,
    `- **Severity (peak):** ${peak}`,
    '',
    '## Summary',
    '',
    `**${oneLine(incident.title)}**`,
    '',
    incident.description ? quote(incident.description) : '(none)',
    '',
    '## Impact window',
    '',
    `- **Start:** ${incident.created_at} UTC`,
    `- **End:** ${incident.resolved_at} UTC`,
    `- **Total duration:** ${fmtDuration(total)}`,
    '',
    '## Event sequence',
    '',
    ...events,
    '',
    '## Time in each state',
    '',
    ...states,
    '',
    `- **Time to mitigate:** ${since('Mitigated')}`,
    `- **Time to resolve:** ${fmtDuration(total)}`,
    '',
    '## Root cause',
    '',
    '_To be filled in._',
    '',
    '## Resolution',
    '',
    '_To be filled in._',
    '',
    '## Lessons learned',
    '',
    '_To be filled in._',
    '',
    '## Follow-ups',
    '',
    '_To be filled in._',
    '',
  ].join('\n');
}
module.exports = { buildPostmortem, fmtDuration };
