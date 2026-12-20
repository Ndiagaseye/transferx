import type { DeviceKind, DeviceOS, FileCategory } from '../types';

export function detectDeviceInfo(): { os: DeviceOS; kind: DeviceKind; browser: string; defaultName: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const platform = typeof navigator !== 'undefined' ? navigator.platform : '';

  let os: DeviceOS = 'other';
  let kind: DeviceKind = 'desktop';

  if (/iPad/i.test(ua) || (platform === 'MacIntel' && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)) {
    os = 'ios';
    kind = 'tablet';
  } else if (/iPhone|iPod/i.test(ua)) {
    os = 'ios';
    kind = 'phone';
  } else if (/Android/i.test(ua)) {
    os = 'android';
    kind = /Mobile/i.test(ua) ? 'phone' : 'tablet';
  } else if (/Windows/i.test(ua) || /Win/i.test(platform)) {
    os = 'windows';
    kind = 'desktop';
  } else if (/Macintosh|Mac OS X/i.test(ua) || /Mac/i.test(platform)) {
    os = 'macos';
    kind = 'desktop';
  } else if (/Linux/i.test(ua) || /X11/i.test(platform)) {
    os = 'linux';
    kind = 'desktop';
  }

  let browser = 'Navigateur';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  const shortTag = Math.random().toString(36).slice(2, 5).toUpperCase();
  const osLabel: Record<DeviceOS, string> = {
    android: kind === 'tablet' ? 'Tablette Android' : 'Android',
    ios: kind === 'tablet' ? 'iPad' : 'iPhone',
    windows: 'PC Windows',
    macos: 'Mac',
    linux: 'PC Linux',
    other: 'Appareil',
  };

  return {
    os,
    kind,
    browser,
    defaultName: `${osLabel[os]}-${shortTag}`,
  };
}

export function getOsLabel(os: DeviceOS): string {
  switch (os) {
    case 'android':
      return 'Android';
    case 'ios':
      return 'iOS';
    case 'windows':
      return 'Windows';
    case 'macos':
      return 'macOS';
    case 'linux':
      return 'Linux';
    default:
      return 'Système';
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go', 'To'];
  let val = bytes;
  let unit = 0;
  while (val >= 1024 && unit < units.length - 1) {
    val /= 1024;
    unit++;
  }
  const decimals = unit === 0 ? 0 : val >= 100 ? 0 : val >= 10 ? 1 : 2;
  return `${val.toFixed(decimals)} ${units[unit]}`;
}

export function formatSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0.0 Mo/s';
  const mb = bytesPerSec / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(mb >= 10 ? 1 : 2)} Mo/s`;
  const kb = bytesPerSec / 1024;
  return `${kb.toFixed(0)} Ko/s`;
}

export function formatEta(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 1) return '< 1 s';
  const s = Math.ceil(seconds);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return `${m} min ${rem} s`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return `${h} h ${remM} min`;
}

export function formatTimestamp(ts: number, locale: string): string {
  const loc = locale === 'en' ? 'en-US' : 'fr-FR';
  try {
    return new Intl.DateTimeFormat(loc, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export function classifyFile(name: string, mimeType: string): FileCategory {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'heic', 'bmp', 'avif'].includes(ext)) {
    return 'images';
  }
  if (mimeType.startsWith('video/') || ['mp4', 'mov', 'mkv', 'avi', 'webm', 'm4v', '3gp'].includes(ext)) {
    return 'videos';
  }
  if (mimeType.startsWith('audio/') || ['mp3', 'wav', 'aac', 'flac', 'ogg', 'm4a', 'opus'].includes(ext)) {
    return 'audio';
  }
  if (
    mimeType === 'application/pdf' ||
    mimeType.startsWith('text/') ||
    ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv', 'rtf', 'odt', 'ods', 'odp'].includes(ext)
  ) {
    return 'documents';
  }
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) {
    return 'archives';
  }
  if (['apk', 'aab', 'ipa', 'exe', 'dmg', 'pkg', 'deb', 'rpm', 'msi'].includes(ext)) {
    return 'apps';
  }
  return 'other';
}

export async function computeSha256(source: Blob | ArrayBuffer): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return '';
  }
  try {
    const buffer = source instanceof ArrayBuffer ? source : await source.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return '';
  }
}

export function shortHash(hash?: string): string {
  if (!hash) return '—';
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

export function safeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function createClientId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getCategoryAccept(category: FileCategory | 'all'): string {
  switch (category) {
    case 'images':
      return 'image/*';
    case 'videos':
      return 'video/*';
    case 'audio':
      return 'audio/*';
    case 'documents':
      return '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.rtf,.odt,.ods,.odp';
    case 'archives':
      return '.zip,.rar,.7z,.tar,.gz';
    case 'apps':
      return '.apk,.aab,.exe,.dmg,.deb';
    default:
      return '*/*';
  }
}
