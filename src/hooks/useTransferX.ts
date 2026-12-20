import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import type {
  ActiveTransfer,
  AppSettings,
  HistoryEntry,
  IncomingOffer,
  PeerDevice,
  ReceivedFileBlob,
  SelectedLocalFile,
  SelfDevice,
  ToastMessage,
  TransferFileMeta,
} from '../types';
import {
  classifyFile,
  computeSha256,
  createClientId,
  detectDeviceInfo,
} from '../utils/format';
import {
  getOrCreateDeviceId,
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
} from '../utils/storage';

const CHUNK_SIZE = 128 * 1024; // 128 KB binary frames
const MAX_WS_BUFFERED = 2 * 1024 * 1024; // backpressure threshold

type ConnectionState = 'connecting' | 'online' | 'reconnecting' | 'offline';

interface OutgoingRuntime {
  files: File[];
  metas: TransferFileMeta[];
  paused: boolean;
  cancelled: boolean;
  started: boolean;
  lastTickTime: number;
  lastTickBytes: number;
  smoothedSpeed: number;
}

interface IncomingRuntime {
  chunksByFile: Map<number, Uint8Array[]>;
  receivedBytes: number;
  fileMeta: TransferFileMeta[];
  receivedBlobs: ReceivedFileBlob[];
  paused: boolean;
  cancelled: boolean;
  lastTickTime: number;
  lastTickBytes: number;
  smoothedSpeed: number;
}

function encodeBinaryFrame(header: Record<string, unknown>, payload: Uint8Array): ArrayBuffer {
  const encoder = new TextEncoder();
  const headerBytes = encoder.encode(JSON.stringify(header));
  const out = new Uint8Array(4 + headerBytes.byteLength + payload.byteLength);
  const view = new DataView(out.buffer);
  view.setUint32(0, headerBytes.byteLength, false);
  out.set(headerBytes, 4);
  out.set(payload, 4 + headerBytes.byteLength);
  return out.buffer;
}

function decodeBinaryFrame(buf: ArrayBuffer): {
  header: { transferId: string; fileIndex: number; chunkIndex: number; totalChunks: number };
  payload: Uint8Array;
} | null {
  if (buf.byteLength < 4) return null;
  const view = new DataView(buf);
  const headerLen = view.getUint32(0, false);
  if (headerLen === 0 || headerLen > 4096 || 4 + headerLen > buf.byteLength) return null;
  try {
    const headerText = new TextDecoder().decode(new Uint8Array(buf, 4, headerLen));
    const header = JSON.parse(headerText);
    if (typeof header.transferId !== 'string') return null;
    const payload = new Uint8Array(buf, 4 + headerLen);
    return {
      header: {
        transferId: header.transferId,
        fileIndex: Number(header.fileIndex) || 0,
        chunkIndex: Number(header.chunkIndex) || 0,
        totalChunks: Number(header.totalChunks) || 1,
      },
      payload,
    };
  } catch {
    return null;
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'transferx-file';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function sendBrowserNotification(title: string, body: string, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore in restricted iframes
    }
  }
}

function getOrCreateSessionSecret(key: string, generator: () => string): string {
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created = generator();
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return generator();
  }
}

function generateLocalPin(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function generateLocalPairToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function useTransferX() {
  const deviceIdRef = useRef<string>(getOrCreateDeviceId());
  const deviceInfoRef = useRef(detectDeviceInfo());

  const [settings, setSettingsState] = useState<AppSettings>(() => loadSettings());
  const settingsRef = useRef<AppSettings>(settings);

  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [selfDevice, setSelfDevice] = useState<SelfDevice>(() => ({
    id: deviceIdRef.current,
    name: settings.deviceName,
    os: deviceInfoRef.current.os,
    kind: deviceInfoRef.current.kind,
    browser: deviceInfoRef.current.browser,
    pin: getOrCreateSessionSecret('transferx.pin', generateLocalPin),
    pairToken: getOrCreateSessionSecret('transferx.pair_token', generateLocalPairToken),
    connectedAt: Date.now(),
    autoAccept: settings.receiveMode === 'auto',
  }));
  const selfDeviceRef = useRef<SelfDevice>(selfDevice);
  const [allDevices, setAllDevices] = useState<PeerDevice[]>([]);
  const [activeTransfers, setActiveTransfers] = useState<ActiveTransfer[]>([]);
  const [incomingOffers, setIncomingOffers] = useState<IncomingOffer[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pairedDevice, setPairedDevice] = useState<PeerDevice | null>(null);
  const [preparingStatus, setPreparingStatus] = useState<'idle' | 'zipping' | 'hashing'>('idle');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const unmountedRef = useRef(false);

  const outgoingRef = useRef<Map<string, OutgoingRuntime>>(new Map());
  const incomingRef = useRef<Map<string, IncomingRuntime>>(new Map());
  const activeTransfersRef = useRef<ActiveTransfer[]>([]);
  const pendingPairResolveRef = useRef<((device: PeerDevice | null) => void) | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    selfDeviceRef.current = selfDevice;
    try {
      sessionStorage.setItem('transferx.pin', selfDevice.pin);
      sessionStorage.setItem('transferx.pair_token', selfDevice.pairToken);
    } catch {
      // ignore storage restrictions
    }
  }, [selfDevice]);

  useEffect(() => {
    activeTransfersRef.current = activeTransfers;
  }, [activeTransfers]);

  // Apply light / dark theme cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const mode = settings.theme;
      const prefersDark =
        typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
    };
    apply();
    if (settings.theme === 'system' && typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  const pushToast = useCallback(
    (title: string, body?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = createClientId('toast');
      setToasts((prev) => [{ id, title, body, tone, createdAt: Date.now() }, ...prev.slice(0, 4)]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      const next = [entry, ...prev.filter((h) => h.id !== entry.id)].slice(0, 300);
      saveHistory(next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const sendWsJson = useCallback((payload: Record<string, unknown>): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  const updateActiveTransfer = useCallback(
    (id: string, updater: (t: ActiveTransfer) => ActiveTransfer) => {
      setActiveTransfers((prev) => prev.map((t) => (t.id === id ? updater(t) : t)));
    },
    []
  );

  const streamOutgoingFiles = useCallback(
    async (transferId: string) => {
      const runtime = outgoingRef.current.get(transferId);
      const ws = wsRef.current;
      if (!runtime || !ws || ws.readyState !== WebSocket.OPEN || runtime.started) return;

      runtime.started = true;
      runtime.lastTickTime = performance.now();
      runtime.lastTickBytes = 0;

      let sentTotalBytes = 0;

      updateActiveTransfer(transferId, (t) => ({
        ...t,
        status: 'transferring',
      }));

      try {
        for (let fi = 0; fi < runtime.files.length; fi++) {
          const file = runtime.files[fi];
          const meta = runtime.metas[fi];
          const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

          updateActiveTransfer(transferId, (t) => ({
            ...t,
            currentFileIndex: fi,
          }));

          for (let ci = 0; ci < totalChunks; ci++) {
            // Respect pause state cleanly
            while (runtime.paused && !runtime.cancelled) {
              await new Promise((r) => setTimeout(r, 120));
            }
            if (runtime.cancelled) return;

            const activeWs = wsRef.current;
            if (!activeWs || activeWs.readyState !== WebSocket.OPEN) {
              throw new Error('connection_lost');
            }

            // Backpressure guard
            while (activeWs.bufferedAmount > MAX_WS_BUFFERED && !runtime.cancelled) {
              await new Promise((r) => setTimeout(r, 25));
            }
            if (runtime.cancelled) return;

            const start = ci * CHUNK_SIZE;
            const end = Math.min(file.size, start + CHUNK_SIZE);
            const slice = file.size === 0 ? new Uint8Array(0) : new Uint8Array(await file.slice(start, end).arrayBuffer());

            const frame = encodeBinaryFrame(
              { transferId, fileIndex: fi, chunkIndex: ci, totalChunks },
              slice
            );
            activeWs.send(frame);

            sentTotalBytes += slice.byteLength;
            const now = performance.now();
            const dt = (now - runtime.lastTickTime) / 1000;

            if (dt >= 0.14 || (fi === runtime.files.length - 1 && ci === totalChunks - 1)) {
              const instSpeed = dt > 0 ? (sentTotalBytes - runtime.lastTickBytes) / dt : 0;
              runtime.smoothedSpeed =
                runtime.smoothedSpeed === 0 ? instSpeed : runtime.smoothedSpeed * 0.65 + instSpeed * 0.35;
              runtime.lastTickTime = now;
              runtime.lastTickBytes = sentTotalBytes;

              const current = activeTransfersRef.current.find((t) => t.id === transferId);
              const totalSize = current?.totalSize ?? sentTotalBytes;
              const remaining = Math.max(0, totalSize - sentTotalBytes);
              const eta = runtime.smoothedSpeed > 1 ? remaining / runtime.smoothedSpeed : null;

              updateActiveTransfer(transferId, (t) => ({
                ...t,
                transferredBytes: sentTotalBytes,
                speedBytesPerSec: runtime.smoothedSpeed,
                etaSeconds: eta,
              }));
            }

            // Yield briefly so UI remains buttery smooth on large files
            if (ci % 8 === 0) {
              await new Promise((r) => setTimeout(r, 0));
            }
          }

          sendWsJson({
            type: 'transfer:file-done',
            transferId,
            fileIndex: fi,
            sha256: meta.sha256,
          });
        }

        if (runtime.cancelled) return;

        sendWsJson({
          type: 'transfer:complete',
          transferId,
        });

        const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);
        updateActiveTransfer(transferId, (t) => ({
          ...t,
          status: 'completed',
          transferredBytes: t.totalSize,
          etaSeconds: 0,
          completedAt: Date.now(),
          verifiedCount: t.files.length,
        }));

        if (snapshot) {
          appendHistory({
            id: transferId,
            direction: 'sent',
            kind: snapshot.kind,
            peerName: snapshot.peerDevice.name,
            peerOs: snapshot.peerDevice.os,
            peerKind: snapshot.peerDevice.kind,
            fileNames: snapshot.files.map((f) => f.name),
            fileCount: snapshot.files.length,
            totalSize: snapshot.totalSize,
            status: 'completed',
            verified: snapshot.files.every((f) => Boolean(f.sha256)),
            compressed: snapshot.compressed,
            timestamp: Date.now(),
            sha256: snapshot.files[0]?.sha256,
            category: snapshot.files[0]
              ? classifyFile(snapshot.files[0].name, snapshot.files[0].mimeType)
              : 'other',
          });
          pushToast(
            settingsRef.current.language === 'en'
              ? 'Transfer completed'
              : settingsRef.current.language === 'wo'
              ? 'Yónne bi sotti na'
              : 'Transfert terminé',
            `${snapshot.peerDevice.name}`,
            'success'
          );
        }

        outgoingRef.current.delete(transferId);
      } catch {
        const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);
        updateActiveTransfer(transferId, (t) => ({
          ...t,
          status: 'failed',
          error: 'connection_lost',
        }));
        if (snapshot) {
          appendHistory({
            id: transferId,
            direction: 'sent',
            kind: snapshot.kind,
            peerName: snapshot.peerDevice.name,
            peerOs: snapshot.peerDevice.os,
            peerKind: snapshot.peerDevice.kind,
            fileNames: snapshot.files.map((f) => f.name),
            fileCount: snapshot.files.length,
            totalSize: snapshot.totalSize,
            status: 'failed',
            verified: false,
            compressed: snapshot.compressed,
            timestamp: Date.now(),
            category: snapshot.files[0]
              ? classifyFile(snapshot.files[0].name, snapshot.files[0].mimeType)
              : 'other',
          });
        }
        outgoingRef.current.delete(transferId);
      }
    },
    [appendHistory, pushToast, sendWsJson, updateActiveTransfer]
  );

  const acceptOffer = useCallback(
    (offer: IncomingOffer) => {
      setIncomingOffers((prev) => prev.filter((o) => o.transferId !== offer.transferId));

      if (offer.kind === 'text') {
        sendWsJson({ type: 'transfer:accept', transferId: offer.transferId });
        sendWsJson({ type: 'transfer:complete', transferId: offer.transferId, verified: true });

        const transfer: ActiveTransfer = {
          id: offer.transferId,
          direction: 'received',
          kind: 'text',
          peerDevice: offer.fromDevice,
          files: [],
          text: offer.text,
          totalSize: offer.totalSize,
          transferredBytes: offer.totalSize,
          currentFileIndex: 0,
          speedBytesPerSec: 0,
          etaSeconds: 0,
          status: 'completed',
          compressed: false,
          startedAt: Date.now(),
          completedAt: Date.now(),
          verifiedCount: 1,
          receivedBlobs: [],
        };
        setActiveTransfers((prev) => [transfer, ...prev]);

        appendHistory({
          id: offer.transferId,
          direction: 'received',
          kind: 'text',
          peerName: offer.fromDevice.name,
          peerOs: offer.fromDevice.os,
          peerKind: offer.fromDevice.kind,
          fileNames: [],
          fileCount: 0,
          textPreview: offer.text?.slice(0, 120),
          totalSize: offer.totalSize,
          status: 'completed',
          verified: true,
          compressed: false,
          timestamp: Date.now(),
          category: 'documents',
        });
        pushToast(
          settingsRef.current.language === 'en'
            ? 'Text received'
            : settingsRef.current.language === 'wo'
            ? 'Mbind mi ñëw na'
            : 'Texte / lien reçu',
          offer.fromDevice.name,
          'success'
        );
        return;
      }

      const runtime: IncomingRuntime = {
        chunksByFile: new Map(),
        receivedBytes: 0,
        fileMeta: offer.files,
        receivedBlobs: [],
        paused: false,
        cancelled: false,
        lastTickTime: performance.now(),
        lastTickBytes: 0,
        smoothedSpeed: 0,
      };
      incomingRef.current.set(offer.transferId, runtime);

      const transfer: ActiveTransfer = {
        id: offer.transferId,
        direction: 'received',
        kind: 'files',
        peerDevice: offer.fromDevice,
        files: offer.files,
        totalSize: offer.totalSize,
        transferredBytes: 0,
        currentFileIndex: 0,
        speedBytesPerSec: 0,
        etaSeconds: null,
        status: 'transferring',
        compressed: offer.compressed,
        startedAt: Date.now(),
        verifiedCount: 0,
        receivedBlobs: [],
      };
      setActiveTransfers((prev) => [transfer, ...prev]);
      sendWsJson({ type: 'transfer:accept', transferId: offer.transferId });
    },
    [appendHistory, pushToast, sendWsJson]
  );

  const declineOffer = useCallback(
    (offer: IncomingOffer) => {
      setIncomingOffers((prev) => prev.filter((o) => o.transferId !== offer.transferId));
      sendWsJson({ type: 'transfer:decline', transferId: offer.transferId });
      appendHistory({
        id: offer.transferId,
        direction: 'received',
        kind: offer.kind,
        peerName: offer.fromDevice.name,
        peerOs: offer.fromDevice.os,
        peerKind: offer.fromDevice.kind,
        fileNames: offer.files.map((f) => f.name),
        fileCount: offer.files.length,
        textPreview: offer.text?.slice(0, 100),
        totalSize: offer.totalSize,
        status: 'declined',
        verified: false,
        compressed: offer.compressed,
        timestamp: Date.now(),
        category: offer.files[0]
          ? classifyFile(offer.files[0].name, offer.files[0].mimeType)
          : 'other',
      });
    },
    [appendHistory, sendWsJson]
  );

  // WebSocket lifecycle with auto-reconnect
  useEffect(() => {
    unmountedRef.current = false;

    const connect = () => {
      if (unmountedRef.current) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      setConnectionState(reconnectAttemptRef.current === 0 ? 'connecting' : 'reconnecting');

      const ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) {
          ws.close();
          return;
        }
        reconnectAttemptRef.current = 0;
        setConnectionState('online');
        ws.send(
          JSON.stringify({
            type: 'device:register',
            id: deviceIdRef.current,
            name: settingsRef.current.deviceName,
            os: deviceInfoRef.current.os,
            kind: deviceInfoRef.current.kind,
            browser: deviceInfoRef.current.browser,
            autoAccept: settingsRef.current.receiveMode === 'auto',
            pin: selfDeviceRef.current.pin,
            pairToken: selfDeviceRef.current.pairToken,
          })
        );
      };

      ws.onmessage = async (event) => {
        if (event.data instanceof ArrayBuffer) {
          const decoded = decodeBinaryFrame(event.data);
          if (!decoded) return;
          const { header, payload } = decoded;
          const runtime = incomingRef.current.get(header.transferId);
          if (!runtime || runtime.cancelled) return;

          const existing = runtime.chunksByFile.get(header.fileIndex) ?? [];
          existing.push(new Uint8Array(payload));
          runtime.chunksByFile.set(header.fileIndex, existing);
          runtime.receivedBytes += payload.byteLength;

          const now = performance.now();
          const dt = (now - runtime.lastTickTime) / 1000;
          if (dt >= 0.14 || header.chunkIndex === header.totalChunks - 1) {
            const instSpeed = dt > 0 ? (runtime.receivedBytes - runtime.lastTickBytes) / dt : 0;
            runtime.smoothedSpeed =
              runtime.smoothedSpeed === 0 ? instSpeed : runtime.smoothedSpeed * 0.65 + instSpeed * 0.35;
            runtime.lastTickTime = now;
            runtime.lastTickBytes = runtime.receivedBytes;

            const current = activeTransfersRef.current.find((t) => t.id === header.transferId);
            const totalSize = current?.totalSize ?? runtime.receivedBytes;
            const remaining = Math.max(0, totalSize - runtime.receivedBytes);
            const eta = runtime.smoothedSpeed > 1 ? remaining / runtime.smoothedSpeed : null;

            updateActiveTransfer(header.transferId, (t) => ({
              ...t,
              currentFileIndex: header.fileIndex,
              transferredBytes: Math.min(totalSize, runtime.receivedBytes),
              speedBytesPerSec: runtime.smoothedSpeed,
              etaSeconds: eta,
            }));
          }
          return;
        }

        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        const type = typeof msg.type === 'string' ? msg.type : '';

        if (type === 'device:registered' && msg.self) {
          setSelfDevice(msg.self as SelfDevice);
          return;
        }

        if (type === 'devices:list' && Array.isArray(msg.devices)) {
          setAllDevices(msg.devices as PeerDevice[]);
          return;
        }

        if (type === 'pair:resolved') {
          const ok = Boolean(msg.ok);
          const resolved = ok ? (msg.device as PeerDevice) : null;
          if (resolved) setPairedDevice(resolved);
          if (pendingPairResolveRef.current) {
            pendingPairResolveRef.current(resolved);
            pendingPairResolveRef.current = null;
          }
          return;
        }

        if (type === 'transfer:offer') {
          const offer: IncomingOffer = {
            transferId: String(msg.transferId ?? ''),
            fromDevice: msg.fromDevice as PeerDevice,
            kind: msg.kind === 'text' ? 'text' : 'files',
            files: Array.isArray(msg.files) ? (msg.files as TransferFileMeta[]) : [],
            text: typeof msg.text === 'string' ? msg.text : undefined,
            totalSize: Number(msg.totalSize) || 0,
            compressed: Boolean(msg.compressed),
            createdAt: Number(msg.createdAt) || Date.now(),
          };

          const notifBody =
            offer.kind === 'text'
              ? `${offer.fromDevice.name} · Texte / Lien`
              : `${offer.fromDevice.name} · ${offer.files.length} fichier(s)`;
          sendBrowserNotification('TRANSFERX — Transfert entrant', notifBody, settingsRef.current.notificationsEnabled);

          if (settingsRef.current.receiveMode === 'auto') {
            acceptOffer(offer);
          } else {
            setIncomingOffers((prev) => {
              if (prev.some((o) => o.transferId === offer.transferId)) return prev;
              return [offer, ...prev];
            });
          }
          return;
        }

        if (type === 'transfer:accept') {
          const transferId = String(msg.transferId ?? '');
          const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);
          if (snapshot?.kind === 'text') {
            return;
          }
          void streamOutgoingFiles(transferId);
          return;
        }

        if (type === 'transfer:decline') {
          const transferId = String(msg.transferId ?? '');
          const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);
          outgoingRef.current.delete(transferId);
          updateActiveTransfer(transferId, (t) => ({
            ...t,
            status: 'declined',
            etaSeconds: null,
          }));
          if (snapshot) {
            appendHistory({
              id: transferId,
              direction: 'sent',
              kind: snapshot.kind,
              peerName: snapshot.peerDevice.name,
              peerOs: snapshot.peerDevice.os,
              peerKind: snapshot.peerDevice.kind,
              fileNames: snapshot.files.map((f) => f.name),
              fileCount: snapshot.files.length,
              textPreview: snapshot.text?.slice(0, 100),
              totalSize: snapshot.totalSize,
              status: 'declined',
              verified: false,
              compressed: snapshot.compressed,
              timestamp: Date.now(),
              category: snapshot.files[0]
                ? classifyFile(snapshot.files[0].name, snapshot.files[0].mimeType)
                : 'other',
            });
          }
          pushToast(
            settingsRef.current.language === 'en'
              ? 'Transfer declined'
              : settingsRef.current.language === 'wo'
              ? 'Bañ nañu yónne bi'
              : 'Transfert refusé',
            snapshot?.peerDevice.name,
            'warning'
          );
          return;
        }

        if (type === 'transfer:pause') {
          const transferId = String(msg.transferId ?? '');
          const out = outgoingRef.current.get(transferId);
          if (out) out.paused = true;
          const inc = incomingRef.current.get(transferId);
          if (inc) inc.paused = true;
          updateActiveTransfer(transferId, (t) => ({ ...t, status: 'paused', speedBytesPerSec: 0 }));
          return;
        }

        if (type === 'transfer:resume') {
          const transferId = String(msg.transferId ?? '');
          const out = outgoingRef.current.get(transferId);
          if (out) {
            out.paused = false;
            out.lastTickTime = performance.now();
          }
          const inc = incomingRef.current.get(transferId);
          if (inc) {
            inc.paused = false;
            inc.lastTickTime = performance.now();
          }
          updateActiveTransfer(transferId, (t) => ({ ...t, status: 'transferring' }));
          return;
        }

        if (type === 'transfer:cancel' || type === 'transfer:peer-disconnected') {
          const transferId = String(msg.transferId ?? '');
          const out = outgoingRef.current.get(transferId);
          if (out) {
            out.cancelled = true;
            outgoingRef.current.delete(transferId);
          }
          const inc = incomingRef.current.get(transferId);
          if (inc) {
            inc.cancelled = true;
            incomingRef.current.delete(transferId);
          }
          const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);
          const status = type === 'transfer:cancel' ? 'cancelled' : 'failed';
          updateActiveTransfer(transferId, (t) => ({
            ...t,
            status,
            speedBytesPerSec: 0,
            etaSeconds: null,
          }));
          setIncomingOffers((prev) => prev.filter((o) => o.transferId !== transferId));
          if (snapshot && snapshot.status !== 'completed') {
            appendHistory({
              id: transferId,
              direction: snapshot.direction,
              kind: snapshot.kind,
              peerName: snapshot.peerDevice.name,
              peerOs: snapshot.peerDevice.os,
              peerKind: snapshot.peerDevice.kind,
              fileNames: snapshot.files.map((f) => f.name),
              fileCount: snapshot.files.length,
              totalSize: snapshot.totalSize,
              status,
              verified: false,
              compressed: snapshot.compressed,
              timestamp: Date.now(),
              category: snapshot.files[0]
                ? classifyFile(snapshot.files[0].name, snapshot.files[0].mimeType)
                : 'other',
            });
          }
          return;
        }

        if (type === 'transfer:file-done') {
          const transferId = String(msg.transferId ?? '');
          const fileIndex = Number(msg.fileIndex) || 0;
          const expectedHash = typeof msg.sha256 === 'string' ? msg.sha256 : '';
          const runtime = incomingRef.current.get(transferId);
          if (!runtime) return;

          const meta = runtime.fileMeta[fileIndex];
          if (!meta) return;

          const chunks = runtime.chunksByFile.get(fileIndex) ?? [];
          const blob = new Blob(chunks as BlobPart[], {
            type: meta.mimeType || 'application/octet-stream',
          });
          runtime.chunksByFile.delete(fileIndex);

          const actualHash = await computeSha256(blob);
          const verified = !expectedHash || expectedHash === actualHash;
          const url = URL.createObjectURL(blob);

          const receivedItem: ReceivedFileBlob = {
            index: fileIndex,
            name: meta.name,
            relativePath: meta.relativePath,
            size: blob.size,
            mimeType: meta.mimeType,
            sha256Expected: expectedHash || meta.sha256,
            sha256Actual: actualHash,
            verified,
            blob,
            url,
          };
          runtime.receivedBlobs.push(receivedItem);

          if (settingsRef.current.autoDownload) {
            triggerBlobDownload(blob, meta.name);
          }

          updateActiveTransfer(transferId, (t) => ({
            ...t,
            receivedBlobs: [...t.receivedBlobs, receivedItem],
            verifiedCount: t.verifiedCount + (verified ? 1 : 0),
          }));
          return;
        }

        if (type === 'transfer:complete') {
          const transferId = String(msg.transferId ?? '');
          const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);

          if (snapshot?.kind === 'text' && snapshot.direction === 'sent') {
            updateActiveTransfer(transferId, (t) => ({
              ...t,
              status: 'completed',
              transferredBytes: t.totalSize,
              etaSeconds: 0,
              completedAt: Date.now(),
              verifiedCount: 1,
            }));
            appendHistory({
              id: transferId,
              direction: 'sent',
              kind: 'text',
              peerName: snapshot.peerDevice.name,
              peerOs: snapshot.peerDevice.os,
              peerKind: snapshot.peerDevice.kind,
              fileNames: [],
              fileCount: 0,
              textPreview: snapshot.text?.slice(0, 120),
              totalSize: snapshot.totalSize,
              status: 'completed',
              verified: true,
              compressed: false,
              timestamp: Date.now(),
              category: 'documents',
            });
            return;
          }

          const inc = incomingRef.current.get(transferId);
          if (inc) {
            const allVerified = inc.receivedBlobs.every((b) => b.verified);
            updateActiveTransfer(transferId, (t) => ({
              ...t,
              status: 'completed',
              transferredBytes: t.totalSize,
              speedBytesPerSec: 0,
              etaSeconds: 0,
              completedAt: Date.now(),
            }));

            if (snapshot) {
              appendHistory({
                id: transferId,
                direction: 'received',
                kind: 'files',
                peerName: snapshot.peerDevice.name,
                peerOs: snapshot.peerDevice.os,
                peerKind: snapshot.peerDevice.kind,
                fileNames: snapshot.files.map((f) => f.name),
                fileCount: snapshot.files.length,
                totalSize: snapshot.totalSize,
                status: 'completed',
                verified: allVerified,
                compressed: snapshot.compressed,
                timestamp: Date.now(),
                sha256: inc.receivedBlobs[0]?.sha256Actual,
                category: snapshot.files[0]
                  ? classifyFile(snapshot.files[0].name, snapshot.files[0].mimeType)
                  : 'other',
              });
              pushToast(
                settingsRef.current.language === 'en'
                  ? 'Files received'
                  : settingsRef.current.language === 'wo'
                  ? 'Dossiye yi ñëw nañu'
                  : 'Fichiers reçus',
                `${snapshot.files.length} · ${snapshot.peerDevice.name}`,
                allVerified ? 'success' : 'warning'
              );
            }
            incomingRef.current.delete(transferId);
          }
          return;
        }
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
        setConnectionState('reconnecting');
        const delay = Math.min(8000, 800 * Math.pow(1.6, reconnectAttemptRef.current));
        reconnectAttemptRef.current++;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose handles reconnect
      };
    };

    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [acceptOffer, appendHistory, pushToast, streamOutgoingFiles, updateActiveTransfer]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettingsState((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next);
        if (patch.deviceName !== undefined || patch.receiveMode !== undefined) {
          sendWsJson({
            type: 'device:update',
            name: next.deviceName,
            autoAccept: next.receiveMode === 'auto',
          });
        }
        return next;
      });
    },
    [sendWsJson]
  );

  const rotatePin = useCallback(() => {
    const nextPin = generateLocalPin();
    const nextToken = generateLocalPairToken();
    setSelfDevice((prev) => ({
      ...prev,
      pin: nextPin,
      pairToken: nextToken,
    }));
    sendWsJson({ type: 'device:rotate-pin' });
  }, [sendWsJson]);

  const refreshDevices = useCallback(() => {
    sendWsJson({ type: 'devices:refresh' });
  }, [sendWsJson]);

  const resolvePeer = useCallback(
    (input: { pin?: string; token?: string }): Promise<PeerDevice | null> => {
      return new Promise((resolve) => {
        pendingPairResolveRef.current = resolve;
        const sent = sendWsJson({
          type: 'pair:resolve',
          pin: input.pin,
          token: input.token,
        });
        if (!sent) {
          pendingPairResolveRef.current = null;
          resolve(null);
          return;
        }
        window.setTimeout(() => {
          if (pendingPairResolveRef.current === resolve) {
            pendingPairResolveRef.current = null;
            resolve(null);
          }
        }, 4000);
      });
    },
    [sendWsJson]
  );

  const sendFilesToPeers = useCallback(
    async (
      selectedFiles: SelectedLocalFile[],
      targetPeers: PeerDevice[],
      compressZip: boolean
    ): Promise<boolean> => {
      if (selectedFiles.length === 0 || targetPeers.length === 0) return false;

      let uploadFiles: File[] = [];
      let relativePaths: string[] = [];

      try {
        if (compressZip) {
          setPreparingStatus('zipping');
          const zip = new JSZip();
          for (const item of selectedFiles) {
            zip.file(item.relativePath || item.name, item.file);
          }
          const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
          const stamp = new Date().toISOString().slice(0, 16).replace(':', '-').replace('T', '_');
          const zipName = `TRANSFERX_${stamp}.zip`;
          uploadFiles = [new File([zipBlob], zipName, { type: 'application/zip' })];
          relativePaths = [zipName];
        } else {
          uploadFiles = selectedFiles.map((s) => s.file);
          relativePaths = selectedFiles.map((s) => s.relativePath || s.name);
        }

        setPreparingStatus('hashing');
        const metas: TransferFileMeta[] = [];
        for (let i = 0; i < uploadFiles.length; i++) {
          const f = uploadFiles[i];
          const sha256 = await computeSha256(f);
          metas.push({
            index: i,
            name: f.name,
            relativePath: relativePaths[i] || f.name,
            size: f.size,
            mimeType: f.type || 'application/octet-stream',
            sha256,
          });
        }
        const totalSize = metas.reduce((acc, m) => acc + m.size, 0);

        for (const peer of targetPeers) {
          const transferId = createClientId('tx');
          outgoingRef.current.set(transferId, {
            files: uploadFiles,
            metas,
            paused: false,
            cancelled: false,
            started: false,
            lastTickTime: performance.now(),
            lastTickBytes: 0,
            smoothedSpeed: 0,
          });

          const transfer: ActiveTransfer = {
            id: transferId,
            direction: 'sent',
            kind: 'files',
            peerDevice: peer,
            files: metas,
            totalSize,
            transferredBytes: 0,
            currentFileIndex: 0,
            speedBytesPerSec: 0,
            etaSeconds: null,
            status: 'waiting',
            compressed: compressZip,
            startedAt: Date.now(),
            verifiedCount: 0,
            receivedBlobs: [],
          };
          setActiveTransfers((prev) => [transfer, ...prev]);

          sendWsJson({
            type: 'transfer:offer',
            transferId,
            toId: peer.id,
            kind: 'files',
            files: metas,
            compressed: compressZip,
          });
        }

        setPreparingStatus('idle');
        return true;
      } catch {
        setPreparingStatus('idle');
        pushToast('Erreur lors de la préparation des fichiers', undefined, 'error');
        return false;
      }
    },
    [pushToast, sendWsJson]
  );

  const sendTextToPeers = useCallback(
    (text: string, targetPeers: PeerDevice[]): boolean => {
      const cleaned = text.trim();
      if (!cleaned || targetPeers.length === 0) return false;
      const size = new TextEncoder().encode(cleaned).byteLength;

      for (const peer of targetPeers) {
        const transferId = createClientId('txt');
        const transfer: ActiveTransfer = {
          id: transferId,
          direction: 'sent',
          kind: 'text',
          peerDevice: peer,
          files: [],
          text: cleaned,
          totalSize: size,
          transferredBytes: 0,
          currentFileIndex: 0,
          speedBytesPerSec: 0,
          etaSeconds: null,
          status: 'waiting',
          compressed: false,
          startedAt: Date.now(),
          verifiedCount: 0,
          receivedBlobs: [],
        };
        setActiveTransfers((prev) => [transfer, ...prev]);

        sendWsJson({
          type: 'transfer:offer',
          transferId,
          toId: peer.id,
          kind: 'text',
          text: cleaned,
        });
      }
      return true;
    },
    [sendWsJson]
  );

  const pauseTransfer = useCallback(
    (transferId: string) => {
      const out = outgoingRef.current.get(transferId);
      if (out) out.paused = true;
      const inc = incomingRef.current.get(transferId);
      if (inc) inc.paused = true;
      updateActiveTransfer(transferId, (t) => ({ ...t, status: 'paused', speedBytesPerSec: 0 }));
      sendWsJson({ type: 'transfer:pause', transferId });
    },
    [sendWsJson, updateActiveTransfer]
  );

  const resumeTransfer = useCallback(
    (transferId: string) => {
      const out = outgoingRef.current.get(transferId);
      if (out) {
        out.paused = false;
        out.lastTickTime = performance.now();
      }
      const inc = incomingRef.current.get(transferId);
      if (inc) {
        inc.paused = false;
        inc.lastTickTime = performance.now();
      }
      updateActiveTransfer(transferId, (t) => ({ ...t, status: 'transferring' }));
      sendWsJson({ type: 'transfer:resume', transferId });
    },
    [sendWsJson, updateActiveTransfer]
  );

  const cancelTransfer = useCallback(
    (transferId: string) => {
      const out = outgoingRef.current.get(transferId);
      if (out) {
        out.cancelled = true;
        outgoingRef.current.delete(transferId);
      }
      const inc = incomingRef.current.get(transferId);
      if (inc) {
        inc.cancelled = true;
        incomingRef.current.delete(transferId);
      }
      const snapshot = activeTransfersRef.current.find((t) => t.id === transferId);
      updateActiveTransfer(transferId, (t) => ({
        ...t,
        status: 'cancelled',
        speedBytesPerSec: 0,
        etaSeconds: null,
      }));
      sendWsJson({ type: 'transfer:cancel', transferId });

      if (snapshot && snapshot.status !== 'completed') {
        appendHistory({
          id: transferId,
          direction: snapshot.direction,
          kind: snapshot.kind,
          peerName: snapshot.peerDevice.name,
          peerOs: snapshot.peerDevice.os,
          peerKind: snapshot.peerDevice.kind,
          fileNames: snapshot.files.map((f) => f.name),
          fileCount: snapshot.files.length,
          totalSize: snapshot.totalSize,
          status: 'cancelled',
          verified: false,
          compressed: snapshot.compressed,
          timestamp: Date.now(),
          category: snapshot.files[0]
            ? classifyFile(snapshot.files[0].name, snapshot.files[0].mimeType)
            : 'other',
        });
      }
    },
    [appendHistory, sendWsJson, updateActiveTransfer]
  );

  const clearFinishedTransfers = useCallback(() => {
    setActiveTransfers((prev) => {
      for (const t of prev) {
        if (t.status === 'completed' || t.status === 'cancelled' || t.status === 'declined' || t.status === 'failed') {
          for (const b of t.receivedBlobs) {
            URL.revokeObjectURL(b.url);
          }
        }
      }
      return prev.filter(
        (t) => t.status === 'waiting' || t.status === 'transferring' || t.status === 'paused'
      );
    });
  }, []);

  const nearbyPeers = useMemo(() => {
    const myId = selfDevice?.id ?? deviceIdRef.current;
    return allDevices.filter((d) => d.id !== myId);
  }, [allDevices, selfDevice]);

  return {
    connectionState,
    selfDevice,
    nearbyPeers,
    settings,
    updateSettings,
    history,
    clearHistory,
    activeTransfers,
    incomingOffers,
    acceptOffer,
    declineOffer,
    sendFilesToPeers,
    sendTextToPeers,
    pauseTransfer,
    resumeTransfer,
    cancelTransfer,
    clearFinishedTransfers,
    rotatePin,
    refreshDevices,
    resolvePeer,
    pairedDevice,
    setPairedDevice,
    preparingStatus,
    toasts,
    pushToast,
    dismissToast,
  };
}
