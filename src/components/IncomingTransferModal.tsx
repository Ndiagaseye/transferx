import { Archive, FileText, Lock, ShieldAlert } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { IncomingOffer } from '../types';
import { classifyFile, formatBytes, getOsLabel } from '../utils/format';
import { DevicePlatformAvatar, FileCategoryIcon } from './DeviceIcon';

interface IncomingTransferModalProps {
  offer: IncomingOffer | null;
  onAccept: (offer: IncomingOffer) => void;
  onDecline: (offer: IncomingOffer) => void;
  t: TranslationStrings;
}

export function IncomingTransferModal({
  offer,
  onAccept,
  onDecline,
  t,
}: IncomingTransferModalProps) {
  if (!offer) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={offer.kind === 'text' ? t.transfer.incomingTextTitle : t.transfer.incomingTitle}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-slide-up-fade">
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-3.5">
            <DevicePlatformAvatar kind={offer.fromDevice.kind} os={offer.fromDevice.os} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                {offer.kind === 'text' ? t.transfer.incomingTextTitle : t.transfer.incomingTitle}
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate font-display">
                {offer.fromDevice.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {getOsLabel(offer.fromDevice.os)} · {offer.fromDevice.browser}
              </p>
            </div>
          </div>

          <div className="mt-5">
            {offer.kind === 'text' ? (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{formatBytes(offer.totalSize)}</span>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 break-words whitespace-pre-wrap max-h-36 overflow-auto">
                  {offer.text}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {offer.files.length} {t.transfer.filesCount}
                    {offer.compressed && (
                      <span className="ml-2 inline-flex items-center gap-1 text-violet-600 dark:text-violet-400">
                        <Archive className="w-3 h-3" />
                        {t.transfer.compressedBadge}
                      </span>
                    )}
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {formatBytes(offer.totalSize)}
                  </span>
                </div>
                <ul className="max-h-44 overflow-auto divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                  {offer.files.map((file) => (
                    <li
                      key={file.index}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs"
                    >
                      <FileCategoryIcon
                        category={classifyFile(file.name, file.mimeType)}
                        className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                      />
                      <span className="flex-1 truncate text-slate-800 dark:text-slate-200">
                        {file.relativePath || file.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                        {formatBytes(file.size)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {t.common.encryptedTls} · {t.common.noServerStorage}
            </span>
          </div>
          {offer.files.some((f) => /\.apk$/i.test(f.name)) && (
            <div className="mt-2.5 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-xl px-3 py-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Ce transfert inclut un package APK Android. Vérifiez l’expéditeur avant installation.</span>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-900/60 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onDecline(offer)}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {t.common.decline}
          </button>
          <button
            type="button"
            onClick={() => onAccept(offer)}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
          >
            {t.common.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
