import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Lock, ShieldAlert } from 'lucide-react';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const UNLOCK_KEY = 'mychuo_admin_unlock';
const UNLOCK_MINUTES = 30;

export const ADMIN_LOCK_EVENT = 'mychuo-admin-lock';

function readUnlock(): boolean {
  try {
    const raw = sessionStorage.getItem(UNLOCK_KEY);
    return raw ? Number(raw) > Date.now() : false;
  } catch {
    return false;
  }
}

/**
 * Second factor for the owner console: the session must be re-confirmed with
 * the account password before any admin screen renders. This is a convenience
 * gate on top of the real boundary, which is enforced by Postgres RLS and the
 * owner-only RPCs.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const [unlocked, setUnlocked] = useState(readUnlock);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const lock = () => {
      try {
        sessionStorage.removeItem(UNLOCK_KEY);
      } catch {
        /* storage unavailable */
      }
      setUnlocked(false);
      setPassword('');
      setError('');
    };
    window.addEventListener(ADMIN_LOCK_EVENT, lock);
    return () => window.removeEventListener(ADMIN_LOCK_EVENT, lock);
  }, []);

  const submit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!profile?.email) return;
      setBusy(true);
      setError('');
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: profile.email,
        password,
      });
      setBusy(false);
      if (authError) {
        setError('Incorrect password. The console stays locked.');
        return;
      }
      try {
        sessionStorage.setItem(UNLOCK_KEY, String(Date.now() + UNLOCK_MINUTES * 60_000));
      } catch {
        /* storage unavailable */
      }
      setPassword('');
      setUnlocked(true);
    },
    [password, profile?.email],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile || profile.role !== 'owner') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-destructive" />
          <h1 className="mt-3 text-lg font-bold text-foreground">Restricted area</h1>
          <p className="mt-1 text-sm text-muted-foreground text-pretty">
            This console is reserved for the platform owner.
          </p>
          <Button className="mt-4 w-full" onClick={() => navigate('/')}>
            Back to MY CHUO
          </Button>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary">
              <Lock className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-foreground">Owner console locked</h1>
              <p className="truncate text-xs text-muted-foreground">@{profile.username}</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground text-pretty">
            Confirm your password to open the administration console. The lock returns automatically
            after {UNLOCK_MINUTES} minutes.
          </p>

          <form onSubmit={submit} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-unlock-password">Password</Label>
              <Input
                id="admin-unlock-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="px-2"
                required
              />
            </div>

            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Button type="submit" className="w-full" disabled={busy || password.length === 0}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Unlock console
            </Button>
          </form>

          <Button variant="ghost" className="mt-2 w-full" onClick={() => navigate('/')}>
            Back to MY CHUO
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
