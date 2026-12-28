import crypto from 'crypto';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { MinecraftBridgeSession, pingMinecraftServer } from './server/mc-bridge.js';
import { buildVersionPack, getSupportedVersions } from './server/versions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const app = express();

app.use(express.json({ limit: '1mb' }));
app.use('/api', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
// Serve self-hosted Three.js so the web client runs completely offline with no CDN dependency
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules', 'three', 'build')));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mode: 'dual-auth-bridge',
    authModes: ['offline', 'microsoft'],
    versionManager: true,
    transports: ['websocket', 'http-poll'],
    timestamp: Date.now(),
  });
});

app.get('/api/versions', (_req, res) => {
  res.json({ ok: true, versions: getSupportedVersions() });
});

app.get('/api/versions/:ver', (req, res) => {
  const pack = buildVersionPack(req.params.ver);
  if (!pack) {
    return res.status(404).json({ ok: false, error: 'Phiên bản không được hỗ trợ.' });
  }
  res.json({ ok: true, pack });
});

app.get('/api/ping', async (req, res) => {
  const host = String(req.query.host || '').trim();
  const port = req.query.port;
  const version = String(req.query.version || 'auto').trim();
  if (!host) {
    return res.status(400).json({ online: false, error: 'Thiếu địa chỉ máy chủ (host).' });
  }
  try {
    const info = await pingMinecraftServer(host, port, version);
    res.json(info);
  } catch (err) {
    res.status(200).json({ online: false, host, port: Number(port) || 25565, error: err.message });
  }
});

// HTTP Long-Poll Fallback Bridge (works when reverse proxies / mobile webviews block WebSocket upgrades)
const httpSessions = new Map();
const HTTP_SESSION_TTL_MS = 45000;

function createHttpBridgeSession() {
  const sid = crypto.randomBytes(12).toString('hex');
  const entry = {
    sid,
    queue: [],
    waiters: [],
    lastSeen: Date.now(),
    session: null,
  };

  const flushWaiters = () => {
    while (entry.waiters.length > 0 && entry.queue.length > 0) {
      const waiter = entry.waiters.shift();
      clearTimeout(waiter.timer);
      const batch = entry.queue.splice(0, 80);
      waiter.res.json({ ok: true, messages: batch });
    }
  };

  entry.session = new MinecraftBridgeSession((payload) => {
    entry.queue.push(payload);
    if (entry.queue.length > 400) {
      // Keep newest updates and status/errors if client polls slowly
      entry.queue.splice(0, entry.queue.length - 400);
    }
    flushWaiters();
  });

  entry.flushWaiters = flushWaiters;
  httpSessions.set(sid, entry);
  return entry;
}

function destroyHttpBridgeSession(sid) {
  const entry = httpSessions.get(sid);
  if (!entry) return;
  httpSessions.delete(sid);
  while (entry.waiters.length > 0) {
    const waiter = entry.waiters.shift();
    clearTimeout(waiter.timer);
    try {
      waiter.res.json({ ok: false, closed: true, messages: [] });
    } catch {
      // ignore
    }
  }
  entry.session.destroy();
}

setInterval(() => {
  const now = Date.now();
  for (const [sid, entry] of Array.from(httpSessions.entries())) {
    if (now - entry.lastSeen > HTTP_SESSION_TTL_MS) {
      destroyHttpBridgeSession(sid);
    }
  }
}, 10000);

app.post('/api/bridge/open', (req, res) => {
  const entry = createHttpBridgeSession();
  if (req.body?.connect) {
    entry.session.handleClientMessage(JSON.stringify(req.body.connect));
  }
  res.json({ ok: true, sid: entry.sid });
});

app.post('/api/bridge/send', (req, res) => {
  const sid = String(req.body?.sid || '');
  const entry = httpSessions.get(sid);
  if (!entry) {
    return res.status(404).json({ ok: false, error: 'Phiên cầu nối HTTP đã hết hạn.' });
  }
  entry.lastSeen = Date.now();
  const messages = Array.isArray(req.body?.messages)
    ? req.body.messages
    : req.body?.message
      ? [req.body.message]
      : [];
  for (const msg of messages) {
    entry.session.handleClientMessage(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  res.json({ ok: true });
});

app.get('/api/bridge/poll', (req, res) => {
  const sid = String(req.query.sid || '');
  const entry = httpSessions.get(sid);
  if (!entry) {
    return res.status(404).json({ ok: false, closed: true, error: 'Phiên cầu nối HTTP không tồn tại.' });
  }
  entry.lastSeen = Date.now();

  if (entry.queue.length > 0) {
    const batch = entry.queue.splice(0, 80);
    return res.json({ ok: true, messages: batch });
  }

  const waitMs = Math.max(0, Math.min(2500, Number(req.query.wait) || 1200));
  if (waitMs === 0) {
    return res.json({ ok: true, messages: [] });
  }

  const waiter = { res, timer: null };
  waiter.timer = setTimeout(() => {
    const idx = entry.waiters.indexOf(waiter);
    if (idx >= 0) entry.waiters.splice(idx, 1);
    try {
      res.json({ ok: true, messages: [] });
    } catch {
      // ignore
    }
  }, waitMs);

  entry.waiters.push(waiter);
  req.on('close', () => {
    const idx = entry.waiters.indexOf(waiter);
    if (idx >= 0) {
      entry.waiters.splice(idx, 1);
      clearTimeout(waiter.timer);
    }
  });
});

app.post('/api/bridge/close', (req, res) => {
  const sid = String(req.body?.sid || '');
  destroyHttpBridgeSession(sid);
  res.json({ ok: true });
});

// Primary WebSocket Bridge
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  const session = new MinecraftBridgeSession(ws);

  ws.on('message', (raw) => {
    session.handleClientMessage(raw);
  });

  ws.on('close', () => {
    session.destroy();
  });

  ws.on('error', () => {
    session.destroy();
  });
});

process.on('unhandledRejection', (err) => {
  console.error('[craftweb] Unhandled rejection:', err?.message || err);
});

process.on('uncaughtException', (err) => {
  console.error('[craftweb] Uncaught exception:', err?.message || err);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  CraftWeb (Minecraft Web + Dual-Auth Bridge)`);
  console.log(`  ➜  Local: http://localhost:${PORT}`);
  console.log(`  ➜  Bridge WebSocket: ws://localhost:${PORT}/ws`);
  console.log(`  ➜  Bridge HTTP Fallback: http://localhost:${PORT}/api/bridge/*`);
  console.log(`  ➜  Auth modes: offline/crack + microsoft (OAuth Device Code)\n`);
});
