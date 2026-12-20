import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types';

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
            ? AlertTriangle
            : toast.tone === 'error'
            ? XCircle
            : Info;
        const iconColor =
          toast.tone === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : toast.tone === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : toast.tone === 'error'
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-blue-600 dark:text-blue-400';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto animate-slide-up-fade flex items-start gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#141C2E] border border-slate-200 dark:border-slate-700/80 shadow-lg shadow-slate-900/5"
          >
            <Icon className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {toast.title}
              </p>
              {toast.body && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {toast.body}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Fermer"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
