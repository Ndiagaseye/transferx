export type DeviceOS = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'other';
export type DeviceKind = 'phone' | 'tablet' | 'desktop';
export type AppRoute = 'home' | 'send' | 'receive' | 'nearby' | 'history' | 'settings';
export type Language = 'fr' | 'en' | 'wo';
export type ThemeMode = 'light' | 'dark' | 'system';
export type ReceiveMode = 'manual' | 'auto';

export type FileCategory = 'images' | 'videos' | 'documents' | 'audio' | 'archives' | 'apps' | 'other';

export interface PeerDevice {
  id: string;
  name: string;
  os: DeviceOS;
  kind: DeviceKind;
  browser: string;
  pin: string;
  connectedAt: number;
  autoAccept: boolean;
}

export interface SelfDevice extends PeerDevice {
  pairToken: string;
}

export interface TransferFileMeta {
  index: number;
  name: string;
  relativePath: string;
  size: number;
  mimeType: string;
  sha256: string;
}

export interface SelectedLocalFile {
  id: string;
  file: File;
  name: string;
  relativePath: string;
  size: number;
  mimeType: string;
  category: FileCategory;
  sha256?: string;
  isDuplicate?: boolean;
}

export type TransferDirection = 'sent' | 'received';
export type TransferKind = 'files' | 'text';
export type TransferStatus =
  | 'waiting'
  | 'transferring'
  | 'paused'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'failed';

export interface ReceivedFileBlob {
  index: number;
  name: string;
  relativePath: string;
  size: number;
  mimeType: string;
  sha256Expected: string;
  sha256Actual: string;
  verified: boolean;
  blob: Blob;
  url: string;
}

export interface ActiveTransfer {
  id: string;
  direction: TransferDirection;
  kind: TransferKind;
  peerDevice: PeerDevice;
  files: TransferFileMeta[];
  text?: string;
  totalSize: number;
  transferredBytes: number;
  currentFileIndex: number;
  speedBytesPerSec: number;
  etaSeconds: number | null;
  status: TransferStatus;
  compressed: boolean;
  startedAt: number;
  completedAt?: number;
  error?: string;
  verifiedCount: number;
  receivedBlobs: ReceivedFileBlob[];
}

export interface IncomingOffer {
  transferId: string;
  fromDevice: PeerDevice;
  kind: TransferKind;
  files: TransferFileMeta[];
  text?: string;
  totalSize: number;
  compressed: boolean;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  direction: TransferDirection;
  kind: TransferKind;
  peerName: string;
  peerOs: DeviceOS;
  peerKind: DeviceKind;
  fileNames: string[];
  fileCount: number;
  textPreview?: string;
  totalSize: number;
  status: 'completed' | 'declined' | 'cancelled' | 'failed';
  verified: boolean;
  compressed: boolean;
  timestamp: number;
  sha256?: string;
  category: FileCategory;
}

export interface AppSettings {
  deviceName: string;
  receiveFolder: string;
  receiveMode: ReceiveMode;
  autoDownload: boolean;
  compressByDefault: boolean;
  notificationsEnabled: boolean;
  language: Language;
  theme: ThemeMode;
}

export interface ToastMessage {
  id: string;
  title: string;
  body?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  createdAt: number;
}

export interface PreviewTarget {
  name: string;
  mimeType: string;
  size: number;
  url: string;
  text?: string;
  sha256?: string;
}
