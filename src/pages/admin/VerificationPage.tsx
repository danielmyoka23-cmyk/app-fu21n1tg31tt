import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { adminFetchVerifications, adminLog, adminReviewVerification } from '@/services/api';
import type { VerificationRequest, VerificationState } from '@/types/types';
import { dateTime, shortDate } from '@/lib/format';

type Filter = 'pending' | 'approved' | 'rejected' | 'all';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

function statusBadgeClass(status: VerificationState) {
  if (status === 'approved') return 'border-transparent bg-secondary text-primary';
  if (status === 'rejected') return 'border-transparent bg-destructive/10 text-destructive';
  return 'border-transparent bg-muted text-foreground';
}

async function openDocument(url: string) {
  const marker = '/verification-docs/';
  const index = url.indexOf(marker);
  const path = index >= 0 ? decodeURIComponent(url.slice(index + marker.length)) : null;
  if (!path) {
    window.open(url, '_blank', 'noreferrer');
    return;
  }
  const { data, error } = await supabase.storage.from('verification-docs').createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) {
    toast.error('Could not open the document.');
    return;
  }
  window.open(data.signedUrl, '_blank', 'noreferrer');
}

export default function VerificationPage() {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<Filter>('pending');
  const [rejectTarget, setRejectTarget] = useState<VerificationRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await adminFetchVerifications();
      setRequests(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load verification requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(
    () => ({
      pending: requests.filter((request) => request.status === 'pending').length,
      approved: requests.filter((request) => request.status === 'approved').length,
      rejected: requests.filter((request) => request.status === 'rejected').length,
      all: requests.length,
    }),
    [requests],
  );

  const visible = useMemo(
    () => (filter === 'all' ? requests : requests.filter((request) => request.status === filter)),
    [requests, filter],
  );

  const handleApprove = async (request: VerificationRequest) => {
    setBusy(true);
    try {
      await adminReviewVerification(request.id, true, '');
      await adminLog(
        'verification_approved',
        'verification',
        request.id,
        `Approved verification for @${request.user?.username ?? request.full_name}`,
      );
      toast.success(`@${request.user?.username ?? request.full_name} is now verified`);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not approve request');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 10) {
      toast.error('Give a rejection reason of at least 10 characters');
      return;
    }
    setBusy(true);
    try {
      await adminReviewVerification(rejectTarget.id, false, rejectReason.trim());
      await adminLog(
        'verification_rejected',
        'verification',
        rejectTarget.id,
        `Rejected verification for @${rejectTarget.user?.username ?? rejectTarget.full_name}: ${rejectReason.trim()}`,
      );
      toast.success('Verification request rejected');
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not reject request');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Verification requests"
      description="Review student IDs and grant the blue badge"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              variant={filter === item.value ? 'default' : 'outline'}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span className="ml-1.5 rounded-full bg-background/20 px-1.5 text-xs">{counts[item.value]}</span>
            </Button>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs text-foreground text-pretty">
            Approving a request grants the blue verified badge platform-wide. Only approve students whose name and
            student ID match a recognised institution.
          </p>
        </div>

        {loading ? (
          <LoadingBlock label="Loading verification requests" />
        ) : visible.length === 0 ? (
          <AdminSectionCard title="Requests" className="min-w-0">
            <EmptyState
              icon={BadgeCheck}
              title={filter === 'pending' ? 'No pending requests' : 'Nothing in this queue'}
              description={
                filter === 'pending'
                  ? 'Every verification request has been reviewed. New submissions will appear here.'
                  : 'Try another filter to see reviewed requests.'
              }
            />
          </AdminSectionCard>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visible.map((request) => (
              <AdminSectionCard
                key={request.id}
                title={`@${request.user?.username ?? request.full_name}`}
                description={`Submitted ${shortDate(request.created_at)}`}
                className="min-w-0"
                action={
                  <Badge className={statusBadgeClass(request.status)}>
                    {request.status === 'pending'
                      ? 'Pending'
                      : request.status === 'approved'
                        ? 'Approved'
                        : request.status === 'rejected'
                          ? 'Rejected'
                          : 'Not submitted'}
                  </Badge>
                }
              >
                <div className="space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar src={request.user?.avatar_url} name={request.user?.username} size={44} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-sm font-semibold text-foreground">
                        <span className="truncate">@{request.user?.username ?? 'unknown'}</span>
                        <VerifiedBadge verified={request.user?.is_verified} size={14} />
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {request.user?.college?.name ?? 'Institution not set'}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-muted p-2">
                      <dt className="text-muted-foreground">Full name</dt>
                      <dd className="truncate font-medium text-foreground">{request.full_name}</dd>
                    </div>
                    <div className="rounded-lg bg-muted p-2">
                      <dt className="text-muted-foreground">Student ID</dt>
                      <dd className="truncate font-medium text-foreground">{request.student_id}</dd>
                    </div>
                  </dl>

                  <div>
                    <p className="text-xs font-semibold text-foreground">Reason</p>
                    <p className="text-xs text-muted-foreground text-pretty">{request.reason}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5" />
                      {request.user?.college?.short_name ?? 'No short name'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" />
                      {dateTime(request.created_at)}
                    </span>
                    {request.document_url ? (
                      <button
                        type="button"
                        onClick={() => openDocument(request.document_url as string)}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View document
                      </button>
                    ) : (
                      <span>No document attached</span>
                    )}
                  </div>

                  {request.rejection_reason ? (
                    <div className="rounded-lg bg-destructive/10 p-2.5">
                      <p className="text-xs font-semibold text-destructive">Rejection reason</p>
                      <p className="text-xs text-foreground text-pretty">{request.rejection_reason}</p>
                    </div>
                  ) : null}

                  {request.status === 'pending' ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => void handleApprove(request)}
                        disabled={busy}
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setRejectTarget(request);
                          setRejectReason('');
                        }}
                        disabled={busy}
                      >
                        <XCircle className="mr-1.5 h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Reviewed {request.reviewed_at ? dateTime(request.reviewed_at) : 'previously'}.
                    </p>
                  )}
                </div>
              </AdminSectionCard>
            ))}
          </div>
        )}
      </div>

      <Dialog open={rejectTarget !== null} onOpenChange={(open) => { if (!open) setRejectTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject verification request</DialogTitle>
            <DialogDescription>
              Explain why @{rejectTarget?.user?.username ?? rejectTarget?.full_name} could not be verified. The student
              sees this reason and can submit again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason">Rejection reason</Label>
            <Textarea
              id="reject-reason"
              rows={4}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="At least 10 characters, e.g. student ID does not match the institution record"
            />
            <p className="text-xs text-muted-foreground">{rejectReason.trim().length}/10 characters minimum</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleReject()}
              disabled={busy || rejectReason.trim().length < 10}
            >
              Reject request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
