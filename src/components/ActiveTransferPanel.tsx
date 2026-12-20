import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { TranslationStrings } from '../i18n/translations';
import type { ActiveTransfer, PreviewTarget } from '../types';
import { formatBytes, formatEta, formatSpeed, safeExternalUrl } from '../utils/format';
import { triggerBlobDownload } from '../hooks/useTransferX';
import { DevicePlatformAvatar } from './DeviceIcon';

interface ActiveTransferPanelProps {
  transfers: ActiveTransfer[];
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onClearDone: () => void;
  onPreview: (target: PreviewTarget) => void;
  t: TranslationStrings;
}

export function ActiveTransferPanel({
  transfers,
  onPause,
  onResume,
  onCancel,
  onClearDone,
  onPreview,
  t,
}: ActiveTransferPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (transfers.length === 0) return null;

  const hasFinished = transfers.some(
    (tr) => tr.status === 'completed' || tr.status === 'cancelled' || tr.status === 'declined' || tr.status === 'failed'
  );

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <section className="space-y-3" aria-label={t.transfer.activeTitle}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-display">
          {t.transfer.activeTitle}
          <span className="ml-2 text-xs font-mono font-normal text-slate-500 tabular-nums">
            {transfers.length}
          </span>
        </h2>
        {hasFinished && (
          <button
            type="button"
            onClick={onClearDone}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap"
          >
            {t.transfer.clearDone}
          </button>
        )}
      </div>

      <div className="space-y-3">
        {transfers.map((tr) => {
          const pct =
            tr.totalSize > 0
              ? Math.min(100, Math.round((tr.transferredBytes / tr.totalSize) * 100))
              : tr.status === 'completed'
              ? 100
              : 0;
          const isRunning = tr.status === 'transferring';
          const isPaused = tr.status === 'paused';
          const isDone = tr.status === 'completed';
          const isWaiting = tr.status === 'waiting';
          const isActive = isRunning || isPaused || isWaiting;

          const currentFile = tr.files[tr.currentFileIndex];
          const primaryTitle =
            tr.kind === 'text'
              ? tr.direction === 'sent'
                ? 'Texte / lien envoyé'
                : 'Texte / lien reçu'
              : tr.files.length === 1
              ? tr.files[0].name
              : currentFile
              ? `${currentFile.name} (+${tr.files.length - 1})`
              : `${tr.files.length} ${t.transfer.filesCount}`;

          const statusLabel =
            tr.status === 'waiting'
              ? t.transfer.waitingApproval
              : tr.status === 'transferring'
              ? t.transfer.transferring
              : tr.status === 'paused'
              ? t.transfer.paused
              : tr.status === 'completed'
              ? t.transfer.completed
              : tr.status === 'declined'
              ? t.transfer.declined
              : tr.status === 'cancelled'
              ? t.transfer.cancelled
              : t.transfer.failed;

          const linkUrl = tr.kind === 'text' && tr.text ? safeExternalUrl(tr.text) : null;
          const allVerified =
            tr.kind === 'files' &&
            isDone &&
            (tr.direction === 'sent'
              ? tr.files.every((f) => Boolean(f.sha256))
              : tr.receivedBlobs.length > 0 && tr.receivedBlobs.every((b) => b.verified));

          return (
            <div
              key={tr.id}
              className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <DevicePlatformAvatar
                    kind={tr.peerDevice.kind}
                    os={tr.peerDevice.os}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {primaryTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tr.direction === 'sent' ? '→ ' : '← '}
                      {tr.peerDevice.name}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span
                        className={
                          isDone
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : tr.status === 'failed' || tr.status === 'declined' || tr.status === 'cancelled'
                            ? 'text-rose-600 dark:text-rose-400 font-medium'
                            : isPaused
                            ? 'text-amber-600 dark:text-amber-400 font-medium'
                            : 'text-blue-600 dark:text-blue-400 font-medium'
                        }
                      >
                        {statusLabel}
                      </span>
                    </p>
                  </div>
                </div>

                {isActive && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isRunning && tr.kind === 'files' && (
                      <button
                        type="button"
                        onClick={() => onPause(tr.id)}
                        title={t.common.pause}
                        aria-label={t.common.pause}
                        className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Pause className="w-4 h-4" />
                      </button>
                    )}
                    {isPaused && tr.kind === 'files' && (
                      <button
                        type="button"
                        onClick={() => onResume(tr.id)}
                        title={t.common.resume}
                        aria-label={t.common.resume}
                        className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCancel(tr.id)}
                      title={t.common.cancel}
                      aria-label={t.common.cancel}
                      className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:border-rose-300 dark:hover:border-rose-800 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Progress bar and real-time telemetry */}
              {tr.kind === 'files' && (isRunning || isPaused || isWaiting || isDone) && (
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        isDone
                          ? 'bg-emerald-500'
                          : isPaused
                          ? 'bg-amber-500'
                          : 'bg-gradient-to-r from-blue-600 to-violet-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      {pct}% · {formatBytes(tr.transferredBytes)} / {formatBytes(tr.totalSize)}
                    </span>
                    <div className="flex items-center gap-3">
                      {isRunning && (
                        <>
                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                            {formatSpeed(tr.speedBytesPerSec)}
                          </span>
                          <span>
                            {t.transfer.eta}: {formatEta(tr.etaSeconds)}
                          </span>
                        </>
                      )}
                      {isDone && (
                        <span
                          className={`inline-flex items-center gap-1 font-sans font-medium ${
                            allVerified
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {allVerified ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {t.transfer.integrityOk}
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" />
                              {t.transfer.integrityMismatch}
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Received text snippet actions */}
              {tr.kind === 'text' && tr.text && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 flex items-start justify-between gap-3">
                  <p className="text-xs text-slate-700 dark:text-slate-200 break-words whitespace-pre-wrap flex-1 max-h-24 overflow-auto">
                    {tr.text}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyText(tr.id, tr.text!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      {copiedId === tr.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === tr.id ? t.common.copied : t.common.copy}
                    </button>
                    {linkUrl && (
                      <a
                        href={linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {t.common.openLink}
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Received files preview & save actions */}
              {tr.direction === 'received' && tr.receivedBlobs.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  {tr.receivedBlobs.length > 1 && isDone && (
                    <button
                      type="button"
                      onClick={() => {
                        for (const item of tr.receivedBlobs) {
                          triggerBlobDownload(item.blob, item.name);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {t.transfer.saveAll} ({tr.receivedBlobs.length})
                    </button>
                  )}
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200/70 dark:border-slate-800 rounded-xl overflow-hidden">
                    {tr.receivedBlobs.map((item) => (
                      <div
                        key={item.index}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs bg-slate-50/60 dark:bg-slate-900/50"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              item.verified ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
                            }`}
                          />
                          <span className="truncate text-slate-800 dark:text-slate-200">
                            {item.name}
                          </span>
                          <span className="font-mono tabular-nums text-slate-500 shrink-0">
                            {formatBytes(item.size)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onPreview({
                                name: item.name,
                                mimeType: item.mimeType,
                                size: item.size,
                                url: item.url,
                                sha256: item.sha256Actual,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {t.common.preview}
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerBlobDownload(item.blob, item.name)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {t.common.download}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
