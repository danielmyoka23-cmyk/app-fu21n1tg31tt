import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function OfflineScreen() {
  const [offline, setOffline] = useState(() =>
    typeof navigator === 'undefined' ? false : navigator.onLine === false,
  );
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline(false);
      setRetrying(false);
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  const retry = () => {
    setRetrying(true);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      window.setTimeout(() => setRetrying(false), 1200);
      return;
    }
    window.location.reload();
  };

  return (
    <div
      role="alertdialog"
      aria-label="No internet connection"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background px-6 text-center"
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
        <WifiOff className="h-9 w-9 text-muted-foreground" aria-hidden />
      </div>

      <div className="space-y-1.5">
        <h1 className="text-lg font-bold text-foreground text-balance">No Internet Connection</h1>
        <p className="max-w-xs text-sm text-muted-foreground text-pretty">
          Please check your internet connection and try again.
        </p>
      </div>

      <Button onClick={retry} disabled={retrying} className="gap-2">
        <RefreshCw className={retrying ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
        {retrying ? 'Checking connection' : 'Try Again'}
      </Button>

      <p className="text-xs text-muted-foreground">MY CHUO will reconnect automatically.</p>
    </div>
  );
}
