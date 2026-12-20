import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Eye,
  FolderOpen,
  Link2,
  Loader2,
  QrCode,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type {
  ActiveTransfer,
  FileCategory,
  HistoryEntry,
  PeerDevice,
  PreviewTarget,
  SelectedLocalFile,
} from '../types';
import {
  classifyFile,
  createClientId,
  formatBytes,
  getCategoryAccept,
  getOsLabel,
} from '../utils/format';
import { ActiveTransferPanel } from './ActiveTransferPanel';
import { DevicePlatformAvatar, FileCategoryIcon } from './DeviceIcon';

interface SendViewProps {
  t: TranslationStrings;
  nearbyPeers: PeerDevice[];
  history: HistoryEntry[];
  activeTransfers: ActiveTransfer[];
  preselectedPeerId: string | null;
  compressByDefault: boolean;
  preparingStatus: 'idle' | 'zipping' | 'hashing';
  onSendFiles: (
    files: SelectedLocalFile[],
    targets: PeerDevice[],
    compressZip: boolean
  ) => Promise<boolean>;
  onSendText: (text: string, targets: PeerDevice[]) => boolean;
  onOpenScanner: () => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onClearDone: () => void;
  onPreview: (target: PreviewTarget) => void;
}

export function SendView({
  t,
  nearbyPeers,
  history,
  activeTransfers,
  preselectedPeerId,
  compressByDefault,
  preparingStatus,
  onSendFiles,
  onSendText,
  onOpenScanner,
  onPause,
  onResume,
  onCancel,
  onClearDone,
  onPreview,
}: SendViewProps) {
  const [mode, setMode] = useState<'files' | 'text'>('files');
  const [selectedFiles, setSelectedFiles] = useState<SelectedLocalFile[]>([]);
  const [textValue, setTextValue] = useState('');
  const [compressZip, setCompressZip] = useState(compressByDefault);
  const [selectedPeerIds, setSelectedPeerIds] = useState<string[]>(
    preselectedPeerId ? [preselectedPeerId] : []
  );
  const [dragging, setDragging] = useState(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<FileCategory | 'all'>('all');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (preselectedPeerId) {
      setSelectedPeerIds((prev) =>
        prev.includes(preselectedPeerId) ? prev : [...prev, preselectedPeerId]
      );
    }
  }, [preselectedPeerId]);

  useEffect(() => {
    setSelectedPeerIds((prev) => prev.filter((id) => nearbyPeers.some((p) => p.id === id)));
  }, [nearbyPeers]);

  // Set webkitdirectory safely via ref for TypeScript compatibility
  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
    }
  }, []);

  const historySignatures = useMemo(() => {
    const set = new Set<string>();
    for (const h of history) {
      if (h.status === 'completed' && h.kind === 'files' && h.fileCount === 1) {
        set.add(`${h.fileNames[0]}::${h.totalSize}`);
      }
    }
    return set;
  }, [history]);

  const addFileList = (list: FileList | File[]) => {
    const incoming = Array.from(list);
    if (incoming.length === 0) return;

    setValidationMsg(null);
    setSelectedFiles((prev) => {
      const existingSig = new Set(prev.map((f) => `${f.name}::${f.size}`));
      const next = [...prev];

      for (const file of incoming) {
        const sig = `${file.name}::${file.size}`;
        const isDuplicate = existingSig.has(sig) || historySignatures.has(sig);
        const relPath =
          (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        next.push({
          id: createClientId('f'),
          file,
          name: file.name,
          relativePath: relPath,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          category: classifyFile(file.name, file.type || ''),
          isDuplicate,
        });
        existingSig.add(sig);
      }
      return next;
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      addFileList(e.dataTransfer.files);
    }
  };

  const togglePeer = (id: string) => {
    setValidationMsg(null);
    setSelectedPeerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllPeers = () => {
    if (selectedPeerIds.length === nearbyPeers.length) {
      setSelectedPeerIds([]);
    } else {
      setSelectedPeerIds(nearbyPeers.map((p) => p.id));
    }
  };

  const handlePreviewLocal = (item: SelectedLocalFile) => {
    const url = URL.createObjectURL(item.file);
    onPreview({
      name: item.name,
      mimeType: item.mimeType,
      size: item.size,
      url,
    });
  };

  const totalSelectedSize = useMemo(
    () => selectedFiles.reduce((acc, f) => acc + f.size, 0),
    [selectedFiles]
  );

  const hasDuplicates = selectedFiles.some((f) => f.isDuplicate);

  const handleSend = async () => {
    setValidationMsg(null);
    const targets = nearbyPeers.filter((p) => selectedPeerIds.includes(p.id));
    if (targets.length === 0) {
      setValidationMsg(t.send.noTargetSelected);
      return;
    }

    if (mode === 'text') {
      if (!textValue.trim()) {
        setValidationMsg(t.send.noTextEntered);
        return;
      }
      const ok = onSendText(textValue, targets);
      if (ok) setTextValue('');
      return;
    }

    if (selectedFiles.length === 0) {
      setValidationMsg(t.send.noFilesSelected);
      return;
    }

    const ok = await onSendFiles(selectedFiles, targets, compressZip);
    if (ok) {
      setSelectedFiles([]);
    }
  };

  const categories: Array<{ id: FileCategory | 'all'; label: string }> = [
    { id: 'all', label: t.send.categories.all },
    { id: 'images', label: t.send.categories.images },
    { id: 'videos', label: t.send.categories.videos },
    { id: 'documents', label: t.send.categories.documents },
    { id: 'audio', label: t.send.categories.audio },
    { id: 'archives', label: t.send.categories.archives },
    { id: 'apps', label: t.send.categories.apps },
  ];

  const handleCategoryPick = (cat: FileCategory | 'all') => {
    setActiveCategory(cat);
    if (fileInputRef.current) {
      fileInputRef.current.accept = getCategoryAccept(cat);
      fileInputRef.current.click();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
            {t.send.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.send.subtitle}</p>
        </div>

        {/* Mode switch */}
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => {
              setMode('files');
              setValidationMsg(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'files'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.send.modeFiles}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('text');
              setValidationMsg(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'text'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.send.modeText}
          </button>
        </div>
      </div>

      {/* Main 2-column send workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Left: Files / Text selector */}
        <div className="lg:col-span-3 space-y-4">
          {mode === 'files' ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addFileList(e.target.files);
                  e.target.value = '';
                }}
              />
              <input
                ref={folderInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addFileList(e.target.files);
                  e.target.value = '';
                }}
              />

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragging
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827]'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3.5">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-base font-semibold text-slate-900 dark:text-white font-display">
                  {t.send.dropTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                  {t.send.dropSubtitle}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      if (fileInputRef.current) {
                        fileInputRef.current.accept = '*/*';
                        fileInputRef.current.click();
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    {t.send.pickFiles}
                  </button>
                  <button
                    type="button"
                    onClick={() => folderInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                  >
                    <FolderOpen className="w-4 h-4" />
                    {t.send.pickFolder}
                  </button>
                </div>
              </div>

              {/* Quick category selector buttons */}
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryPick(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      activeCategory === cat.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-600'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Selected files list */}
              {selectedFiles.length > 0 && (
                <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800">
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                      {t.send.selectedFiles} · {selectedFiles.length} ·{' '}
                      <span className="font-mono">{formatBytes(totalSelectedSize)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFiles([])}
                      className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    >
                      {t.send.clearList}
                    </button>
                  </div>

                  {hasDuplicates && (
                    <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200/60 dark:border-amber-900/50 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.send.duplicateWarning}</span>
                    </div>
                  )}

                  <ul className="max-h-64 overflow-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                    {selectedFiles.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileCategoryIcon
                            category={item.category}
                            className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-slate-800 dark:text-slate-200 truncate font-medium">
                              {item.relativePath || item.name}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {formatBytes(item.size)}
                              {item.isDuplicate && (
                                <span className="ml-2 font-sans text-amber-600 dark:text-amber-400">
                                  · doublon
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePreviewLocal(item)}
                            title={t.common.preview}
                            aria-label={t.common.preview}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedFiles((prev) => prev.filter((f) => f.id !== item.id))
                            }
                            title={t.common.delete}
                            aria-label={t.common.delete}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Optional ZIP compression toggle */}
                  <label className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-200/80 dark:border-slate-800 cursor-pointer bg-slate-50/70 dark:bg-slate-900/40">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Archive className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-slate-900 dark:text-white">
                          {t.send.compressZip}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.send.compressZipHint}
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={compressZip}
                      onChange={(e) => setCompressZip(e.target.checked)}
                      className="w-4 h-4 rounded accent-violet-600 shrink-0"
                    />
                  </label>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <Link2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{t.send.modeText}</span>
              </div>
              <textarea
                rows={7}
                value={textValue}
                onChange={(e) => {
                  setTextValue(e.target.value);
                  setValidationMsg(null);
                }}
                placeholder={t.send.textPlaceholder}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.send.textHint}</p>
            </div>
          )}
        </div>

        {/* Right: Target device picker & send trigger */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white font-display">
              {t.send.selectTargets}
            </h2>
            {nearbyPeers.length > 1 && (
              <button
                type="button"
                onClick={handleSelectAllPeers}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {t.send.selectAll}
              </button>
            )}
          </div>

          {nearbyPeers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.send.emptyPeers}
              </p>
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                {t.send.pairByPinOrQr}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {nearbyPeers.map((peer) => {
                const selected = selectedPeerIds.includes(peer.id);
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => togglePeer(peer.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <DevicePlatformAvatar kind={peer.kind} os={peer.os} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {peer.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {getOsLabel(peer.os)} · {peer.browser}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        selected
                          ? 'bg-blue-600 text-white'
                          : 'border border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onOpenScanner}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                {t.send.pairByPinOrQr}
              </button>
            </div>
          )}

          {validationMsg && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{validationMsg}</p>
          )}

          <button
            type="button"
            onClick={handleSend}
            disabled={preparingStatus !== 'idle'}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-sm font-semibold transition-all disabled:opacity-60"
          >
            {preparingStatus !== 'idle' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {preparingStatus === 'zipping' ? t.send.preparingZip : t.send.hashingFiles}
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {selectedPeerIds.length > 1
                  ? `${t.send.sendToCount} ${selectedPeerIds.length}`
                  : t.send.sendNow}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live transfers section */}
      {activeTransfers.length > 0 && (
        <ActiveTransferPanel
          transfers={activeTransfers}
          onPause={onPause}
          onResume={onResume}
          onCancel={onCancel}
          onClearDone={onClearDone}
          onPreview={onPreview}
          t={t}
        />
      )}
    </div>
  );
}
