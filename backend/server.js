/**
 * Sports World API — entry point
 */
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { query } = require('./config/db');

const { authOptional } = require('./middleware/auth');
const routes = require('./routes');

const app = express();
const PORT = Number(process.env.PORT || 4001);

/**
 * CORS — allow localhost + LAN origins used by Vite on the local network.
 * When credentials:true is set, browsers reject Access-Control-Allow-Origin: *.
 * We therefore reflect the request Origin when it matches an allowed pattern.
 */
const EXTRA_ORIGINS = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true; // same-origin / curl / server-to-server
  // Explicit list from .env
  if (EXTRA_ORIGINS.includes(origin) || EXTRA_ORIGINS.includes('*')) return true;
  // Local development
  if (
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
    /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/i.test(origin) ||
    /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/i.test(origin) ||
    /^https?:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}(:\d+)?$/i.test(origin)
  ) {
    return true;
  }
  return false;
}

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, origin || true);
    } else {
      callback(new Error(`CORS blocked for origin: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],
  exposedHeaders: ['Content-Length', 'Content-Type'],
  maxAge: 86400,
  optionsSuccessStatus: 204,
};

// Explicit preflight handler first (some proxies strip cors middleware OPTIONS)
app.options('*', cors(corsOptions));
app.use(cors(corsOptions));

app.use(express.json({ limit: '2mb' }));
app.use(authOptional);

app.use('/api', routes);

app.use((err, _req, res, _next) => {
  if (err && /CORS blocked/i.test(err.message)) {
    return res.status(403).json({ ok: false, message: err.message });
  }
  console.error('[API ERROR]', err);
  res.status(500).json({ ok: false, message: err.message || 'Internal server error' });
});

app.use((_req, res) => {
  res.status(404).json({ ok: false, message: 'Not found' });
});

async function start() {
  // Additive, idempotent migration: ensures the live-stream table exists on every deployment.
  // Existing users, events, and uploaded media are never dropped or rewritten.
  const coreSchema = fs.readFileSync(path.join(__dirname, 'sql/schema.sql'), 'utf8');
  for (const stmt of coreSchema.split(';').map((s) => s.trim()).filter(Boolean)) {
    try {
      await query(stmt);
    } catch (e) {
      if (!/already exists/i.test(e.message)) throw e;
    }
  }
  const liveSchema = fs.readFileSync(path.join(__dirname, 'sql/live_streaming.sql'), 'utf8');
  for (const stmt of liveSchema.split(';').map((s) => s.trim()).filter(Boolean)) {
    await query(stmt);
  }
  console.log('[DB] Live-streaming schema verified.');
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sports World API  →  http://0.0.0.0:${PORT}/api`);
    console.log(`Health            →  http://localhost:${PORT}/api/health`);
    console.log(`[CORS] LAN origins (192.168.x / 10.x / 172.16-31.x) and localhost allowed`);
    if (EXTRA_ORIGINS.length) {
      console.log(`[CORS] Extra origins from .env: ${EXTRA_ORIGINS.join(', ')}`);
    }
  });
}
start().catch((error) => {
  console.error('[STARTUP] Database connection or migration failed:', error.message);
  console.error('Check backend/.env DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME.');
  process.exit(1);
});
