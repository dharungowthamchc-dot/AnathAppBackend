import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { db } from './db.js';
import { createExpenseRouter } from './routes/expenses.js';
import { createHealthRouter } from './routes/health.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(database = db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/status', (_req, res) => {
    res.json({ ok: true, service: 'daily-life-tracker-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/expenses', createExpenseRouter(database));
  app.use('/api/health', createHealthRouter(database));

  // Serve built Angular frontend if present
  const distBrowserDir = path.resolve(__dirname, '..', '..', 'frontend', 'dist', 'frontend', 'browser');
  if (fs.existsSync(distBrowserDir)) {
    app.use(express.static(distBrowserDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distBrowserDir, 'index.html'));
    });
  }

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp(db);
  app.listen(PORT, () => {
    console.log(`Daily Expense & Health Tracker API running on http://localhost:${PORT}`);
  });
}
