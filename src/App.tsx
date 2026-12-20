import { useCallback, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { IncomingTransferModal } from './components/IncomingTransferModal';
import { MobileNav } from './components/MobileNav';
import { NearbyView } from './components/NearbyView';
import { PreviewModal } from './components/PreviewModal';
import { QrScannerModal } from './components/QrScannerModal';
import { ReceiveView } from './components/ReceiveView';
import { SendView } from './components/SendView';
import { SettingsView } from './components/SettingsView';
import { SidebarNav } from './components/SidebarNav';
import { ToastContainer } from './components/ToastContainer';
import { useTransferX } from './hooks/useTransferX';
import { translations } from './i18n/translations';
import type { AppRoute, PeerDevice, PreviewTarget } from './types';

export default function App() {
  const tx = useTransferX();
  const t = translations[tx.settings.language];

  const [route, setRoute] = useState<AppRoute>('home');
  const [preselectedPeerId, setPreselectedPeerId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  // Auto-resolve pairing link when opened from a scanned QR code (?pair=PIN&token=TOKEN)
  useEffect(() => {
    if (tx.connectionState !== 'online' || !tx.selfDevice) return;
    const params = new URLSearchParams(window.location.search);
    const pairPin = params.get('pair');
    const pairToken = params.get('token');
    if (!pairPin && !pairToken) return;

    window.history.replaceState({}, '', window.location.pathname);

    tx.resolvePeer({ pin: pairPin ?? undefined, token: pairToken ?? undefined }).then((peer) => {
      if (peer) {
        setPreselectedPeerId(peer.id);
        setRoute('send');
        tx.pushToast(peer.name, t.common.online, 'success');
      } else {
        tx.pushToast(t.receive.pinError, undefined, 'warning');
      }
    });
  }, [tx.connectionState, tx.selfDevice]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleTheme = useCallback(() => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    tx.updateSettings({ theme: isCurrentlyDark ? 'light' : 'dark' });
  }, [tx]);

  const handleQuickSendToPeer = useCallback((peer: PeerDevice) => {
    setPreselectedPeerId(peer.id);
    setRoute('send');
  }, []);

  const handleScannedQr = useCallback(
    async (decoded: string) => {
      setScannerOpen(false);
      let pin: string | undefined;
      let token: string | undefined;
      try {
        const parsed = new URL(decoded);
        pin = parsed.searchParams.get('pair') ?? undefined;
        token = parsed.searchParams.get('token') ?? undefined;
      } catch {
        const digits = decoded.replace(/\D/g, '');
        if (digits.length === 6) pin = digits;
      }

      if (!pin && !token) {
        tx.pushToast(t.receive.pinError, undefined, 'warning');
        return;
      }

      const peer = await tx.resolvePeer({ pin, token });
      if (peer) {
        setPreselectedPeerId(peer.id);
        setRoute('send');
        tx.pushToast(peer.name, t.common.online, 'success');
      } else {
        tx.pushToast(t.receive.pinError, undefined, 'warning');
      }
    },
    [t.common.online, t.receive.pinError, tx]
  );

  const handleManualPinFromScanner = useCallback(
    async (pin: string) => {
      setScannerOpen(false);
      const peer = await tx.resolvePeer({ pin });
      if (peer) {
        setPreselectedPeerId(peer.id);
        setRoute('send');
        tx.pushToast(peer.name, t.common.online, 'success');
      } else {
        tx.pushToast(t.receive.pinError, undefined, 'warning');
      }
    },
    [t.common.online, t.receive.pinError, tx]
  );

  const activeRunningCount = tx.activeTransfers.filter(
    (item) =>
      item.status === 'waiting' || item.status === 'transferring' || item.status === 'paused'
  ).length;

  const isDark =
    tx.settings.theme === 'dark' ||
    (tx.settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <SidebarNav
        route={route}
        onNavigate={setRoute}
        t={t}
        nearbyCount={tx.nearbyPeers.length}
        activeCount={activeRunningCount}
        connectionState={tx.connectionState}
        theme={tx.settings.theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile top bar */}
        <header className="lg:hidden sticky top-0 z-30 h-13 px-4 flex items-center justify-between bg-white/90 dark:bg-[#0D1320]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-4 h-4 text-white"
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
            <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white">
              TRANSFERX
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Basculer le thème"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        {/* Main content viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 lg:pt-10 pb-24 lg:pb-12">
          {route === 'home' && (
            <HomeView
              t={t}
              selfDevice={tx.selfDevice}
              nearbyPeers={tx.nearbyPeers}
              history={tx.history}
              activeTransfers={tx.activeTransfers}
              onNavigate={setRoute}
              onQuickSendToPeer={handleQuickSendToPeer}
              onPause={tx.pauseTransfer}
              onResume={tx.resumeTransfer}
              onCancel={tx.cancelTransfer}
              onClearDone={tx.clearFinishedTransfers}
              onPreview={setPreviewTarget}
            />
          )}

          {route === 'send' && (
            <SendView
              t={t}
              nearbyPeers={tx.nearbyPeers}
              history={tx.history}
              activeTransfers={tx.activeTransfers}
              preselectedPeerId={preselectedPeerId}
              compressByDefault={tx.settings.compressByDefault}
              preparingStatus={tx.preparingStatus}
              onSendFiles={tx.sendFilesToPeers}
              onSendText={tx.sendTextToPeers}
              onOpenScanner={() => setScannerOpen(true)}
              onPause={tx.pauseTransfer}
              onResume={tx.resumeTransfer}
              onCancel={tx.cancelTransfer}
              onClearDone={tx.clearFinishedTransfers}
              onPreview={setPreviewTarget}
            />
          )}

          {route === 'receive' && (
            <ReceiveView
              t={t}
              selfDevice={tx.selfDevice}
              connectionState={tx.connectionState}
              settings={tx.settings}
              activeTransfers={tx.activeTransfers}
              onRotatePin={tx.rotatePin}
              onUpdateSettings={tx.updateSettings}
              onOpenScanner={() => setScannerOpen(true)}
              onResolvePin={(pin) => tx.resolvePeer({ pin })}
              onPeerConnected={handleQuickSendToPeer}
              onPause={tx.pauseTransfer}
              onResume={tx.resumeTransfer}
              onCancel={tx.cancelTransfer}
              onClearDone={tx.clearFinishedTransfers}
              onPreview={setPreviewTarget}
            />
          )}

          {route === 'nearby' && (
            <NearbyView
              t={t}
              selfDevice={tx.selfDevice}
              nearbyPeers={tx.nearbyPeers}
              onRefresh={tx.refreshDevices}
              onSendToPeer={handleQuickSendToPeer}
              onOpenScanner={() => setScannerOpen(true)}
            />
          )}

          {route === 'history' && (
            <HistoryView
              t={t}
              language={tx.settings.language}
              history={tx.history}
              onClearHistory={tx.clearHistory}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              t={t}
              settings={tx.settings}
              historyCount={tx.history.length}
              onUpdateSettings={tx.updateSettings}
            />
          )}
        </main>
      </div>

      <MobileNav
        route={route}
        onNavigate={setRoute}
        t={t}
        nearbyCount={tx.nearbyPeers.length}
      />

      <IncomingTransferModal
        offer={tx.incomingOffers[0] ?? null}
        onAccept={tx.acceptOffer}
        onDecline={tx.declineOffer}
        t={t}
      />

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanValue={handleScannedQr}
        onSubmitPin={handleManualPinFromScanner}
        t={t}
      />

      <PreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
        t={t}
      />

      <ToastContainer toasts={tx.toasts} onDismiss={tx.dismissToast} />
    </div>
  );
}
