import type { AppSettings, HistoryEntry } from '../types';
import { createClientId, detectDeviceInfo } from './format';

const DEVICE_ID_KEY = 'transferx.device_id';
const SETTINGS_KEY = 'transferx.settings';
const HISTORY_KEY = 'transferx.history';
const MAX_HISTORY_ITEMS = 300;

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const created = createClientId('dev');
    localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return createClientId('dev');
  }
}

export function getDefaultSettings(): AppSettings {
  const detected = detectDeviceInfo();
  return {
    deviceName: detected.defaultName,
    receiveFolder: 'Téléchargements / TRANSFERX',
    receiveMode: 'manual',
    autoDownload: true,
    compressByDefault: false,
    notificationsEnabled: true,
    language: 'fr',
    theme: 'light',
  };
}

export function loadSettings(): AppSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      deviceName:
        typeof parsed.deviceName === 'string' && parsed.deviceName.trim()
          ? parsed.deviceName.trim().slice(0, 48)
          : defaults.deviceName,
      receiveFolder:
        typeof parsed.receiveFolder === 'string' && parsed.receiveFolder.trim()
          ? parsed.receiveFolder.trim().slice(0, 80)
          : defaults.receiveFolder,
      receiveMode: parsed.receiveMode === 'auto' ? 'auto' : 'manual',
      autoDownload: typeof parsed.autoDownload === 'boolean' ? parsed.autoDownload : true,
      compressByDefault: typeof parsed.compressByDefault === 'boolean' ? parsed.compressByDefault : false,
      notificationsEnabled: typeof parsed.notificationsEnabled === 'boolean' ? parsed.notificationsEnabled : true,
      language: parsed.language === 'en' || parsed.language === 'wo' ? parsed.language : 'fr',
      theme: parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'light',
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota issues
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // ignore quota issues
  }
}

export function estimateStorageUsedBytes(): number {
  try {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) ?? '';
      total += (key.length + val.length) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}

export function computeTransferStats(history: HistoryEntry[]) {
  let totalSentBytes = 0;
  let totalReceivedBytes = 0;
  let sentCount = 0;
  let receivedCount = 0;
  let verifiedCount = 0;

  for (const item of history) {
    if (item.status !== 'completed') continue;
    if (item.direction === 'sent') {
      totalSentBytes += item.totalSize;
      sentCount += item.kind === 'files' ? item.fileCount : 1;
    } else {
      totalReceivedBytes += item.totalSize;
      receivedCount += item.kind === 'files' ? item.fileCount : 1;
    }
    if (item.verified) verifiedCount++;
  }

  return {
    totalSentBytes,
    totalReceivedBytes,
    totalBytes: totalSentBytes + totalReceivedBytes,
    sentCount,
    receivedCount,
    completedCount: history.filter((h) => h.status === 'completed').length,
    verifiedCount,
  };
}
