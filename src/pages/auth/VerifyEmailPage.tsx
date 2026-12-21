import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { BrandMark, ThemeToggle } from '@/components/layout/AppShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

const PENDING_KEY = 'mychuo_pending_verification';

function readPending(): { email?: string; code?: string } | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { email?: string; code?: string };
  } catch {
    return null;
  }
}

async function readFunctionError(error: unknown, fallback: string): Promise<string> {
  const context = (error as { context?: Response } | null)?.context;
  try {
    const raw = await context?.text?.();
    if (raw) {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) return parsed.error;
    }
  } catch {
    /* response body was not JSON */
  }
  const message = (error as { message?: string } | null)?.message;
  if (message && !message.toLowerCase().includes('non-2xx')) return message;
  return fallback;
}

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const { profile, refreshProfile, signOut } = useAuth();
  const [email, setEmail] = useState(() => readPending()?.email ?? '');
  const [issuedCode, setIssuedCode] = useState<string | null>(() => readPending()?.code ?? null);
  const [code, setCode] = useState('');
  const [showEmailField, setShowEmailField] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!email && profile?.email) setEmail(profile.email);
  }, [email, profile?.email]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Enter the email address you registered with.');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    setSubmitting(true);
    const { data, error: invokeError } = await supabase.functions.invoke('verify-email', {
      body: { email: cleanEmail, code },
    });

    if (invokeError) {
      const message = await readFunctionError(
        invokeError,
        'Could not verify that code. Please try again.',
      );
      setSubmitting(false);
      setError(message);
      return;
    }

    const payload = data as { already_verified?: boolean } | null;
    sessionStorage.removeItem(PENDING_KEY);
    setSubmitting(false);

    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      await refreshProfile();
      toast.success(
        payload?.already_verified ? 'Your email is already verified.' : 'Email verified. Welcome to MY CHUO.',
      );
      navigate('/');
      return;
    }

    toast.success('Email verified. Sign in to continue.');
    navigate('/login');
  };

  const handleResend = async () => {
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Enter the email address you registered with.');
      return;
    }

    setResending(true);
    const { data, error: invokeError } = await supabase.functions.invoke('verify-email', {
      body: { email: cleanEmail, resend: true },
    });
    setResending(false);

    if (invokeError) {
      const message = await readFunctionError(invokeError, 'Could not resend the code.');
      setError(message);
      return;
    }

    const nextCode = (data as { verification_code?: string } | null)?.verification_code ?? null;
    if (nextCode) {
      setIssuedCode(nextCode);
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email: cleanEmail, code: nextCode }));
      setCode('');
      toast.success('A new verification code has been issued.');
    } else {
      toast.success('Your email is already verified.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="flex items-center justify-between px-4 py-4 md:px-10">
        <BrandMark />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-12 md:items-center">
        <div className="w-full max-w-md">
          <div className="sig-masthead-rule" />
          <p className="ed-meta mt-3">Step 2 of 2 · Confirm your email</p>

          <Card className="mt-4 rounded-xl border-border bg-card p-6 md:p-8">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <MailCheck className="h-5 w-5" />
            </span>
            <h1 className="mt-4 text-2xl text-foreground md:text-3xl">Verify your email</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {email
                ? `Enter the 6-digit code issued for ${email} to activate your account.`
                : 'Enter the email you registered with and the 6-digit code issued for it.'}
            </p>

            {issuedCode ? (
              <div className="mt-5 rounded-xl border border-dashed border-border bg-muted p-4">
                <p className="ed-meta">Environment notice</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Email delivery is not configured in this environment. Your verification code is:
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tracking-[0.35em] text-foreground">
                  {issuedCode}
                </p>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {error ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              {!email || showEmailField ? (
                <div className="space-y-1.5">
                  <Label htmlFor="verify-email">Email</Label>
                  <Input
                    id="verify-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@student.ac.tz"
                    className="px-3"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowEmailField(true)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Use a different email address
                </button>
              )}

              <div className="space-y-2">
                <Label htmlFor="verify-code">Verification code</Label>
                <InputOTP
                  id="verify-code"
                  maxLength={6}
                  value={code}
                  onChange={(value) => setCode(value.replace(/\D/g, ''))}
                  containerClassName="justify-center"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying…
                  </>
                ) : (
                  <>
                    Verify email
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleResend}
                disabled={resending}
              >
                {resending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending…
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Resend code
                  </>
                )}
              </Button>
            </form>

            <Separator className="my-6" />

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
              <Link to="/login" className="text-xs font-medium text-primary hover:underline">
                Back to sign in
              </Link>
            </div>
          </Card>

          <p className="ed-meta mt-6 text-center">MY CHUO · Student network · Tanzania</p>
        </div>
      </main>
    </div>
  );
}
