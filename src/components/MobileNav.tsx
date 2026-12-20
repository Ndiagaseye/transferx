import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Clock,
  Home,
  Radar,
  Settings,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { AppRoute } from '../types';

interface MobileNavProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  t: TranslationStrings;
  nearbyCount: number;
}

export function MobileNav({ route, onNavigate, t, nearbyCount }: MobileNavProps) {
  const items: Array<{ id: AppRoute; label: string; icon: typeof Home; dot?: boolean }> = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'send', label: t.nav.send, icon: ArrowUpFromLine },
    { id: 'receive', label: t.nav.receive, icon: ArrowDownToLine },
    { id: 'nearby', label: t.nav.nearby, icon: Radar, dot: nearbyCount > 0 },
    { id: 'history', label: t.nav.history, icon: Clock },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  return (
    <nav
      aria-label="Navigation mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0D1320]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-6 h-14 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium leading-tight truncate max-w-full px-0.5">
                {item.label}
              </span>
              {item.dot && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 absolute top-1.5 right-3" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
