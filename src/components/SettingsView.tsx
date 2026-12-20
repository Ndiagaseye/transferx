import { useEffect, useState } from 'react';
import { Bell, Check, Globe, HardDrive, Monitor, Moon, ShieldCheck, Sun } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { AppSettings, Language, ThemeMode } from '../types';
import { formatBytes } from '../utils/format';
import { estimateStorageUsedBytes } from '../utils/storage';

interface SettingsViewProps {
  t: TranslationStrings;
  settings: AppSettings;
  historyCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export function SettingsView({
  t,
  settings,
  historyCount,
  onUpdateSettings,
}: SettingsViewProps) {
  const [nameDraft, setNameDraft] = useState(settings.deviceName);
  const [folderDraft, setFolderDraft] = useState(settings.receiveFolder);
  const [savedFlag, setSavedFlag] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    setNameDraft(settings.deviceName);
  }, [settings.deviceName]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    } else {
      setNotifPerm('unsupported');
    }
  }, []);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = nameDraft.trim().slice(0, 48);
    const cleanedFolder = folderDraft.trim().slice(0, 80);
    if (cleanedName) {
      onUpdateSettings({
        deviceName: cleanedName,
        receiveFolder: cleanedFolder || settings.receiveFolder,
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 1800);
    }
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
      onUpdateSettings({ notificationsEnabled: res === 'granted' });
    } catch {
      // ignore
    }
  };

  const storageBytes = estimateStorageUsedBytes();

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
    { code: 'wo', label: 'Wolof' },
  ];

  const themes: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
    { id: 'light', label: t.settings.themeLight, icon: Sun },
    { id: 'dark', label: t.settings.themeDark, icon: Moon },
    { id: 'system', label: t.settings.themeSystem, icon: Monitor },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
          {t.settings.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.settings.subtitle}</p>
      </div>

      {/* Identity & Receive */}
      <form
        onSubmit={handleSaveIdentity}
        className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-display">
          {t.settings.deviceSection}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.settings.deviceNameLabel}
            </label>
            <input
              type="text"
              maxLength={48}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.settings.deviceNameHint}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.settings.receiveFolderLabel}
            </label>
            <input
              type="text"
              maxLength={80}
              value={folderDraft}
              onChange={(e) => setFolderDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.settings.receiveFolderHint}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            {savedFlag && <Check className="w-3.5 h-3.5" />}
            {savedFlag ? t.common.copied : t.settings.saveName}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
          {/* Receive mode */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.settings.receiveModeLabel}
            </p>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onUpdateSettings({ receiveMode: 'manual' })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  settings.receiveMode === 'manual'
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.settings.receiveModeManual}
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ receiveMode: 'auto' })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  settings.receiveMode === 'auto'
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.settings.receiveModeAuto}
              </button>
            </div>
          </div>

          {/* Toggles */}
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-xs font-medium text-slate-900 dark:text-white">
                {t.settings.autoDownloadLabel}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.settings.autoDownloadHint}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoDownload}
              onChange={(e) => onUpdateSettings({ autoDownload: e.target.checked })}
              className="w-4 h-4 accent-blue-600 shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-xs font-medium text-slate-900 dark:text-white">
                {t.settings.compressDefaultLabel}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.settings.compressDefaultHint}
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.compressByDefault}
              onChange={(e) => onUpdateSettings({ compressByDefault: e.target.checked })}
              className="w-4 h-4 accent-violet-600 shrink-0"
            />
          </label>
        </div>
      </form>

      {/* Language, Theme & Notifications */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              {t.settings.languageLabel}
            </label>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdateSettings({ language: lang.code })}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.language === lang.code
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.settings.themeLabel}
            </label>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {themes.map((th) => {
                const Icon = th.icon;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: th.id })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      settings.theme === th.id
                        ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {th.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              {t.settings.notificationsLabel}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.settings.notificationsHint}
            </p>
          </div>
          {notifPerm === 'granted' ? (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {t.settings.permissionsGranted}
            </span>
          ) : notifPerm === 'denied' ? (
            <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {t.settings.permissionsDenied}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              {t.settings.enableNotifications}
            </button>
          )}
        </div>
      </div>

      {/* Storage & Security info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            {t.settings.storageSection}
          </h2>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t.settings.storageLocalUsed}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-white">
                {formatBytes(storageBytes)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">{t.settings.storageRecords}</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-white">
                {historyCount}
              </dd>
            </div>
            <p className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              {t.settings.storageQuota}
            </p>
          </dl>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-display flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {t.settings.securitySection}
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.settings.securityList.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
