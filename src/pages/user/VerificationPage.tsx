import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Upload,
  UserX,
  XCircle,
} from 'lucide-react';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import { fetchMyVerification, submitVerification, uploadMedia } from '@/services/api';
import type { Profile, VerificationRequest } from '@/types/types';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { dateTime, shortDate } from '@/lib/format';
import { toast } from 'sonner';

const REASON_MIN = 30;

function VerificationForm({
  profile,
  onSubmitted,
}: {
  profile: Profile;
  onSubmitted: () => Promise<void>;
}) {
  const { refreshProfile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (fullName.trim().length < 3) {
      toast.error('Enter your full name as it appears on your student ID');
      return;
    }
    if (studentId.trim().length < 3) {
      toast.error('Enter your student registration number');
      return;
    }
    if (reason.trim().length < REASON_MIN) {
      toast.error(`Please write at least ${REASON_MIN} characters explaining why you need verification`);
      return;
    }

    setBusy(true);
    try {
      let documentUrl: string | null = null;
      if (file) {
        documentUrl = await uploadMedia('verification-docs', profile.id, file);
      }
      await submitVerification({
        userId: profile.id,
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        reason: reason.trim(),
        documentUrl,
      });
      await refreshProfile();
      toast.success('Verification request submitted for review');
      setFullName('');
      setStudentId('');
      setReason('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      await onSubmitted();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit the verification request');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Verification application</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          The platform owner reviews every request manually. Incomplete applications are rejected.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="full-name">Full name</Label>
        <Input
          id="full-name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="As written on your student ID"
          maxLength={80}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="student-id">Student ID / registration number</Label>
        <Input
          id="student-id"
          value={studentId}
          onChange={(event) => setStudentId(event.target.value)}
          placeholder="e.g. 2023-04-01234"
          maxLength={40}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="reason">Why do you need verification?</Label>
          <span className="text-xs text-muted-foreground">
            {reason.trim().length}/{REASON_MIN} min
          </span>
        </div>
        <Textarea
          id="reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={4}
          maxLength={600}
          placeholder="Explain how you contribute to your campus community and why the badge helps."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="document">Supporting document (optional)</Label>
        <input
          ref={fileRef}
          id="document"
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
          >
            <Upload className="mr-1.5 h-4 w-4" /> Choose file
          </Button>
          <span className="min-w-0 truncate text-xs text-muted-foreground">
            {file ? file.name : 'Student ID photo or admission letter'}
          </span>
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-1.5 h-4 w-4" />}
        Submit for review
      </Button>
    </form>
  );
}

export default function VerificationPage() {
  const { profile, loading, refreshProfile } = useAuth();
  const [request, setRequest] = useState<VerificationRequest | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const loadStatus = async () => {
    if (!profile) return;
    try {
      const row = await fetchMyVerification(profile.id);
      setRequest(row);
    } catch {
      setRequest(null);
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    if (!profile) {
      setStatusLoading(false);
      return;
    }
    let active = true;
    setStatusLoading(true);
    fetchMyVerification(profile.id)
      .then((row) => {
        if (active) setRequest(row);
      })
      .catch(() => {
        if (active) setRequest(null);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile?.id]);

  const status = request?.status ?? profile?.verification_state ?? 'none';

  return (
    <AppShell>
      <PageHeader title="Verification" subtitle="Student badge and application status" icon={BadgeCheck} />
      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-4">
        {loading || statusLoading ? (
          <LoadingBlock label="Checking your verification status" />
        ) : !profile ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={UserX}
              title="Sign in required"
              description="Sign in to apply for verification."
              action={
                <Button asChild size="sm">
                  <Link to="/login">Go to sign in</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* ------------------------------ status ------------------------------ */}
            {status === 'approved' ? (
              <section className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <CheckCircle2 className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-base font-bold text-foreground">Verified student</h2>
                      <VerifiedBadge verified size={18} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground text-pretty">
                      Your account carries the MY CHUO verification badge. It appears next to your username
                      everywhere on the platform.
                    </p>
                    {request?.reviewed_at ? (
                      <p className="ed-meta mt-2">Approved {shortDate(request.reviewed_at)}</p>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : status === 'pending' ? (
              <section className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <Clock className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground">Request under review</h2>
                    <p className="mt-1 text-sm text-muted-foreground text-pretty">
                      The platform owner is reviewing your application. You will be notified once a decision
                      is made.
                    </p>
                    {request?.created_at ? (
                      <p className="ed-meta mt-2">Submitted {dateTime(request.created_at)}</p>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : status === 'rejected' ? (
              <section className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-destructive">
                    <XCircle className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground">Application not approved</h2>
                    <p className="mt-1 text-sm text-muted-foreground text-pretty">
                      {request?.rejection_reason ?? 'The platform owner did not approve this request.'}
                    </p>
                    {request?.reviewed_at ? (
                      <p className="ed-meta mt-2">Reviewed {shortDate(request.reviewed_at)}</p>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <FileText className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground">Not verified yet</h2>
                    <p className="mt-1 text-sm text-muted-foreground text-pretty">
                      Submit an application to request the student verification badge.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* ------------------------------- form ------------------------------- */}
            {status === 'none' || status === 'rejected' ? (
              <VerificationForm profile={profile} onSubmitted={loadStatus} />
            ) : null}

            {/* ---------------------------- explanation --------------------------- */}
            <section className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">How badges work</h2>
              </div>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  Badges are granted only by the MY CHUO platform owner after a manual review.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  You cannot assign a badge to yourself, and no payment or shortcut can unlock one.
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  Providing false student details leads to rejection and may suspend your account.
                </li>
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Current status:{' '}
                <span className="font-semibold text-foreground">
                  {status === 'none'
                    ? 'Not applied'
                    : status === 'pending'
                      ? 'Pending review'
                      : status === 'approved'
                        ? 'Approved'
                        : 'Rejected'}
                </span>
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 px-0"
                onClick={() => {
                  refreshProfile();
                  loadStatus();
                }}
              >
                Refresh status
              </Button>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
