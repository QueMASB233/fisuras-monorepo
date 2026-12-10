import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { reportsRouter } from './routes/reports.js';
import { statsRouter } from './routes/stats.js';
import { zonesRouter } from './routes/zones.js';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

const allowed = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowed.includes(origin)) callback(null, true);
      else callback(null, false);
    },
  }),
);

app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
  });
  next();
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

app.use('/zones', zonesRouter);
app.use('/reports', reportsRouter);
app.use('/stats', statsRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Error interno' });
});

const port = Number(process.env.PORT || 10000);
app.listen(port, () => {
  console.log(`api listening ${port}`);
});
