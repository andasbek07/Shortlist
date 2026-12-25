import express from 'express';
import auth from './routes/auth.js';
import applications from './routes/applications.js';
import { handleError } from './middleware/errors.js';

export function createApp(db, demo) {
  const app = express();
  app.locals.db = db;
  app.disable('x-powered-by');
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.get('Sec-Fetch-Site') === 'cross-site') {
      return res.status(403).json({ error: 'Cross-site requests are blocked.' });
    }
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', async (req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ok', demo });
  });
  app.use('/api/auth', auth);
  app.use('/api/applications', applications);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found.' }));
  app.use(express.static('client/dist'));
  app.use(handleError);
  return app;
}
