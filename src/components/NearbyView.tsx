import { ArrowUpFromLine, QrCode, RefreshCw } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { PeerDevice, SelfDevice } from '../types';
import { getOsLabel } from '../utils/format';
import { DeviceIcon, DevicePlatformAvatar } from './DeviceIcon';

interface NearbyViewProps {
  t: TranslationStrings;
  selfDevice: SelfDevice | null;
  nearbyPeers: PeerDevice[];
  onRefresh: () => void;
  onSendToPeer: (peer: PeerDevice) => void;
  onOpenScanner: () => void;
}

export function NearbyView({
  t,
  selfDevice,
  nearbyPeers,
  onRefresh,
  onSendToPeer,
  onOpenScanner,
}: NearbyViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
            {t.nearby.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.nearby.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5" />
            {t.nearby.scanQr}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.nearby.scanAgain}
          </button>
        </div>
      </div>

      {/* Live Radar Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center justify-center min-h-[320px] relative overflow-hidden">
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Concentric rings */}
            <div className="absolute inset-0 rounded-full border border-slate-200 dark:border-slate-800" />
            <div className="absolute inset-8 rounded-full border border-slate-200 dark:border-slate-800" />
            <div className="absolute inset-16 rounded-full border border-slate-200 dark:border-slate-800" />
            {/* Animated pulse ring */}
            <div className="absolute inset-0 rounded-full border border-blue-500/40 animate-radar-ring pointer-events-none" />
            {/* Sweep wedge */}
            <div
              className="absolute inset-0 rounded-full animate-radar-sweep pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(37, 99, 235, 0.16) 0deg, rgba(124, 58, 237, 0.04) 48deg, transparent 70deg)',
              }}
            />

            {/* Plotted real connected devices */}
            {nearbyPeers.slice(0, 6).map((peer, idx) => {
              const angle = (idx / Math.max(1, Math.min(6, nearbyPeers.length))) * Math.PI * 2 - Math.PI / 2;
              const radius = idx % 2 === 0 ? 84 : 104;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              return (
                <button
                  key={peer.id}
                  type="button"
                  onClick={() => onSendToPeer(peer)}
                  title={peer.name}
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                  className="absolute w-11 h-11 rounded-full bg-white dark:bg-[#161F33] border-2 border-blue-600 text-blue-600 dark:text-blue-400 shadow-md flex items-center justify-center hover:scale-110 transition-transform z-10"
                >
                  <DeviceIcon kind={peer.kind} className="w-4.5 h-4.5" />
                </button>
              );
            })}

            {/* Center: Current device */}
            <div className="relative z-10 w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg flex items-center justify-center">
              <DeviceIcon kind={selfDevice?.kind ?? 'desktop'} className="w-6 h-6" />
            </div>
          </div>

          <div className="mt-4 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {selfDevice?.name ?? t.common.thisDevice}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {nearbyPeers.length}{' '}
              {nearbyPeers.length === 1 ? t.common.deviceSingular : t.common.devicesCount}
            </p>
          </div>
        </div>

        {/* Discovered Devices List */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <h2 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
            {t.nearby.radarStatus}
          </h2>

          {nearbyPeers.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 space-y-2.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.nearby.emptyTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                {t.nearby.emptyDesc}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {nearbyPeers.map((peer) => (
                <li
                  key={peer.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <DevicePlatformAvatar kind={peer.kind} os={peer.os} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {peer.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {getOsLabel(peer.os)} · {peer.browser} · PIN{' '}
                        <span className="font-mono tabular-nums">{peer.pin}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSendToPeer(peer)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors shrink-0 whitespace-nowrap"
                  >
                    <ArrowUpFromLine className="w-3.5 h-3.5" />
                    {t.nearby.sendToDevice}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
