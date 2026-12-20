import {
  Archive,
  File as FileIcon,
  FileText,
  Film,
  Image as ImageIcon,
  Laptop,
  Monitor,
  Music,
  Package,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { DeviceKind, FileCategory } from '../types';

export function DeviceIcon({ kind, className = 'w-5 h-5' }: { kind: DeviceKind; className?: string }) {
  if (kind === 'phone') return <Smartphone className={className} />;
  if (kind === 'tablet') return <Tablet className={className} />;
  return <Laptop className={className} />;
}

export function DevicePlatformAvatar({
  kind,
  os,
  size = 'md',
}: {
  kind: DeviceKind;
  os: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const palette =
    os === 'ios' || os === 'macos'
      ? 'bg-violet-600/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
      : os === 'android'
      ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
      : 'bg-slate-900/8 text-slate-800 dark:bg-slate-700/40 dark:text-slate-200';

  const dims =
    size === 'sm' ? 'w-9 h-9 rounded-xl' : size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-11 h-11 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <div className={`${dims} ${palette} flex items-center justify-center shrink-0`}>
      {kind === 'phone' ? (
        <Smartphone className={iconSize} />
      ) : kind === 'tablet' ? (
        <Tablet className={iconSize} />
      ) : os === 'windows' || os === 'linux' ? (
        <Monitor className={iconSize} />
      ) : (
        <Laptop className={iconSize} />
      )}
    </div>
  );
}

export function FileCategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: FileCategory;
  className?: string;
}) {
  switch (category) {
    case 'images':
      return <ImageIcon className={className} />;
    case 'videos':
      return <Film className={className} />;
    case 'audio':
      return <Music className={className} />;
    case 'documents':
      return <FileText className={className} />;
    case 'archives':
      return <Archive className={className} />;
    case 'apps':
      return <Package className={className} />;
    default:
      return <FileIcon className={className} />;
  }
}
