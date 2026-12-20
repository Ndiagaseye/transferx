import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type DeviceOS = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'other';
type DeviceKind = 'phone' | 'tablet' | 'desktop';

interface ConnectedDevice {
  id: string;
  name: string;
  os: DeviceOS;
  kind: DeviceKind;
  browser: string;
  pin: string;
  pairToken: string;
  connectedAt: number;
  lastSeen: number;
  autoAccept: boolean;
  ws: WebSocket;
  isAlive: boolean;
}

interface PublicDevice {
  id: string;
  name: string;
  os: DeviceOS;
  kind: DeviceKind;
  browser: string;
  pin: string;
  connectedAt: number;
  autoAccept: boolean;
}

interface TransferSession {
  id: string;
  fromId: string;
  toId: string;
  status: 'offered' | 'accepted' | 'paused' | 'completed' | 'cancelled' | 'declined';
  createdAt: number;
}

const VALID_OS = new Set<DeviceOS>(['android', 'ios', 'windows', 'macos', 'linux', 'other']);
const VALID_KINDS = new Set<DeviceKind>(['phone', 'tablet', 'desktop']);
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{6,64}$/;
const PIN_RE = /^\d{6}$/;

const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB max per WS frame
const MAX_TEXT_LEN = 200_000;
const MAX_NAME_LEN = 48;
const MAX_FILES_PER_OFFER = 200;

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizeRelativePath(raw: unknown): string {
  if (typeof raw !== 'string') return 'file';
  const cleaned = raw
    .replace(/\\/g, '/')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .split('/')
    .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
    .join('/')
    .slice(0, 240);
  return cleaned || 'file';
}

function generateUniquePin(devices: Map<string, ConnectedDevice>): string {
  const usedPins = new Set<string>();
  for (const dev of devices.values()) usedPins.add(dev.pin);
  for (let i = 0; i < 50; i++) {
    const candidate = String(crypto.randomInt(100000, 1000000));
    if (!usedPins.has(candidate)) return candidate;
  }
  return String(crypto.randomInt(100000, 1000000));
}

function toPublicDevice(d: ConnectedDevice): PublicDevice {
  return {
    id: d.id,
    name: d.name,
    os: d.os,
    kind: d.kind,
    browser: d.browser,
    pin: d.pin,
    connectedAt: d.connectedAt,
    autoAccept: d.autoAccept,
  };
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: MAX_PAYLOAD_BYTES,
  });

  const devices = new Map<string, ConnectedDevice>();
  const sessions = new Map<string, TransferSession>();

  function broadcastDevices(): void {
    const list = Array.from(devices.values()).map(toPublicDevice);
    const msg = JSON.stringify({ type: 'devices:list', devices: list });
    for (const dev of devices.values()) {
      if (dev.ws.readyState === WebSocket.OPEN) {
        dev.ws.send(msg);
      }
    }
  }

  function removeSessionsForDevice(deviceId: string): void {
    for (const [sid, session] of sessions.entries()) {
      if (session.fromId === deviceId || session.toId === deviceId) {
        const peerId = session.fromId === deviceId ? session.toId : session.fromId;
        const peer = devices.get(peerId);
        if (peer && session.status !== 'completed' && session.status !== 'cancelled' && session.status !== 'declined') {
          sendJson(peer.ws, {
            type: 'transfer:peer-disconnected',
            transferId: sid,
            peerId: deviceId,
          });
        }
        sessions.delete(sid);
      }
    }
  }

  // Health & live status endpoint (minimal, no sensitive details)
  app.get('/api/status', (_req, res) => {
    res.json({
      ok: true,
      app: 'TRANSFERX',
      onlineDevices: devices.size,
      activeSessions: Array.from(sessions.values()).filter(
        (s) => s.status === 'accepted' || s.status === 'offered' || s.status === 'paused'
      ).length,
      relayMode: 'memory-only',
      tlsHeader: true,
    });
  });

  // Resolve a PIN or QR pairing token via REST (returns only public device descriptor)
  app.get('/api/pair/lookup', (req, res) => {
    const pin = typeof req.query.pin === 'string' ? req.query.pin.trim() : '';
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';

    if (token) {
      const match = Array.from(devices.values()).find((d) => {
        const a = Buffer.from(d.pairToken);
        const b = Buffer.from(token);
        return a.length === b.length && crypto.timingSafeEqual(a, b);
      });
      if (!match) {
        res.status(404).json({ ok: false, error: 'pairing_not_found' });
        return;
      }
      res.json({ ok: true, device: toPublicDevice(match) });
      return;
    }

    if (PIN_RE.test(pin)) {
      const match = Array.from(devices.values()).find((d) => d.pin === pin);
      if (!match) {
        res.status(404).json({ ok: false, error: 'pin_not_found' });
        return;
      }
      res.json({ ok: true, device: toPublicDevice(match) });
      return;
    }

    res.status(400).json({ ok: false, error: 'invalid_query' });
  });

  wss.on('connection', (ws: WebSocket) => {
    let registeredId: string | null = null;

    ws.on('pong', () => {
      if (registeredId) {
        const dev = devices.get(registeredId);
        if (dev) {
          dev.isAlive = true;
          dev.lastSeen = Date.now();
        }
      }
    });

    ws.on('message', (data: WebSocket.RawData, isBinary: boolean) => {
      // Binary frame: [4-byte uint32 headerLen BE][JSON header][raw file chunk bytes]
      if (isBinary) {
        if (!registeredId) return;
        const buf = Buffer.isBuffer(data)
          ? data
          : Array.isArray(data)
          ? Buffer.concat(data)
          : Buffer.from(data);

        if (buf.length < 4) return;
        const headerLen = buf.readUInt32BE(0);
        if (headerLen === 0 || headerLen > 4096 || 4 + headerLen > buf.length) return;

        let header: { transferId?: string; fileIndex?: number; chunkIndex?: number; totalChunks?: number };
        try {
          header = JSON.parse(buf.subarray(4, 4 + headerLen).toString('utf8'));
        } catch {
          return;
        }

        const transferId = typeof header.transferId === 'string' ? header.transferId : '';
        const session = sessions.get(transferId);
        if (!session || session.fromId !== registeredId || session.status !== 'accepted') {
          return;
        }

        const target = devices.get(session.toId);
        if (!target || target.ws.readyState !== WebSocket.OPEN) {
          sendJson(ws, { type: 'transfer:error', transferId, error: 'peer_offline' });
          return;
        }

        // Relay binary frame strictly in memory without persisting anything to disk
        target.ws.send(buf, { binary: true });
        return;
      }

      // JSON signaling frame
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString('utf8'));
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'device:register') {
        const rawId = sanitizeText(msg.id, 64);
        const id = SAFE_ID_RE.test(rawId) ? rawId : crypto.randomUUID();
        const name = sanitizeText(msg.name, MAX_NAME_LEN) || 'Appareil TRANSFERX';
        const rawOs = typeof msg.os === 'string' ? (msg.os as DeviceOS) : 'other';
        const os: DeviceOS = VALID_OS.has(rawOs) ? rawOs : 'other';
        const rawKind = typeof msg.kind === 'string' ? (msg.kind as DeviceKind) : 'desktop';
        const kind: DeviceKind = VALID_KINDS.has(rawKind) ? rawKind : 'desktop';
        const browser = sanitizeText(msg.browser, 32) || 'Browser';
        const autoAccept = Boolean(msg.autoAccept);

        // If reconnecting with same ID, close previous stale socket cleanly
        const existing = devices.get(id);
        if (existing && existing.ws !== ws) {
          try {
            existing.ws.close(1000, 'replaced');
          } catch {
            // ignore
          }
        }

        const requestedPin = typeof msg.pin === 'string' ? msg.pin.trim() : '';
        const requestedToken = typeof msg.pairToken === 'string' ? msg.pairToken.trim() : '';
        const pinInUse = Array.from(devices.values()).some(
          (d) => d.id !== id && d.pin === requestedPin
        );
        const pin =
          existing?.pin ??
          (PIN_RE.test(requestedPin) && !pinInUse ? requestedPin : generateUniquePin(devices));
        const pairToken =
          existing?.pairToken ??
          (/^[a-f0-9]{32}$/i.test(requestedToken)
            ? requestedToken.toLowerCase()
            : crypto.randomBytes(16).toString('hex'));

        const device: ConnectedDevice = {
          id,
          name,
          os,
          kind,
          browser,
          pin,
          pairToken,
          connectedAt: Date.now(),
          lastSeen: Date.now(),
          autoAccept,
          ws,
          isAlive: true,
        };

        registeredId = id;
        devices.set(id, device);

        sendJson(ws, {
          type: 'device:registered',
          self: {
            ...toPublicDevice(device),
            pairToken: device.pairToken,
          },
        });

        broadcastDevices();
        return;
      }

      if (!registeredId) {
        sendJson(ws, { type: 'error', error: 'unregistered' });
        return;
      }

      const self = devices.get(registeredId);
      if (!self) return;
      self.lastSeen = Date.now();

      if (type === 'device:update') {
        if (typeof msg.name === 'string') {
          const updatedName = sanitizeText(msg.name, MAX_NAME_LEN);
          if (updatedName) self.name = updatedName;
        }
        if (typeof msg.autoAccept === 'boolean') {
          self.autoAccept = msg.autoAccept;
        }
        sendJson(ws, {
          type: 'device:registered',
          self: {
            ...toPublicDevice(self),
            pairToken: self.pairToken,
          },
        });
        broadcastDevices();
        return;
      }

      if (type === 'device:rotate-pin') {
        self.pin = generateUniquePin(devices);
        self.pairToken = crypto.randomBytes(16).toString('hex');
        sendJson(ws, {
          type: 'device:registered',
          self: {
            ...toPublicDevice(self),
            pairToken: self.pairToken,
          },
        });
        broadcastDevices();
        return;
      }

      if (type === 'devices:refresh') {
        sendJson(ws, {
          type: 'devices:list',
          devices: Array.from(devices.values()).map(toPublicDevice),
        });
        return;
      }

      if (type === 'pair:resolve') {
        const pin = typeof msg.pin === 'string' ? msg.pin.trim() : '';
        const token = typeof msg.token === 'string' ? msg.token.trim() : '';
        let match: ConnectedDevice | undefined;

        if (token) {
          match = Array.from(devices.values()).find((d) => {
            if (d.id === self.id) return false;
            const a = Buffer.from(d.pairToken);
            const b = Buffer.from(token);
            return a.length === b.length && crypto.timingSafeEqual(a, b);
          });
        } else if (PIN_RE.test(pin)) {
          match = Array.from(devices.values()).find((d) => d.id !== self.id && d.pin === pin);
        }

        if (match) {
          sendJson(ws, { type: 'pair:resolved', ok: true, device: toPublicDevice(match) });
        } else {
          sendJson(ws, { type: 'pair:resolved', ok: false, error: 'device_not_found' });
        }
        return;
      }

      if (type === 'transfer:offer') {
        const transferId = sanitizeText(msg.transferId, 64);
        const toId = sanitizeText(msg.toId, 64);
        const transferKind = msg.kind === 'text' ? 'text' : 'files';

        if (!SAFE_ID_RE.test(transferId) || !SAFE_ID_RE.test(toId) || toId === self.id) {
          sendJson(ws, { type: 'transfer:error', transferId, error: 'invalid_offer' });
          return;
        }

        const target = devices.get(toId);
        if (!target || target.ws.readyState !== WebSocket.OPEN) {
          sendJson(ws, { type: 'transfer:error', transferId, error: 'peer_offline' });
          return;
        }

        if (transferKind === 'text') {
          const textContent = sanitizeText(msg.text, MAX_TEXT_LEN);
          if (!textContent) {
            sendJson(ws, { type: 'transfer:error', transferId, error: 'empty_text' });
            return;
          }

          sessions.set(transferId, {
            id: transferId,
            fromId: self.id,
            toId: target.id,
            status: 'offered',
            createdAt: Date.now(),
          });

          sendJson(target.ws, {
            type: 'transfer:offer',
            transferId,
            fromDevice: toPublicDevice(self),
            kind: 'text',
            text: textContent,
            files: [],
            totalSize: Buffer.byteLength(textContent, 'utf8'),
            encrypted: true,
            compressed: false,
            createdAt: Date.now(),
          });
          return;
        }

        const rawFiles = Array.isArray(msg.files) ? msg.files.slice(0, MAX_FILES_PER_OFFER) : [];
        if (rawFiles.length === 0) {
          sendJson(ws, { type: 'transfer:error', transferId, error: 'empty_files' });
          return;
        }

        const sanitizedFiles = rawFiles.map((f, index) => {
          const item = (f ?? {}) as Record<string, unknown>;
          return {
            index,
            name: sanitizeText(item.name, 160) || `file-${index + 1}`,
            relativePath: sanitizeRelativePath(item.relativePath ?? item.name),
            size: typeof item.size === 'number' && Number.isFinite(item.size) && item.size >= 0 ? Math.floor(item.size) : 0,
            mimeType: sanitizeText(item.mimeType, 120) || 'application/octet-stream',
            sha256: typeof item.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(item.sha256) ? item.sha256.toLowerCase() : '',
          };
        });

        const totalSize = sanitizedFiles.reduce((acc, f) => acc + f.size, 0);

        sessions.set(transferId, {
          id: transferId,
          fromId: self.id,
          toId: target.id,
          status: 'offered',
          createdAt: Date.now(),
        });

        sendJson(target.ws, {
          type: 'transfer:offer',
          transferId,
          fromDevice: toPublicDevice(self),
          kind: 'files',
          files: sanitizedFiles,
          totalSize,
          encrypted: true,
          compressed: Boolean(msg.compressed),
          createdAt: Date.now(),
        });
        return;
      }

      // Authorized session control events
      const transferId = typeof msg.transferId === 'string' ? msg.transferId : '';
      const session = sessions.get(transferId);
      if (!session) return;

      const isSender = session.fromId === self.id;
      const isReceiver = session.toId === self.id;
      if (!isSender && !isReceiver) return;

      const peerId = isSender ? session.toId : session.fromId;
      const peer = devices.get(peerId);

      if (type === 'transfer:accept' && isReceiver && session.status === 'offered') {
        session.status = 'accepted';
        if (peer) sendJson(peer.ws, { type: 'transfer:accept', transferId });
        return;
      }

      if (type === 'transfer:decline' && isReceiver && session.status === 'offered') {
        session.status = 'declined';
        if (peer) sendJson(peer.ws, { type: 'transfer:decline', transferId });
        sessions.delete(transferId);
        return;
      }

      if (type === 'transfer:pause' && (session.status === 'accepted' || session.status === 'paused')) {
        session.status = 'paused';
        if (peer) sendJson(peer.ws, { type: 'transfer:pause', transferId, by: self.id });
        return;
      }

      if (type === 'transfer:resume' && session.status === 'paused') {
        session.status = 'accepted';
        if (peer) sendJson(peer.ws, { type: 'transfer:resume', transferId, by: self.id });
        return;
      }

      if (type === 'transfer:cancel') {
        session.status = 'cancelled';
        if (peer) sendJson(peer.ws, { type: 'transfer:cancel', transferId, by: self.id });
        sessions.delete(transferId);
        return;
      }

      if (type === 'transfer:chunk-ack' && isReceiver) {
        if (peer) {
          sendJson(peer.ws, {
            type: 'transfer:chunk-ack',
            transferId,
            fileIndex: Number(msg.fileIndex) || 0,
            chunkIndex: Number(msg.chunkIndex) || 0,
            receivedBytes: Number(msg.receivedBytes) || 0,
          });
        }
        return;
      }

      if (type === 'transfer:file-done' && isSender) {
        if (peer) {
          sendJson(peer.ws, {
            type: 'transfer:file-done',
            transferId,
            fileIndex: Number(msg.fileIndex) || 0,
            sha256: typeof msg.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(msg.sha256) ? msg.sha256.toLowerCase() : '',
          });
        }
        return;
      }

      if (type === 'transfer:complete') {
        session.status = 'completed';
        if (peer) {
          sendJson(peer.ws, {
            type: 'transfer:complete',
            transferId,
            verified: typeof msg.verified === 'boolean' ? msg.verified : undefined,
          });
        }
        sessions.delete(transferId);
        return;
      }
    });

    ws.on('close', () => {
      if (registeredId) {
        const current = devices.get(registeredId);
        // Only remove if this socket is still the active one for that device ID
        if (current && current.ws === ws) {
          removeSessionsForDevice(registeredId);
          devices.delete(registeredId);
          broadcastDevices();
        }
      }
    });

    ws.on('error', () => {
      if (registeredId) {
        const current = devices.get(registeredId);
        if (current && current.ws === ws) {
          removeSessionsForDevice(registeredId);
          devices.delete(registeredId);
          broadcastDevices();
        }
      }
    });
  });

  // Periodic heartbeat to evict dead sockets
  const heartbeat = setInterval(() => {
    for (const [id, dev] of devices.entries()) {
      if (!dev.isAlive) {
        try {
          dev.ws.terminate();
        } catch {
          // ignore
        }
        removeSessionsForDevice(id);
        devices.delete(id);
        broadcastDevices();
        continue;
      }
      dev.isAlive = false;
      try {
        dev.ws.ping();
      } catch {
        // ignore
      }
    }
  }, 25000);

  wss.on('close', () => clearInterval(heartbeat));

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`TRANSFERX server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TRANSFERX server:', err);
  process.exit(1);
});
