import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { BrandMark, ThemeToggle } from '@/components/layout/AppShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export default function OwnerLoginPage() {
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Enter the owner email and password.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn(email, password);
    if (signInError) {
      setSubmitting(false);
      setError(signInError);
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) {
      setSubmitting(false);
      setError('Could not confirm your session. Please try again.');
      return;
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (profileRow?.role !== 'owner') {
      await signOut();
      setSubmitting(false);
      setError('This console is restricted to the platform owner.');
      toast.error('Access denied. Owner credentials required.');
      return;
    }

    setSubmitting(false);
    try {
      sessionStorage.setItem('mychuo_admin_unlock', String(Date.now() + 30 * 60_000));
    } catch {
      /* storage unavailable */
    }
    toast.success('Owner session verified.');
    navigate('/admin');
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted">
      <header className="flex items-center justify-between px-4 py-4 md:px-10">
        <BrandMark />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-12 md:items-center">
        <div className="w-full max-w-sm">
          <Card className="overflow-hidden rounded-xl border-border bg-card p-0">
            <div className="flex items-center gap-2 border-b border-border bg-foreground px-5 py-3 text-background">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em]">
                Owner console
              </span>
            </div>

            <div className="p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                <Lock className="h-5 w-5" />
              </span>
              <h1 className="mt-4 text-2xl text-foreground">Restricted access</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Sign in with the platform owner account to open the administration console.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                {error ? (
                  <Alert variant="destructive" className="rounded-xl">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="owner-email">Owner email</Label>
                  <Input
                    id="owner-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="owner@mychuo.tz"
                    className="px-3"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="owner-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="owner-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Owner password"
                      className="px-3 pr-11"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying…
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Enter console
                    </>
                  )}
                </Button>
              </form>

              <Separator className="my-5" />

              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to member sign in
              </Link>
            </div>
          </Card>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Administrator privileges are assigned server-side and cannot be requested through
            registration. Every owner sign-in is recorded in the platform activity log.
          </p>
          <p className="ed-meta mt-4">MY CHUO · Owner console · Tanzania</p>
        </div>
      </main>
    </div>
  );
}
