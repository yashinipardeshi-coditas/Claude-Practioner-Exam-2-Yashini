const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const { HttpError } = require('./validation');

function createApp(db) {
  const app = express();
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/users', require('./routes/users')(db));
  app.use('/api/incidents', require('./routes/incidents')(db));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err.type === 'entity.parse.failed' || err.status === 400) return res.status(400).json({ error: 'Malformed JSON body' });
    if (err.status === 413) return res.status(413).json({ error: 'Request body too large' });
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
module.exports = { createApp };
