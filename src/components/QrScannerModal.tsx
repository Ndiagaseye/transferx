import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { CameraOff, KeyRound, X } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScanValue: (decoded: string) => void;
  onSubmitPin: (pin: string) => void;
  t: TranslationStrings;
}

export function QrScannerModal({
  open,
  onClose,
  onScanValue,
  onSubmitPin,
  t,
}: QrScannerModalProps) {
  const scannerId = 'transferx-qr-reader';
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const [pin, setPin] = useState('');

  useEffect(() => {
    if (!open) return;
    setCameraError(false);
    setPin('');
    let stopped = false;

    const startScanner = async () => {
      try {
        const html5Qr = new Html5Qrcode(scannerId);
        scannerRef.current = html5Qr;
        await html5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            if (stopped) return;
            stopped = true;
            html5Qr.stop().catch(() => {});
            onScanValue(decodedText);
          },
          () => {
            // ignore scan misses
          }
        );
      } catch {
        if (!stopped) setCameraError(true);
      }
    };

    const timer = window.setTimeout(startScanner, 150);

    return () => {
      stopped = true;
      clearTimeout(timer);
      if (scannerRef.current) {
        const current = scannerRef.current;
        scannerRef.current = null;
        try {
          if (current.isScanning) {
            current.stop().catch(() => {});
          }
        } catch {
          // ignore
        }
      }
    };
  }, [open, onScanValue]);

  if (!open) return null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pin.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length === 6) {
      onSubmitPin(cleaned);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.scanner.title}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.scanner.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.scanner.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {!cameraError ? (
            <div className="rounded-xl overflow-hidden bg-slate-950 aspect-square max-h-64 mx-auto flex items-center justify-center">
              <div id={scannerId} className="w-full h-full" />
            </div>
          ) : (
            <div className="rounded-xl bg-slate-100 dark:bg-slate-800/60 p-6 text-center space-y-2">
              <CameraOff className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.scanner.cameraError}
              </p>
            </div>
          )}

          <form onSubmit={handlePinSubmit} className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              {t.scanner.manualFallback}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={t.receive.manualPinPlaceholder}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono tracking-[0.25em] tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={pin.length !== 6}
                className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                {t.receive.connectBtn}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
