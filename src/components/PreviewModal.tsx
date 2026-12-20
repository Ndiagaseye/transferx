import { useEffect, useState } from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { PreviewTarget } from '../types';
import { formatBytes, shortHash } from '../utils/format';

export function PreviewModal({
  target,
  onClose,
  t,
}: {
  target: PreviewTarget | null;
  onClose: () => void;
  t: TranslationStrings;
}) {
  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    if (!target) {
      setTextContent(null);
      return;
    }
    if (target.text !== undefined) {
      setTextContent(target.text);
      return;
    }
    const isText =
      target.mimeType.startsWith('text/') ||
      target.mimeType === 'application/json' ||
      /\.(txt|md|csv|json|xml|log)$/i.test(target.name);
    if (isText && target.url && target.size <= 512 * 1024) {
      fetch(target.url)
        .then((r) => r.text())
        .then((txt) => setTextContent(txt))
        .catch(() => setTextContent(null));
    } else {
      setTextContent(null);
    }
  }, [target]);

  if (!target) return null;

  const isImage = target.mimeType.startsWith('image/');
  const isVideo = target.mimeType.startsWith('video/');
  const isAudio = target.mimeType.startsWith('audio/');
  const isPdf = target.mimeType === 'application/pdf' || /\.pdf$/i.test(target.name);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={target.name}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {target.name}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              <span>{formatBytes(target.size)}</span>
              {target.sha256 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    SHA-256 {shortHash(target.sha256)}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {target.url && (
              <a
                href={target.url}
                download={target.name}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {t.common.download}
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5 flex items-center justify-center bg-slate-50 dark:bg-[#090D16] min-h-[260px]">
          {isImage && (
            <img
              src={target.url}
              alt={target.name}
              className="max-h-[65vh] max-w-full rounded-xl object-contain"
            />
          )}
          {isVideo && (
            <video src={target.url} controls className="max-h-[65vh] max-w-full rounded-xl bg-black" />
          )}
          {isAudio && (
            <div className="w-full max-w-md py-8">
              <audio src={target.url} controls className="w-full" />
            </div>
          )}
          {isPdf && (
            <iframe
              src={target.url}
              title={target.name}
              className="w-full h-[65vh] rounded-xl bg-white border border-slate-200 dark:border-slate-800"
            />
          )}
          {!isImage && !isVideo && !isAudio && !isPdf && textContent !== null && (
            <pre className="w-full max-h-[65vh] overflow-auto text-xs font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-[#111827] p-4 rounded-xl border border-slate-200 dark:border-slate-800 whitespace-pre-wrap break-words">
              {textContent}
            </pre>
          )}
          {!isImage && !isVideo && !isAudio && !isPdf && textContent === null && (
            <div className="text-center py-10 px-4">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Aperçu non disponible pour ce format ({target.mimeType || 'binaire'}).
              </p>
              {target.url && (
                <a
                  href={target.url}
                  download={target.name}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {t.common.download}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
