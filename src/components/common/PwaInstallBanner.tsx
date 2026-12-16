import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    const dismissed = localStorage.getItem('og_pwa_dismissed') === '1';
    if (isStandalone || dismissed) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!visible || !deferredPrompt) return null;

  const handleInstall = async () => {
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      localStorage.setItem('og_pwa_dismissed', '1');
    }
    setVisible(false);
  };

  const handleDismiss = () => {
    localStorage.setItem('og_pwa_dismissed', '1');
    setVisible(false);
  };

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 md:left-auto md:right-6 md:w-96 bg-og-card border border-og-neon/50 rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-og-neon/15 text-og-neon">
          <Download className="w-5 h-5" />
        </div>
        <p className="text-xs font-medium text-white leading-snug">
          Install OG Fitness Lab on your phone for faster access.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={handleInstall}
          className="px-3 py-1.5 rounded-lg bg-og-neon text-black text-xs font-bold hover:bg-og-neonHover"
        >
          Install
        </button>
        <button onClick={handleDismiss} className="p-1.5 text-og-muted hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
