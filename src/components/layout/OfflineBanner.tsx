import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/**
 * Surfaces a lost connection before the user hits a failing upload.
 * `navigator.onLine` is only a hint — it reports the radio, not reachability —
 * so this stays a quiet advisory rather than a blocking state.
 */
export function OfflineBanner() {
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-destructive px-3 py-1.5 text-[11px] font-semibold text-destructive-foreground"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">No connection — uploads and messages will fail until you reconnect</span>
    </div>
  );
}
