import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import { BrandMark, ThemeToggle } from '@/components/layout/AppShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Enter the email address linked to your account.');
      return;
    }

    setSubmitting(true);
    const { data, error: invokeError } = await supabase.functions.invoke('password-reset', {
      body: { action: 'request', email: cleanEmail },
    });
    setSubmitting(false);

    if (invokeError) {
      const message = await readFunctionError(invokeError, 'Could not issue a reset code.');
      setError(message);
      return;
    }

    const resetCode = (data as { reset_code?: string } | null)?.reset_code ?? null;
    setIssuedCode(resetCode);
    setEmail(cleanEmail);
    setStep(2);
    toast.success('Reset code issued. Set a new password below.');
  };

  const handleConfirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit reset code.');
      return;
    }
    if (password.length < 8) {
      setError('Passwords must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error: invokeError } = await supabase.functions.invoke('password-reset', {
      body: { action: 'confirm', email: email.trim().toLowerCase(), code, password },
    });
    setSubmitting(false);

    if (invokeError) {
      const message = await readFunctionError(invokeError, 'Could not update your password.');
      setError(message);
      return;
    }

    toast.success('Password updated. Sign in with your new password.');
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
          <p className="ed-meta mt-3">
            {step === 1 ? 'Step 1 of 2 · Request a code' : 'Step 2 of 2 · Set a new password'}
          </p>

          <Card className="mt-4 rounded-xl border-border bg-card p-6 md:p-8">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <KeyRound className="h-5 w-5" />
            </span>
            <h1 className="mt-4 text-2xl text-foreground md:text-3xl">
              {step === 1 ? 'Reset your password' : 'Choose a new password'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {step === 1
                ? 'Enter the email linked to your MY CHUO account and we will issue a 6-digit reset code.'
                : `Enter the code issued for ${email} and choose a new password.`}
            </p>

            {step === 2 && issuedCode ? (
              <div className="mt-5 rounded-xl border border-dashed border-border bg-muted p-4">
                <p className="ed-meta">Environment notice</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Email delivery is not configured in this environment. Your reset code is:
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tracking-[0.35em] text-foreground">
                  {issuedCode}
                </p>
              </div>
            ) : null}

            {error ? (
              <Alert variant="destructive" className="mt-5 rounded-xl">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            {step === 1 ? (
              <form onSubmit={handleRequest} className="mt-5 space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@student.ac.tz"
                    className="px-3"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending code…
                    </>
                  ) : (
                    <>
                      Send reset code
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleConfirm} className="mt-5 space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="reset-code">Reset code</Label>
                  <InputOTP
                    id="reset-code"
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

                <div className="space-y-1.5">
                  <Label htmlFor="reset-password">New password</Label>
                  <div className="relative">
                    <Input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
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

                <div className="space-y-1.5">
                  <Label htmlFor="reset-confirm">Confirm new password</Label>
                  <Input
                    id="reset-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Repeat your new password"
                    className="px-3"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                  {confirmPassword.length > 0 && confirmPassword !== password ? (
                    <p className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      The two passwords do not match.
                    </p>
                  ) : null}
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Updating password…
                    </>
                  ) : (
                    <>
                      Update password
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setStep(1);
                    setCode('');
                    setPassword('');
                    setConfirmPassword('');
                    setError(null);
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Use a different email
                </Button>
              </form>
            )}

            <Separator className="my-6" />

            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </Card>

          <p className="ed-meta mt-6 text-center">MY CHUO · Student network · Tanzania</p>
        </div>
      </main>
    </div>
  );
}
