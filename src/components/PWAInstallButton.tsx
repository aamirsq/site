import { Download, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2648D6] font-medium text-white transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:hover:bg-[#6485FF] ${
          compact ? 'px-3 py-1.5 text-xs' : 'min-h-10 px-4 py-2 text-xs'
        }`}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-black/10 bg-white font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/12 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-[#1E2433] ${
            compact ? 'px-3 py-1.5 text-xs' : 'min-h-10 px-4 py-2 text-xs'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Install</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl border border-black/10 bg-white p-6 shadow-2xl dark:border-white/12 dark:bg-[#11151E]">
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]"
                >
                  Install Earendel
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#4B525F] dark:border-white/12 dark:text-[#C5CCD8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                <li>
                  1. Tap the <strong className="text-[#090909] dark:text-white">Share</strong> button
                  in Safari.
                </li>
                <li>
                  2. Scroll down and select{' '}
                  <strong className="text-[#090909] dark:text-white">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[#090909] text-xs font-medium text-white dark:bg-white dark:text-[#090909]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
