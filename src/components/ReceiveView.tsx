import { useMemo, useState } from 'react';
import * as QRCodeLib from 'qrcode';
import {
  Camera,
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type {
  ActiveTransfer,
  AppSettings,
  PeerDevice,
  PreviewTarget,
  SelfDevice,
} from '../types';
import { ActiveTransferPanel } from './ActiveTransferPanel';

interface QrMatrix {
  size: number;
  get: (row: number, col: number) => number | boolean;
}

type QrCreateFn = (text: string, opts?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' }) => {
  modules: QrMatrix;
};

function resolveQrCreate(): QrCreateFn | null {
  const ns = QRCodeLib as unknown as {
    create?: QrCreateFn;
    default?: { create?: QrCreateFn };
  };
  if (typeof ns.create === 'function') return ns.create;
  if (ns.default && typeof ns.default.create === 'function') return ns.default.create;
  return null;
}

function buildQrSvgPath(value: string): { path: string; size: number; margin: number } | null {
  const createFn = resolveQrCreate();
  if (!createFn || !value) return null;
  try {
    const qr = createFn(value, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const margin = 2;
    const segments: string[] = [];

    for (let r = 0; r < size; r++) {
      let c = 0;
      while (c < size) {
        if (qr.modules.get(r, c)) {
          const start = c;
          while (c < size && qr.modules.get(r, c)) c++;
          const runLen = c - start;
          segments.push(`M${start + margin},${r + margin}h${runLen}v1h-${runLen}z`);
        } else {
          c++;
        }
      }
    }

    return { path: segments.join(''), size: size + margin * 2, margin };
  } catch {
    return null;
  }
}

interface ReceiveViewProps {
  t: TranslationStrings;
  selfDevice: SelfDevice;
  connectionState: 'connecting' | 'online' | 'reconnecting' | 'offline';
  settings: AppSettings;
  activeTransfers: ActiveTransfer[];
  onRotatePin: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenScanner: () => void;
  onResolvePin: (pin: string) => Promise<PeerDevice | null>;
  onPeerConnected: (peer: PeerDevice) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onClearDone: () => void;
  onPreview: (target: PreviewTarget) => void;
}

export function ReceiveView({
  t,
  selfDevice,
  connectionState,
  settings,
  activeTransfers,
  onRotatePin,
  onUpdateSettings,
  onOpenScanner,
  onResolvePin,
  onPeerConnected,
  onPause,
  onResume,
  onCancel,
  onClearDone,
  onPreview,
}: ReceiveViewProps) {
  const [copiedPin, setCopiedPin] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [manualPin, setManualPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const pairUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '/';
    return `${base}?pair=${encodeURIComponent(selfDevice.pin)}&token=${encodeURIComponent(selfDevice.pairToken)}`;
  }, [selfDevice.pin, selfDevice.pairToken]);

  const qrSvg = useMemo(() => buildQrSvgPath(pairUrl), [pairUrl]);

  const handleCopyPin = () => {
    navigator.clipboard?.writeText(selfDevice.pin).catch(() => {});
    setCopiedPin(true);
    window.setTimeout(() => setCopiedPin(false), 1800);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(pairUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const cleaned = manualPin.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      setPinError(t.receive.pinError);
      return;
    }
    setLookingUp(true);
    const peer = await onResolvePin(cleaned);
    setLookingUp(false);
    if (peer) {
      setManualPin('');
      onPeerConnected(peer);
    } else {
      setPinError(t.receive.pinError);
    }
  };

  const pinDisplay = `${selfDevice.pin.slice(0, 3)} ${selfDevice.pin.slice(3)}`;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
          {t.receive.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.receive.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        {/* QR Code Card — pure synchronous SVG, zero canvas/data-URI/CSP dependency */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-7">
          <div className="shrink-0 p-3 rounded-2xl bg-white border border-slate-200 shadow-sm">
            {qrSvg ? (
              <svg
                viewBox={`0 0 ${qrSvg.size} ${qrSvg.size}`}
                width="208"
                height="208"
                role="img"
                aria-label={t.receive.qrTitle}
                shapeRendering="crispEdges"
                className="w-48 h-48 sm:w-52 sm:h-52 block rounded-lg bg-white"
              >
                <rect width={qrSvg.size} height={qrSvg.size} fill="#ffffff" />
                <path d={qrSvg.path} fill="#0f172a" />
              </svg>
            ) : (
              <div className="w-48 h-48 sm:w-52 sm:h-52 rounded-lg bg-slate-100 flex items-center justify-center p-4 text-center">
                <span className="font-mono text-2xl font-bold text-slate-900 tracking-[0.14em] tabular-nums">
                  {pinDisplay}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-4 text-center sm:text-left">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
                {t.receive.qrTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {t.receive.qrHint}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.receive.pinLabel}
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-2.5">
                <span className="font-mono text-3xl font-bold tracking-[0.14em] text-blue-600 dark:text-blue-400 tabular-nums">
                  {pinDisplay}
                </span>
                <button
                  type="button"
                  onClick={handleCopyPin}
                  aria-label={t.common.copy}
                  title={t.common.copy}
                  className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  {copiedPin ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              {connectionState !== 'online' && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  {t.common.reconnecting}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={onRotatePin}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.receive.rotatePin}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedLink ? t.common.copied : t.receive.copyLink}
              </button>
            </div>
          </div>
        </div>

        {/* Manual PIN & Auto-Accept controls */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-display flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              {t.receive.manualPinTitle}
            </h2>
            <form onSubmit={handleLookup} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={manualPin}
                  onChange={(e) => {
                    setManualPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setPinError(null);
                  }}
                  placeholder={t.receive.manualPinPlaceholder}
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tracking-[0.2em] tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
                <button
                  type="submit"
                  disabled={lookingUp || manualPin.length !== 6}
                  className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  {t.receive.connectBtn}
                </button>
              </div>
              {pinError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{pinError}</p>
              )}
            </form>

            <button
              type="button"
              onClick={onOpenScanner}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Camera className="w-4 h-4" />
              {t.receive.scanQrBtn}
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {t.receive.autoAcceptLabel}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {settings.receiveMode === 'auto'
                    ? t.receive.autoAcceptOn
                    : t.receive.autoAcceptOff}
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.receiveMode === 'auto'}
                onChange={(e) =>
                  onUpdateSettings({ receiveMode: e.target.checked ? 'auto' : 'manual' })
                }
                className="w-4 h-4 mt-0.5 rounded accent-blue-600 shrink-0"
              />
            </label>
            <div className="flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.receive.waitingHint}</span>
            </div>
          </div>
        </div>
      </div>

      {activeTransfers.length > 0 && (
        <ActiveTransferPanel
          transfers={activeTransfers}
          onPause={onPause}
          onResume={onResume}
          onCancel={onCancel}
          onClearDone={onClearDone}
          onPreview={onPreview}
          t={t}
        />
      )}
    </div>
  );
}
