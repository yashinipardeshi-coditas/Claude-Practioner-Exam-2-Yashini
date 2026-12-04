const { Router } = require('express');
const svc = require('../services/incidents');
const { HttpError } = require('../validation');
const { buildPostmortem } = require('../postmortem');

module.exports = (db) => {
  const r = Router();
  r.get('/', (_req, res) => res.json(svc.listIncidents(db)));
  r.post('/', (req, res) => res.status(201).json(svc.createIncident(db, req.body)));
  r.get('/:id', (req, res) => res.json(svc.getIncident(db, req.params.id)));
  r.patch('/:id', (req, res) => res.json(svc.updateIncident(db, req.params.id, req.body)));
  r.post('/:id/transition', (req, res) => res.json(svc.transitionIncident(db, req.params.id, req.body)));
  r.get('/:id/postmortem', (req, res) => {
    const inc = svc.getIncident(db, req.params.id);
    if (inc.status !== 'Resolved') throw new HttpError(409, 'Postmortem is available only for Resolved incidents');
    res.json({ markdown: buildPostmortem(inc, inc.log) });
  });
  return r;
};
