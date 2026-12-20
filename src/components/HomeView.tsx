import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  Lock,
  QrCode,
  Radar,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type {
  ActiveTransfer,
  AppRoute,
  HistoryEntry,
  PeerDevice,
  PreviewTarget,
  SelfDevice,
} from '../types';
import { formatBytes, getOsLabel } from '../utils/format';
import { computeTransferStats } from '../utils/storage';
import { ActiveTransferPanel } from './ActiveTransferPanel';
import { DevicePlatformAvatar } from './DeviceIcon';

interface HomeViewProps {
  t: TranslationStrings;
  selfDevice: SelfDevice | null;
  nearbyPeers: PeerDevice[];
  history: HistoryEntry[];
  activeTransfers: ActiveTransfer[];
  onNavigate: (route: AppRoute) => void;
  onQuickSendToPeer: (peer: PeerDevice) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onClearDone: () => void;
  onPreview: (target: PreviewTarget) => void;
}

export function HomeView({
  t,
  selfDevice,
  nearbyPeers,
  history,
  activeTransfers,
  onNavigate,
  onQuickSendToPeer,
  onPause,
  onResume,
  onCancel,
  onClearDone,
  onPreview,
}: HomeViewProps) {
  const stats = computeTransferStats(history);

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <section className="space-y-3 max-w-3xl">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>{t.home.securityStrip}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15] [text-wrap:balance] font-display">
          {t.home.headline}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          {t.home.subtitle}
        </p>
      </section>

      {/* Two primary hero actions requested in the brief */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <button
          type="button"
          onClick={() => onNavigate('send')}
          className="group text-left rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-600 hover:to-violet-700 text-white p-7 transition-all duration-200 flex flex-col justify-between min-h-[196px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090D16] active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
              <ArrowUpFromLine className="w-6 h-6 text-white" />
            </div>
            <ArrowRight className="w-5 h-5 text-white/70 group-hover:translate-x-1 transition-transform" />
          </div>
          <div className="mt-6 space-y-1.5">
            <h2 className="text-xl font-bold tracking-tight font-display">
              {t.home.sendActionTitle}
            </h2>
            <p className="text-sm text-blue-100 leading-relaxed">
              {t.home.sendActionDesc}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('receive')}
          className="group text-left rounded-2xl bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-[#161F33] border border-slate-200 dark:border-slate-800 p-7 transition-all duration-200 flex flex-col justify-between min-h-[196px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#090D16] active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-violet-600/10 dark:bg-violet-500/15 flex items-center justify-center">
              <ArrowDownToLine className="w-6 h-6 text-violet-600 dark:text-violet-400" />
            </div>
            {selfDevice && (
              <span className="font-mono text-sm font-semibold tracking-[0.18em] text-violet-700 dark:text-violet-300 tabular-nums">
                {selfDevice.pin}
              </span>
            )}
          </div>
          <div className="mt-6 space-y-1.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
              {t.home.receiveActionTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.home.receiveActionDesc}
            </p>
          </div>
        </button>
      </section>

      {/* Active Transfers (appears immediately when a transfer is running or just finished) */}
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

      {/* Full-width 4-column local activity strip */}
      <section aria-label={t.home.statsTitle}>
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#111827] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.home.statTransferred}
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
              {formatBytes(stats.totalBytes)}
            </p>
          </div>
          <div className="p-5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.home.statCompleted}
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
              {stats.completedCount}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.home.statVerified}
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              {stats.verifiedCount}
            </p>
          </div>
          <div className="p-5 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.home.statDevices}
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400 font-mono tabular-nums">
              {nearbyPeers.length}
            </p>
          </div>
        </div>
      </section>

      {/* Nearby Devices Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-display">
            {t.home.nearbyTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('nearby')}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            {t.home.seeAll}
          </button>
        </div>

        {nearbyPeers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#111827]/60 px-6 py-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-500 dark:text-slate-400">
              <Radar className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.home.noPeersTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.home.noPeersDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('receive')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              {t.home.receiveActionTitle}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {nearbyPeers.slice(0, 6).map((peer) => (
              <button
                key={peer.id}
                type="button"
                onClick={() => onQuickSendToPeer(peer)}
                className="flex items-center gap-3.5 p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors text-left"
              >
                <DevicePlatformAvatar kind={peer.kind} os={peer.os} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {peer.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {getOsLabel(peer.os)} · {peer.browser}
                  </p>
                </div>
                <ArrowUpFromLine className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
