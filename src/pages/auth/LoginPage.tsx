import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { BrandMark, ThemeToggle } from '@/components/layout/AppShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

const VALUE_LINES = [
  {
    title: 'Your campus first',
    body: 'Join with your college and see what is happening on your own campus before anywhere else.',
  },
  {
    title: 'Real student voices',
    body: 'Posts, stories and study notes from the people who sit in the same lecture halls as you.',
  },
  {
    title: 'One network, every chuo',
    body: 'From Dar es Salaam to Dodoma, stay connected with students across the country.',
  },
];

export default function LoginPage() {
  const { signIn } = useAuth();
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
      setError('Enter your email and password to continue.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn(email, password);
    setSubmitting(false);

    if (signInError) {
      setError(signInError);
      return;
    }

    toast.success('Welcome back to MY CHUO.');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="relative hidden w-[46%] shrink-0 flex-col justify-between overflow-hidden border-r border-border bg-secondary p-10 md:flex">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-border/70" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-border/70" />

        <div className="relative">
          <BrandMark />
          <div className="sig-masthead-rule mt-6" />
          <p className="ed-meta mt-4">Issue 01 · Tanzania</p>
          <h2 className="mt-6 max-w-sm text-4xl leading-[1.1] text-foreground">
            The campus is the conversation.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            MY CHUO is the student network for Tanzania — one feed for every college, from
            first-years to finalists.
          </p>
        </div>

        <ul className="relative mt-10 space-y-5">
          {VALUE_LINES.map((line, index) => (
            <li key={line.title} className="flex gap-3">
              <span className="ed-meta mt-1 w-6 shrink-0">0{index + 1}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{line.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{line.body}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="relative mt-10">
          <div className="sig-masthead-rule" />
          <p className="ed-meta mt-3">Verified campuses · Student voices · Built in Tanzania</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-4 py-4 md:px-10">
          <div className="md:hidden">
            <BrandMark />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-start justify-center px-4 pb-12 md:items-center md:px-10">
          <div className="w-full max-w-md">
            <Card className="rounded-xl border-border bg-card p-6 md:p-8">
              <p className="ed-meta">Member access</p>
              <h1 className="mt-2 text-2xl text-foreground md:text-3xl">Welcome back</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Sign in to pick up where your campus left off.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error ? (
                  <Alert variant="destructive" className="rounded-xl">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@student.ac.tz"
                    className="px-3"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Your password"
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
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <Separator className="my-6" />

              <p className="text-sm text-muted-foreground">
                New to MY CHUO?{' '}
                <Link to="/register" className="font-medium text-primary hover:underline">
                  Create an account
                </Link>
              </p>
            </Card>

            <div className="mt-6 flex items-center justify-end gap-3">
              <p className="ed-meta">MY CHUO · 2026</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
