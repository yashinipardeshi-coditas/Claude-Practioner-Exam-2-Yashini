const { Router } = require('express');
module.exports = (db) => {
  const r = Router();
  r.get('/', (_req, res) => res.json(db.prepare('SELECT id, name FROM users ORDER BY id').all()));
  return r;
};
