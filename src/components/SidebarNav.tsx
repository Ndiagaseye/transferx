import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Clock,
  Home,
  Moon,
  Radar,
  Settings,
  Sun,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { AppRoute, ThemeMode } from '../types';

interface SidebarNavProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  t: TranslationStrings;
  nearbyCount: number;
  activeCount: number;
  connectionState: 'connecting' | 'online' | 'reconnecting' | 'offline';
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function SidebarNav({
  route,
  onNavigate,
  t,
  nearbyCount,
  activeCount,
  connectionState,
  theme,
  onToggleTheme,
}: SidebarNavProps) {
  const items: Array<{ id: AppRoute; label: string; icon: typeof Home; count?: number }> = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'send', label: t.nav.send, icon: ArrowUpFromLine, count: activeCount > 0 ? activeCount : undefined },
    { id: 'receive', label: t.nav.receive, icon: ArrowDownToLine },
    { id: 'nearby', label: t.nav.nearby, icon: Radar, count: nearbyCount > 0 ? nearbyCount : undefined },
    { id: 'history', label: t.nav.history, icon: Clock },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D1320] h-screen sticky top-0 px-4 py-6">
      {/* Brand mark */}
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="flex items-center gap-2.5 px-2.5 mb-8 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shrink-0">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-4.5 h-4.5 text-white"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
            <path d="m11 6-6 6 6 6" opacity="0.55" />
          </svg>
        </div>
        <span className="font-display font-bold text-[17px] tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          TRANSFERX
        </span>
      </button>

      {/* Primary navigation */}
      <nav className="flex-1 space-y-1" aria-label="Navigation principale">
        {items.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                active
                  ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="text-xs font-mono tabular-nums text-blue-700 dark:text-blue-300">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between px-2.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                connectionState === 'online'
                  ? 'bg-emerald-500'
                  : connectionState === 'offline'
                  ? 'bg-rose-500'
                  : 'bg-amber-500'
              }`}
            />
            <span className="truncate">
              {connectionState === 'online'
                ? t.common.online
                : connectionState === 'offline'
                ? t.common.offline
                : t.common.reconnecting}
            </span>
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Basculer le thème"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
