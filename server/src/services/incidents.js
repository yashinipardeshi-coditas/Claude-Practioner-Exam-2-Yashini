const v = require('../validation');
const { HttpError } = v;
const { NEXT_STATUS } = require('../constants');

const now = () => new Date().toISOString();
const BASE = `SELECT i.*, u.name AS created_by_name FROM incidents i JOIN users u ON u.id = i.created_by`;

function listIncidents(db) {
  return db.prepare(`${BASE} ORDER BY i.created_at DESC, i.id DESC`).all();
}
function getLog(db, id) {
  return db.prepare(
    `SELECT l.*, u.name AS actor_name FROM incident_log l JOIN users u ON u.id = l.actor_id
     WHERE l.incident_id = ? ORDER BY l.id ASC`).all(id);
}
function findIncident(db, rawId) {
  const id = v.parseId(rawId);
  const row = id && db.prepare(`${BASE} WHERE i.id = ?`).get(id);
  if (!row) throw new HttpError(404, 'Incident not found');
  return row;
}
function getIncident(db, rawId) {
  const inc = findIncident(db, rawId);
  return { ...inc, log: getLog(db, inc.id) };
}
const addLog = (db, incidentId, type, from, to, actorId, ts) =>
  db.prepare(`INSERT INTO incident_log (incident_id, event_type, from_value, to_value, actor_id, created_at)
              VALUES (?,?,?,?,?,?)`).run(incidentId, type, from, to, actorId, ts);

function createIncident(db, body = {}) {
  const actorId = v.actor(db, body.actorId);
  const title = v.title(body.title);
  const description = v.description(body.description);
  const severity = v.severity(body.severity);
  const ts = now();
  const id = db.transaction(() => {
    const r = db.prepare(
      `INSERT INTO incidents (title, description, severity, status, created_by, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?)`).run(title, description, severity, 'Open', actorId, ts, ts);
    addLog(db, r.lastInsertRowid, 'created', null, 'Open', actorId, ts);
    return Number(r.lastInsertRowid);
  })();
  return getIncident(db, id);
}

function updateIncident(db, rawId, body = {}) {
  const actorId = v.actor(db, body.actorId);
  const fields = ['title', 'description', 'severity'].filter((k) => body[k] !== undefined);
  if (!fields.length) throw new HttpError(400, 'nothing to update');
  const clean = {};
  if (fields.includes('title')) clean.title = v.title(body.title);
  if (fields.includes('description')) clean.description = v.description(body.description);
  if (fields.includes('severity')) clean.severity = v.severity(body.severity);
  db.transaction(() => {
    const cur = findIncident(db, rawId);
    if (cur.status === 'Resolved') throw new HttpError(400, 'Resolved incidents cannot be edited');
    const changed = Object.entries(clean).filter(([k, val]) => cur[k] !== val);
    if (!changed.length) return;
    const ts = now();
    const sets = changed.map(([k]) => `${k} = ?`).join(', ');
    db.prepare(`UPDATE incidents SET ${sets}, updated_at = ? WHERE id = ?`)
      .run(...changed.map(([, val]) => val), ts, cur.id);
    if (clean.severity && clean.severity !== cur.severity) {
      addLog(db, cur.id, 'severity_changed', cur.severity, clean.severity, actorId, ts);
    }
  })();
  return getIncident(db, rawId);
}

function transitionIncident(db, rawId, body = {}) {
  const actorId = v.actor(db, body.actorId);
  const target = v.status(body.targetStatus);
  db.transaction(() => {
    const cur = findIncident(db, rawId);
    if (cur.status === 'Resolved') throw new HttpError(400, 'Resolved incidents cannot change state');
    if (NEXT_STATUS[cur.status] !== target) {
      throw new HttpError(400, `Illegal transition ${cur.status} -> ${target}; next step is ${NEXT_STATUS[cur.status]}`);
    }
    const ts = now();
    db.prepare('UPDATE incidents SET status = ?, updated_at = ?, resolved_at = ? WHERE id = ?')
      .run(target, ts, target === 'Resolved' ? ts : null, cur.id);
    addLog(db, cur.id, 'status_changed', cur.status, target, actorId, ts);
  })();
  return getIncident(db, rawId);
}
module.exports = { listIncidents, getIncident, createIncident, updateIncident, transitionIncident };
