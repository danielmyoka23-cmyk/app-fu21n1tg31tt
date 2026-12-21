import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import { fetchActiveColleges } from '@/services/api';
import type { College } from '@/types/types';
import { BrandMark, ThemeToggle } from '@/components/layout/AppShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const PENDING_KEY = 'mychuo_pending_verification';
const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VALUE_LINES = [
  {
    title: 'Pick your college',
    body: 'Your feed is built around your own campus community, not a generic timeline.',
  },
  {
    title: 'Be yourself',
    body: 'A username, a short bio and the people you actually study with every day.',
  },
  {
    title: 'Stay in the loop',
    body: 'Announcements, stories and study groups from your chuo in one place.',
  },
];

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

export default function RegisterPage() {
  const navigate = useNavigate();
  const [colleges, setColleges] = useState<College[]>([]);
  const [loadingColleges, setLoadingColleges] = useState(true);
  const [collegeOpen, setCollegeOpen] = useState(false);
  const [collegeId, setCollegeId] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchActiveColleges()
      .then((rows) => {
        if (active) setColleges(rows);
      })
      .catch(() => {
        if (active) toast.error('Could not load the list of institutions.');
      })
      .finally(() => {
        if (active) setLoadingColleges(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedCollege = colleges.find((college) => college.id === collegeId) ?? null;
  const usernameValid = USERNAME_PATTERN.test(username);
  const passwordValid = password.length >= 8;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!collegeId) {
      setError('Select your college or university.');
      return;
    }
    if (!usernameValid) {
      setError('Usernames must be 3–30 characters using letters, numbers or underscores.');
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (!passwordValid) {
      setError('Passwords must be at least 8 characters long.');
      return;
    }
    if (!agreed) {
      setError('Accept the User Agreement and Privacy Policy to continue.');
      return;
    }

    setSubmitting(true);
    const cleanEmail = email.trim().toLowerCase();
    const { data, error: invokeError } = await supabase.functions.invoke('register-user', {
      body: {
        username: username.trim(),
        email: cleanEmail,
        password,
        college_id: collegeId,
      },
    });

    if (invokeError) {
      const message = await readFunctionError(invokeError, 'Registration failed. Please try again.');
      setSubmitting(false);
      setError(message);
      toast.error(message);
      return;
    }

    const code = (data as { verification_code?: string } | null)?.verification_code ?? '';
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email: cleanEmail, code }));
    setSubmitting(false);
    toast.success('Account created. Verify your email to continue.');
    navigate('/verify-email');
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="relative hidden w-[46%] shrink-0 flex-col justify-between overflow-hidden border-r border-border bg-secondary p-10 md:flex">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-border/70" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-border/70" />

        <div className="relative">
          <BrandMark />
          <div className="sig-masthead-rule mt-6" />
          <p className="ed-meta mt-4">New member · Tanzania</p>
          <h2 className="mt-6 max-w-sm text-4xl leading-[1.1] text-foreground">
            Your campus is already here.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Create your MY CHUO account with your college and join the students around you.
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
          <p className="ed-meta mt-3">Four fields · One campus · No noise</p>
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
              <p className="ed-meta">Create account</p>
              <h1 className="mt-2 text-2xl text-foreground md:text-3xl">Join MY CHUO</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Four details and you are in. Your college shapes your feed.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error ? (
                  <Alert variant="destructive" className="rounded-xl">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="register-college">College or university</Label>
                  <Popover open={collegeOpen} onOpenChange={setCollegeOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        id="register-college"
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={collegeOpen}
                        className="w-full justify-between px-2 font-normal"
                      >
                        <span
                          className={cn(
                            'truncate text-left',
                            selectedCollege ? 'text-foreground' : 'text-muted-foreground',
                          )}
                        >
                          {selectedCollege
                            ? selectedCollege.name
                            : loadingColleges
                              ? 'Loading institutions…'
                              : 'Search your institution'}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-[var(--radix-popover-trigger-width)] p-0"
                    >
                      <Command>
                        <CommandInput placeholder="Search by name or region…" />
                        <CommandList>
                          <CommandEmpty>No institution found.</CommandEmpty>
                          <CommandGroup>
                            {colleges.map((college) => (
                              <CommandItem
                                key={college.id}
                                value={`${college.name} ${college.short_name ?? ''} ${college.region ?? ''} ${college.id}`}
                                onSelect={() => {
                                  setCollegeId(college.id);
                                  setCollegeOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4 shrink-0',
                                    collegeId === college.id ? 'opacity-100' : 'opacity-0',
                                  )}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm text-foreground">{college.name}</p>
                                  <p className="ed-meta truncate">
                                    {[college.short_name, college.region]
                                      .filter(Boolean)
                                      .join(' · ') || 'Tanzania'}
                                  </p>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-username">Username</Label>
                  <Input
                    id="register-username"
                    autoComplete="username"
                    placeholder="e.g. amina_dsm"
                    className="px-3"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                  {username.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      3–30 characters. Letters, numbers and underscores only.
                    </p>
                  ) : (
                    <p
                      className={cn(
                        'flex items-center gap-1 text-xs',
                        usernameValid ? 'text-primary' : 'text-destructive',
                      )}
                    >
                      {usernameValid ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <AlertCircle className="h-3 w-3" />
                      )}
                      {usernameValid
                        ? 'Username format looks good.'
                        : 'Use 3–30 letters, numbers or underscores.'}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-email">Email</Label>
                  <Input
                    id="register-email"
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
                  <Label htmlFor="register-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="register-password"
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
                  <p
                    className={cn(
                      'text-xs',
                      password.length === 0
                        ? 'text-muted-foreground'
                        : passwordValid
                          ? 'text-primary'
                          : 'text-destructive',
                    )}
                  >
                    {password.length === 0
                      ? 'Minimum 8 characters.'
                      : passwordValid
                        ? 'Password length is fine.'
                        : `${8 - password.length} more character${8 - password.length === 1 ? '' : 's'} needed.`}
                  </p>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted p-3">
                  <Checkbox
                    id="register-agreement"
                    checked={agreed}
                    onCheckedChange={(value) => setAgreed(value === true)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <Label
                      htmlFor="register-agreement"
                      className="text-sm font-normal leading-relaxed text-muted-foreground"
                    >
                      I accept the User Agreement and Privacy Policy.
                    </Label>
                    <button
                      type="button"
                      onClick={() => setAgreementOpen(true)}
                      className="mt-1 text-xs font-medium text-primary hover:underline"
                    >
                      Read the short version
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account…
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Create account
                    </>
                  )}
                </Button>
              </form>

              <Separator className="my-6" />

              <p className="text-sm text-muted-foreground">
                Already a member?{' '}
                <Link to="/login" className="font-medium text-primary hover:underline">
                  Sign in
                </Link>
              </p>
            </Card>

            <p className="ed-meta mt-6 text-center">MY CHUO · Student network · Tanzania</p>
          </div>
        </main>
      </div>

      <Dialog open={agreementOpen} onOpenChange={setAgreementOpen}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>User Agreement &amp; Privacy Policy</DialogTitle>
            <DialogDescription>
              Short summaries. The full documents are available from the platform owner.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div>
              <p className="ed-meta">User agreement</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                Be respectful to other students, post only what you have the right to share, and do
                not impersonate anyone or harass other members.
              </p>
            </div>
            <Separator />
            <div>
              <p className="ed-meta">Privacy policy</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                We store your username, email and college to run your account. Your email is never
                shown publicly and your data is not sold to third parties.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                setAgreed(true);
                setAgreementOpen(false);
              }}
            >
              Accept and close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
