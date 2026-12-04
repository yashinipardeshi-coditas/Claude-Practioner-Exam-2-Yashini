const { SEVERITIES, STATUSES, LIMITS } = require('./constants');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (m) => new HttpError(400, m);

function parseId(raw) {
  return /^[1-9]\d{0,14}$/.test(String(raw)) ? Number(raw) : null;
}
function actor(db, raw) {
  const id = typeof raw === 'number' ? raw : /^\d+$/.test(String(raw ?? '')) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || !db.prepare('SELECT 1 FROM users WHERE id = ?').get(id)) {
    throw bad('A valid actorId is required');
  }
  return id;
}
function title(v) {
  if (typeof v !== 'string') throw bad('title is required');
  const t = v.trim();
  if (!t) throw bad('title is required');
  if (t.length > LIMITS.title) throw bad(`title must be at most ${LIMITS.title} characters`);
  return t;
}
function description(v) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') throw bad('description must be a string');
  if (v.length > LIMITS.description) throw bad(`description must be at most ${LIMITS.description} characters`);
  return v;
}
function severity(v) {
  if (!SEVERITIES.includes(v)) throw bad(`severity must be one of ${SEVERITIES.join(', ')}`);
  return v;
}
function status(v) {
  if (typeof v !== 'string' || !STATUSES.includes(v)) throw bad(`targetStatus must be one of ${STATUSES.join(', ')}`);
  return v;
}
module.exports = { HttpError, parseId, actor, title, description, severity, status };
