import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  Flag,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  ShieldOff,
  Sun,
  UserX,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import {
  fetchBlockedUsers,
  fetchPlatformSettings,
  submitReport,
  unblockUser,
  updateProfile,
} from '@/services/api';
import type { PlatformSettings, Profile } from '@/types/types';
import { UserAvatar } from '@/components/user/UserAvatar';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useLikeSound } from '@/lib/chatAppearance';
import { Textarea } from '@/components/ui/textarea';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

type NotifyKey =
  | 'notify_likes'
  | 'notify_comments'
  | 'notify_follows'
  | 'notify_messages'
  | 'notify_announcements';

const NOTIFY_ROWS: { key: NotifyKey; title: string; description: string }[] = [
  { key: 'notify_likes', title: 'Likes', description: 'When someone likes one of your posts.' },
  { key: 'notify_comments', title: 'Comments and replies', description: 'When someone comments on your posts.' },
  { key: 'notify_follows', title: 'Follows', description: 'New followers and follow requests.' },
  { key: 'notify_messages', title: 'Messages', description: 'New direct messages from classmates.' },
  { key: 'notify_announcements', title: 'Announcements', description: 'Official updates from the platform owner.' },
];

const FAQS = [
  {
    value: 'verification',
    question: 'How do I get a verified badge?',
    answer:
      'Open Verification from your profile and submit your full name, student registration number and a short reason. The platform owner reviews every request manually. Badges cannot be bought or self-assigned.',
  },
  {
    value: 'privacy',
    question: 'Who can see my posts?',
    answer:
      'Public accounts are visible to every student on MY CHUO. Private accounts only show posts to accepted followers, and new followers must send a request you can accept or decline.',
  },
  {
    value: 'reporting',
    question: 'How do I report a post or an account?',
    answer:
      'Use the overflow menu on a post or profile and choose Report. Pick the closest reason and add details. Reports go straight to the platform owner and are reviewed as soon as possible.',
  },
  {
    value: 'messaging',
    question: 'What are the messaging rules?',
    answer:
      'You can start a conversation with students who follow you or with accounts that accept messages. Harassment, spam and sharing other people’s private information are not allowed.',
  },
  {
    value: 'suspension',
    question: 'Why was my account suspended?',
    answer:
      'Accounts are suspended for breaking the community guidelines, for impersonation or for repeated reports. If you believe this was a mistake, use Report a problem below to contact the platform owner.',
  },
];

function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground text-pretty">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  );
}

function SettingsContent({ profile }: { profile: Profile }) {
  const { refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const likeSound = useLikeSound();

  const [isPrivate, setIsPrivate] = useState(profile.is_private);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [prefs, setPrefs] = useState<Record<NotifyKey, boolean>>({
    notify_likes: profile.notify_likes,
    notify_comments: profile.notify_comments,
    notify_follows: profile.notify_follows,
    notify_messages: profile.notify_messages,
    notify_announcements: profile.notify_announcements,
  });

  const [blocked, setBlocked] = useState<Profile[]>([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordStep, setPasswordStep] = useState<'request' | 'confirm'>('request');
  const [resetCode, setResetCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    setBlockedLoading(true);
    fetchBlockedUsers(profile.id)
      .then((rows) => {
        if (active) setBlocked(rows);
      })
      .catch(() => {
        if (active) setBlocked([]);
      })
      .finally(() => {
        if (active) setBlockedLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile.id]);

  useEffect(() => {
    let active = true;
    fetchPlatformSettings()
      .then((row) => {
        if (active) setSettings(row);
      })
      .catch(() => {
        if (active) setSettings(null);
      })
      .finally(() => {
        if (active) setSettingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const togglePrivacy = async (value: boolean) => {
    setIsPrivate(value);
    setPrivacyBusy(true);
    try {
      await updateProfile(profile.id, { is_private: value });
      await refreshProfile();
      toast.success(value ? 'Your account is now private' : 'Your account is now public');
    } catch (error) {
      setIsPrivate(!value);
      toast.error(error instanceof Error ? error.message : 'Could not update privacy');
    } finally {
      setPrivacyBusy(false);
    }
  };

  const togglePref = async (key: NotifyKey, value: boolean) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    try {
      const patch: Partial<Pick<Profile, NotifyKey>> = {};
      patch[key] = value;
      await updateProfile(profile.id, patch);
      toast.success('Notification preference saved');
    } catch (error) {
      setPrefs((prev) => ({ ...prev, [key]: !value }));
      toast.error(error instanceof Error ? error.message : 'Could not save the preference');
    }
  };

  const handleUnblock = async (person: Profile) => {
    setUnblockingId(person.id);
    try {
      await unblockUser(profile.id, person.id);
      setBlocked((prev) => prev.filter((row) => row.id !== person.id));
      toast.success(`Unblocked @${person.username}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not unblock this account');
    } finally {
      setUnblockingId(null);
    }
  };

  const requestResetCode = async () => {
    if (!profile.email) {
      toast.error('No email address is linked to this account');
      return;
    }
    setPasswordBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('password-reset', {
        body: { action: 'request', email: profile.email },
      });
      if (error) throw error;
      const payload = (data ?? {}) as { reset_code?: string };
      setResetCode(payload.reset_code ?? null);
      setPasswordStep('confirm');
      toast.success('Reset code generated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not start the password reset');
    } finally {
      setPasswordBusy(false);
    }
  };

  const confirmReset = async () => {
    if (!profile.email) return;
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setPasswordBusy(true);
    try {
      const { error } = await supabase.functions.invoke('password-reset', {
        body: { action: 'confirm', email: profile.email, code: code.trim(), password },
      });
      if (error) throw error;
      toast.success('Password updated. Use it the next time you sign in.');
      setPasswordOpen(false);
      setPasswordStep('request');
      setResetCode(null);
      setCode('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the password');
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleReport = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (reportReason.trim().length < 3) {
      toast.error('Please describe the problem in a few words');
      return;
    }
    setReportBusy(true);
    try {
      await submitReport({
        reporterId: profile.id,
        targetType: 'user',
        targetId: profile.id,
        targetLabel: 'Platform issue',
        reason: reportReason.trim(),
        details: reportDetails.trim(),
      });
      setReportReason('');
      setReportDetails('');
      toast.success('Report sent to the platform owner');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not send the report');
    } finally {
      setReportBusy(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login');
    } catch {
      toast.error('Could not sign out');
      setSigningOut(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* ------------------------------ privacy ------------------------------ */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Account privacy</h2>
        </div>
        <div className="mt-2 divide-y divide-border">
          <ToggleRow
            title={isPrivate ? 'Private account' : 'Public account'}
            description={
              isPrivate
                ? 'Only accepted followers can see your posts. New followers must send a request.'
                : 'Anyone on MY CHUO can see your posts, likes and followers.'
            }
            checked={isPrivate}
            onCheckedChange={togglePrivacy}
            disabled={privacyBusy}
          />
        </div>
      </section>

      {/* --------------------------- notifications --------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Notification preferences</h2>
        </div>
        <div className="mt-2 divide-y divide-border">
          {NOTIFY_ROWS.map((row) => (
            <ToggleRow
              key={row.key}
              title={row.title}
              description={row.description}
              checked={prefs[row.key]}
              onCheckedChange={(value) => togglePref(row.key, value)}
            />
          ))}
        </div>
      </section>

      {/* ----------------------------- blocked ------------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <ShieldOff className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Blocked accounts</h2>
        </div>
        {blockedLoading ? (
          <LoadingBlock label="Loading blocked accounts" />
        ) : blocked.length === 0 ? (
          <EmptyState
            icon={UserX}
            title="No blocked accounts"
            description="Accounts you block will appear here so you can unblock them later."
            className="py-8"
          />
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {blocked.map((person) => (
              <li key={person.id} className="flex items-center gap-3 py-3">
                <UserAvatar src={person.avatar_url} name={person.username} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">@{person.username}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {person.college?.short_name ?? 'MY CHUO'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleUnblock(person)}
                  disabled={unblockingId === person.id}
                >
                  {unblockingId === person.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Unblock'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---------------------------- appearance ----------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Sun className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Appearance</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Choose how MY CHUO looks on this device.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={theme === 'dark' ? 'secondary' : 'default'}
            onClick={() => setTheme('light')}
          >
            <Sun className="mr-1.5 h-4 w-4" /> Light
          </Button>
          <Button
            type="button"
            variant={theme === 'dark' ? 'default' : 'secondary'}
            onClick={() => setTheme('dark')}
          >
            <Moon className="mr-1.5 h-4 w-4" /> Dark
          </Button>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">Like sound</p>
            <p className="text-xs text-muted-foreground">
              Play a short sound when you double-tap a video.
            </p>
          </div>
          <Switch checked={likeSound.enabled} onCheckedChange={likeSound.setEnabled} />
        </div>
      </section>

      {/* ----------------------------- password ------------------------------ */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Password</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Request a reset code, then set a new password without leaving this page.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => {
            setPasswordStep('request');
            setResetCode(null);
            setPasswordOpen(true);
          }}
        >
          Change password
        </Button>
      </section>

      {/* ---------------------------- help center ---------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Help center</h2>
        </div>
        <Accordion type="single" collapsible className="mt-2">
          {FAQS.map((faq) => (
            <AccordionItem key={faq.value} value={faq.value}>
              <AccordionTrigger className="text-left text-sm font-medium">{faq.question}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground text-pretty">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* --------------------------- report problem -------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Report a problem</h2>
        </div>
        <form onSubmit={handleReport} className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="report-reason">What went wrong?</Label>
            <Input
              id="report-reason"
              value={reportReason}
              onChange={(event) => setReportReason(event.target.value)}
              placeholder="e.g. I cannot upload a profile photo"
              maxLength={120}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-details">Details (optional)</Label>
            <Textarea
              id="report-details"
              value={reportDetails}
              onChange={(event) => setReportDetails(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Add anything that helps the platform owner reproduce the issue."
            />
          </div>
          <Button type="submit" size="sm" disabled={reportBusy}>
            {reportBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Send report
          </Button>
        </form>
      </section>

      {/* -------------------------- community rules -------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Community guidelines</h2>
        </div>
        {settingsLoading ? (
          <LoadingBlock label="Loading guidelines" />
        ) : settings?.community_guidelines ? (
          <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground text-pretty">
            {settings.community_guidelines}
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Be respectful to fellow students, avoid spam and never share someone else’s private information.
          </p>
        )}
        {settings?.support_email ? (
          <p className="mt-3 text-xs text-muted-foreground">Support: {settings.support_email}</p>
        ) : null}
      </section>

      {/* ------------------------------ sign out ----------------------------- */}
      <section className="rounded-xl border border-border bg-card p-4">
        <Button
          type="button"
          variant="destructive"
          className="w-full"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          {signingOut ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <LogOut className="mr-1.5 h-4 w-4" />}
          Sign out
        </Button>
      </section>

      {/* --------------------------- password dialog ------------------------- */}
      <Dialog
        open={passwordOpen}
        onOpenChange={(open) => {
          setPasswordOpen(open);
          if (!open) {
            setPasswordStep('request');
            setResetCode(null);
            setCode('');
            setPassword('');
            setConfirmPassword('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>
              {passwordStep === 'request'
                ? 'We will generate a reset code for your account.'
                : 'Enter the reset code and choose a new password.'}
            </DialogDescription>
          </DialogHeader>

          {passwordStep === 'request' ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                A reset code will be generated for <span className="font-medium text-foreground">{profile.email}</span>.
              </p>
              <DialogFooter>
                <Button type="button" onClick={requestResetCode} disabled={passwordBusy}>
                  {passwordBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                  Generate reset code
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-3">
              {resetCode ? (
                <div className="rounded-lg border border-border bg-muted p-3">
                  <p className="ed-meta">Your reset code</p>
                  <p className="mt-1 font-mono text-lg font-bold tracking-widest text-foreground">{resetCode}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Email delivery is not configured, so the code is shown here. Copy it before continuing.
                  </p>
                </div>
              ) : (
                <p className="rounded-lg border border-border bg-muted p-3 text-xs text-muted-foreground">
                  No reset code was returned. Try generating a new one.
                </p>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="reset-code">Reset code</Label>
                <Input
                  id="reset-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="Enter the code"
                  autoComplete="one-time-code"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat the new password"
                  autoComplete="new-password"
                />
              </div>

              <DialogFooter className="gap-2">
                <Button type="button" variant="ghost" onClick={requestResetCode} disabled={passwordBusy}>
                  Resend code
                </Button>
                <Button type="button" onClick={confirmReset} disabled={passwordBusy}>
                  {passwordBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                  Update password
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SettingsPage() {
  const { profile, loading } = useAuth();

  return (
    <AppShell>
      <PageHeader title="Settings" subtitle="Privacy, notifications and account controls" />
      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        {loading ? (
          <LoadingBlock label="Loading settings" />
        ) : profile ? (
          <SettingsContent profile={profile} />
        ) : (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={UserX}
              title="Settings unavailable"
              description="Sign in again to manage your account."
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
