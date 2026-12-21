import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Flag, RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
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
import { adminFetchReports, adminLog, adminUpdateReport } from '@/services/api';
import type { Report, ReportStatus, ReportTarget } from '@/types/types';
import { dateTime, shortDate } from '@/lib/format';

type StatusFilter = 'all' | ReportStatus;
type TargetFilter = 'all' | ReportTarget;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

const TARGET_FILTERS: { value: TargetFilter; label: string }[] = [
  { value: 'all', label: 'All targets' },
  { value: 'user', label: 'Users' },
  { value: 'post', label: 'Posts' },
  { value: 'story', label: 'Stories' },
  { value: 'comment', label: 'Comments' },
  { value: 'message', label: 'Messages' },
];

const STATUS_LABEL: Record<ReportStatus, string> = {
  pending: 'Pending',
  under_review: 'Under review',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

function statusBadgeClass(status: ReportStatus) {
  if (status === 'resolved') return 'border-transparent bg-secondary text-primary';
  if (status === 'rejected') return 'border-transparent bg-muted text-muted-foreground';
  if (status === 'under_review') return 'border-transparent bg-muted text-foreground';
  return 'border-transparent bg-destructive/10 text-destructive';
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [targetFilter, setTargetFilter] = useState<TargetFilter>('all');
  const [selected, setSelected] = useState<Report | null>(null);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await adminFetchReports();
      setReports(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load reports');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: reports.length,
      pending: reports.filter((report) => report.status === 'pending').length,
      under_review: reports.filter((report) => report.status === 'under_review').length,
      resolved: reports.filter((report) => report.status === 'resolved').length,
      rejected: reports.filter((report) => report.status === 'rejected').length,
    }),
    [reports],
  );

  const visible = useMemo(
    () =>
      reports.filter(
        (report) =>
          (statusFilter === 'all' || report.status === statusFilter) &&
          (targetFilter === 'all' || report.target_type === targetFilter),
      ),
    [reports, statusFilter, targetFilter],
  );

  const openReport = (report: Report) => {
    setSelected(report);
    setNote(report.resolution_note ?? '');
  };

  const handleUpdate = async (nextStatus: ReportStatus) => {
    if (!selected) return;
    if (nextStatus !== 'under_review' && note.trim().length < 5) {
      toast.error('Add a resolution note of at least 5 characters');
      return;
    }
    setBusy(true);
    try {
      await adminUpdateReport(selected.id, nextStatus, note.trim());
      await adminLog(
        `report_${nextStatus}`,
        'report',
        selected.id,
        `Report ${selected.id.slice(0, 8)} set to ${nextStatus}${note.trim() ? ` — ${note.trim()}` : ''}`,
      );
      toast.success(`Report marked as ${STATUS_LABEL[nextStatus].toLowerCase()}`);
      setSelected(null);
      setNote('');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update report');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Safety reports"
      description="Investigate reports and record moderation decisions"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <AdminSectionCard title="Filters" description="Filter by status and reported content type" className="min-w-0">
          <div className="space-y-3 p-4">
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((item) => (
                <Button
                  key={item.value}
                  size="sm"
                  variant={statusFilter === item.value ? 'default' : 'outline'}
                  onClick={() => setStatusFilter(item.value)}
                >
                  {item.label}
                  <span className="ml-1.5 rounded-full bg-background/20 px-1.5 text-xs">{counts[item.value]}</span>
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {TARGET_FILTERS.map((item) => (
                <Button
                  key={item.value}
                  size="sm"
                  variant={targetFilter === item.value ? 'secondary' : 'ghost'}
                  onClick={() => setTargetFilter(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </AdminSectionCard>

        <AdminSectionCard title="Report queue" description={`${visible.length} reports shown`} className="min-w-0">
          {loading ? (
            <LoadingBlock label="Loading reports" />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={Flag}
              title="No reports in this view"
              description="Change the status or target filter to see other reports."
            />
          ) : (
            <div className="w-full max-w-full overflow-x-auto bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Report
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Reporter
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Target
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Reason
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Submitted
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Status
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((report) => (
                    <tr key={report.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                        #{report.id.slice(0, 8)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-2">
                          <UserAvatar src={report.reporter?.avatar_url} name={report.reporter?.username} size={26} />
                          <span className="text-foreground">@{report.reporter?.username ?? 'unknown'}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant="secondary" className="capitalize">
                          {report.target_type}
                        </Badge>
                        <span className="ml-2 text-xs text-muted-foreground">{report.target_label}</span>
                      </td>
                      <td className="max-w-[220px] whitespace-nowrap px-4 py-3">
                        <span className="block truncate text-muted-foreground">{report.reason}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{shortDate(report.created_at)}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge className={statusBadgeClass(report.status)}>{STATUS_LABEL[report.status]}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => openReport(report)}>
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Report #{selected?.id.slice(0, 8)}</DialogTitle>
            <DialogDescription>
              Submitted {selected ? dateTime(selected.created_at) : ''} by @{selected?.reporter?.username ?? 'unknown'}
            </DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-muted p-2.5">
                  <p className="text-muted-foreground">Target type</p>
                  <p className="font-medium capitalize text-foreground">{selected.target_type}</p>
                </div>
                <div className="rounded-lg bg-muted p-2.5">
                  <p className="text-muted-foreground">Target</p>
                  <p className="truncate font-medium text-foreground">{selected.target_label}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-foreground">Reason</p>
                <p className="text-sm text-foreground text-pretty">{selected.reason}</p>
              </div>

              {selected.details ? (
                <div>
                  <p className="text-xs font-semibold text-foreground">Details</p>
                  <p className="text-sm text-muted-foreground text-pretty">{selected.details}</p>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <Badge className={statusBadgeClass(selected.status)}>{STATUS_LABEL[selected.status]}</Badge>
                {selected.target_type === 'post' ? (
                  <Link
                    to={`/post/${selected.target_id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View reported content
                  </Link>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="resolution-note">Resolution note</Label>
                <Textarea
                  id="resolution-note"
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Record what you found and the action taken"
                />
                <p className="text-xs text-muted-foreground">
                  Required when resolving or rejecting. Visible in the activity log.
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary p-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-xs text-foreground text-pretty">
                  Removing the reported content is a separate step in Content moderation. This decision only closes the
                  report.
                </p>
              </div>
            </div>
          ) : null}

          <DialogFooter className="flex-col gap-2 md:flex-row">
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
            <Button variant="secondary" onClick={() => void handleUpdate('under_review')} disabled={busy}>
              Under review
            </Button>
            <Button onClick={() => void handleUpdate('resolved')} disabled={busy}>
              Resolved
            </Button>
            <Button variant="destructive" onClick={() => void handleUpdate('rejected')} disabled={busy}>
              Rejected
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
