import { useEffect, useState } from 'react';
import { Download, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaStatusBanner() {
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onSwUpdate = (e: Event) => {
      const custom = e as CustomEvent<ServiceWorker>;
      setUpdateWaiting(custom.detail);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('bist-sw-update', onSwUpdate);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('bist-sw-update', onSwUpdate);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleUpdate = () => {
    if (!updateWaiting) return;
    updateWaiting.postMessage({ type: 'SKIP_WAITING' });
    window.location.reload();
  };

  if (online && !installPrompt && !updateWaiting) return null;

  return (
    <div className="fixed bottom-20 right-4 z-40 flex flex-col gap-2 lg:bottom-5">
      {!online && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-warning)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium shadow-lg">
          <WifiOff className="h-4 w-4 text-[var(--status-warning)]" />
          <span>Offline mode — static shell active</span>
        </div>
      )}

      {updateWaiting && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--color-primary)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium shadow-lg">
          <span>App update ready</span>
          <Button size="sm" onClick={handleUpdate}>
            <RefreshCw className="h-3.5 w-3.5" /> Reload
          </Button>
        </div>
      )}

      {installPrompt && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium shadow-lg">
          <span>Install BIST Connect</span>
          <Button size="sm" onClick={handleInstall}>
            <Download className="h-3.5 w-3.5" /> Install
          </Button>
        </div>
      )}
    </div>
  );
}
