import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  FileText,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { HistoryEntry, Language } from '../types';
import { formatBytes, formatTimestamp, getOsLabel, shortHash } from '../utils/format';
import { FileCategoryIcon } from './DeviceIcon';

interface HistoryViewProps {
  t: TranslationStrings;
  language: Language;
  history: HistoryEntry[];
  onClearHistory: () => void;
}

export function HistoryView({ t, language, history, onClearHistory }: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      if (filter !== 'all' && item.direction !== filter) return false;
      if (!q) return true;
      const inPeer = item.peerName.toLowerCase().includes(q);
      const inFiles = item.fileNames.some((n) => n.toLowerCase().includes(q));
      const inText = item.textPreview?.toLowerCase().includes(q) ?? false;
      return inPeer || inFiles || inText;
    });
  }, [history, filter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
            {t.history.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.history.subtitle}</p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 dark:hover:border-rose-800 transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.history.clearHistory}
          </button>
        )}
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start">
          {(['all', 'sent', 'received'] as const).map((tab) => {
            const label =
              tab === 'all'
                ? t.history.filterAll
                : tab === 'sent'
                ? t.history.filterSent
                : t.history.filterReceived;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* History Table */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2">
            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.history.emptyTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {t.history.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t.history.colItem}</th>
                  <th className="py-3 px-4">{t.history.colDirection}</th>
                  <th className="py-3 px-4">{t.history.colDevice}</th>
                  <th className="py-3 px-4 text-right">{t.history.colSize}</th>
                  <th className="py-3 px-4">{t.history.colStatus}</th>
                  <th className="py-3 px-4 text-right">{t.history.colDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filtered.map((item) => {
                  const title =
                    item.kind === 'text'
                      ? item.textPreview || 'Texte / lien'
                      : item.fileNames.length === 1
                      ? item.fileNames[0]
                      : `${item.fileNames[0] ?? 'Fichiers'} (+${Math.max(0, item.fileCount - 1)})`;

                  const statusText = t.history.statusLabels[item.status];
                  const statusClass =
                    item.status === 'completed'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : item.status === 'declined' || item.status === 'cancelled'
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-rose-600 dark:text-rose-400';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 max-w-[260px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.kind === 'text' ? (
                            <FileText className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                          ) : (
                            <FileCategoryIcon
                              category={item.category}
                              className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                              {title}
                            </p>
                            {item.sha256 && (
                              <p className="text-[11px] font-mono text-slate-400 truncate">
                                SHA-256 {shortHash(item.sha256)}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                          {item.direction === 'sent' ? (
                            <ArrowUpRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          ) : (
                            <ArrowDownLeft className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                          )}
                          {item.direction === 'sent' ? t.history.sent : t.history.received}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {item.peerName}
                        <span className="text-slate-400 ml-1.5">· {getOsLabel(item.peerOs)}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatBytes(item.totalSize)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 font-medium ${statusClass}`}>
                          {item.verified && item.status === 'completed' && (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          {statusText}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatTimestamp(item.timestamp, language)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Clear history confirmation modal */}
      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmClear(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
              {t.history.clearConfirmTitle}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.history.clearConfirmBody}
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
              >
                {t.common.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
