import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Heart,
  Mail,
  Pencil,
  RefreshCw,
  Search,
  ShieldOff,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  adminDeleteUser,
  adminFetchUsers,
  adminLog,
  adminSetUserStatus,
  adminUpdateUser,
  fetchAllColleges,
} from '@/services/api';
import type { AccountStatus, College, Profile } from '@/types/types';
import { shortDate, timeAgo } from '@/lib/format';

type StatusFilter = 'all' | 'active' | 'suspended' | 'blocked';
type VerifiedFilter = 'all' | 'verified' | 'unverified';
type SortOption = 'newest' | 'oldest' | 'username';

const PAGE_SIZE = 10;

const STATUS_LABEL: Record<AccountStatus, string> = {
  active: 'Active',
  suspended: 'Suspended',
  blocked: 'Blocked',
};

function statusBadgeClass(status: AccountStatus) {
  if (status === 'blocked') return 'border-transparent bg-destructive/10 text-destructive';
  if (status === 'suspended') return 'border-transparent bg-muted text-foreground';
  return 'border-transparent bg-secondary text-primary';
}

export default function UsersPage() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<Profile[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [collegeId, setCollegeId] = useState('all');
  const [verified, setVerified] = useState<VerifiedFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [selected, setSelected] = useState<Profile | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', email: '', bio: '', college_id: 'none' });
  const [reasonMode, setReasonMode] = useState<'suspend' | 'block' | null>(null);
  const [reason, setReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);

  useEffect(() => {
    const next = searchParams.get('status');
    if (next === 'active' || next === 'suspended' || next === 'blocked' || next === 'all') {
      setStatus(next);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    fetchAllColleges()
      .then((rows) => {
        if (active) setColleges(rows);
      })
      .catch(() => {
        if (active) setColleges([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminFetchUsers({
        search: search || undefined,
        collegeId,
        verified,
        status,
        page,
        pageSize: PAGE_SIZE,
        sort,
      });
      setUsers(result.items);
      setTotal(result.total);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load students');
    } finally {
      setLoading(false);
    }
  }, [search, collegeId, verified, status, page, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const collegeOptions = useMemo(
    () => colleges.map((college) => ({ id: college.id, name: college.name })),
    [colleges],
  );

  const openEdit = (user: Profile) => {
    setEditForm({
      username: user.username,
      email: user.email ?? '',
      bio: user.bio ?? '',
      college_id: user.college_id ?? 'none',
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    if (!editForm.username.trim()) {
      toast.error('Username is required');
      return;
    }
    setBusy(true);
    try {
      await adminUpdateUser(selected.id, {
        username: editForm.username.trim(),
        email: editForm.email.trim() || null,
        bio: editForm.bio,
        college_id: editForm.college_id === 'none' ? null : editForm.college_id,
      });
      await adminLog(
        'user_updated',
        'user',
        selected.id,
        `Updated profile details for @${editForm.username.trim()}`,
      );
      toast.success('Student profile updated');
      setEditOpen(false);
      setSelected({
        ...selected,
        username: editForm.username.trim(),
        email: editForm.email.trim() || null,
        bio: editForm.bio,
        college_id: editForm.college_id === 'none' ? null : editForm.college_id,
      });
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update student');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (nextStatus: AccountStatus, note: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await adminSetUserStatus(selected.id, nextStatus, note);
      await adminLog(
        `user_${nextStatus}`,
        'user',
        selected.id,
        `Set @${selected.username} to ${nextStatus}${note ? ` — ${note}` : ''}`,
      );
      toast.success(
        nextStatus === 'active'
          ? `@${selected.username} can use MY CHUO again`
          : `@${selected.username} is now ${nextStatus}`,
      );
      setSelected({ ...selected, account_status: nextStatus, status_reason: note || null });
      setReasonMode(null);
      setReason('');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not change account status');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminDeleteUser(deleteTarget.id, deleteTarget.username);
      await adminLog('user_deleted', 'user', deleteTarget.id, `Deleted account @${deleteTarget.username}`);
      toast.success(`@${deleteTarget.username} was deleted`);
      setDeleteTarget(null);
      setSelected(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete account');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Students"
      description="Search, review and moderate every student account"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <AdminSectionCard title="Filters" description="Narrow the student directory" className="min-w-0">
          <div className="grid gap-3 p-4 md:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search username or email"
                className="pl-9"
                aria-label="Search students"
              />
            </div>
            <Select value={collegeId} onValueChange={(value) => { setCollegeId(value); setPage(1); }}>
              <SelectTrigger aria-label="Filter by institution">
                <SelectValue placeholder="All institutions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All institutions</SelectItem>
                {collegeOptions.map((college) => (
                  <SelectItem key={college.id} value={college.id}>
                    {college.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={verified}
              onValueChange={(value) => { setVerified(value as VerifiedFilter); setPage(1); }}
            >
              <SelectTrigger aria-label="Filter by verification">
                <SelectValue placeholder="Verification" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All verification states</SelectItem>
                <SelectItem value="verified">Verified only</SelectItem>
                <SelectItem value="unverified">Unverified only</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(value) => { setStatus(value as StatusFilter); setPage(1); }}>
              <SelectTrigger aria-label="Filter by account status">
                <SelectValue placeholder="Account status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All account statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(value) => { setSort(value as SortOption); setPage(1); }}>
              <SelectTrigger aria-label="Sort students">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="username">Username A–Z</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2">
              <span className="text-xs text-muted-foreground">
                {total} {total === 1 ? 'student' : 'students'} found
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setCollegeId('all');
                  setVerified('all');
                  setStatus('all');
                  setSort('newest');
                  setPage(1);
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        </AdminSectionCard>

        <AdminSectionCard
          title="Student directory"
          description={`Page ${page} of ${totalPages}`}
          className="min-w-0"
        >
          {loading ? (
            <LoadingBlock label="Loading students" />
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students match these filters"
              description="Try a different search term, institution or account status."
            />
          ) : (
            <>
              <div className="w-full max-w-full overflow-x-auto bg-card">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Student
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Email
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Institution
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Status
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Verified
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Joined
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar src={user.avatar_url} name={user.username} size={34} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1 text-sm font-medium text-foreground">
                                <span className="truncate">@{user.username}</span>
                                <VerifiedBadge verified={user.is_verified} size={14} />
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {user.is_online ? 'Online now' : `Active ${timeAgo(user.last_active_at)}`}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{user.email ?? '—'}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {user.college?.name ?? 'Not set'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge className={statusBadgeClass(user.account_status)}>
                            {STATUS_LABEL[user.account_status]}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {user.is_verified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Not verified</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{shortDate(user.created_at)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Button variant="ghost" size="sm" onClick={() => setSelected(user)}>
                            Manage
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  Page {page} of {totalPages} · {total} total
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={page <= 1 || loading}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                    disabled={page >= totalPages || loading}
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </AdminSectionCard>
      </div>

      <Sheet open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <SheetContent className="w-full overflow-y-auto md:max-w-md">
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  @{selected.username}
                  <VerifiedBadge verified={selected.is_verified} size={16} />
                </SheetTitle>
                <SheetDescription>Student account details and moderation controls</SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-3">
                  <UserAvatar src={selected.avatar_url} name={selected.username} size={56} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">@{selected.username}</p>
                    <p className="truncate text-xs text-muted-foreground">{selected.email ?? 'No email on file'}</p>
                    <Badge className={`mt-1 ${statusBadgeClass(selected.account_status)}`}>
                      {STATUS_LABEL[selected.account_status]}
                    </Badge>
                  </div>
                </div>

                {selected.bio ? (
                  <p className="rounded-lg bg-muted p-3 text-sm text-foreground text-pretty">{selected.bio}</p>
                ) : null}

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">Followers</p>
                    <p className="text-lg font-bold text-foreground">{selected.followers_count}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">Following</p>
                    <p className="text-lg font-bold text-foreground">{selected.following_count}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">Posts</p>
                    <p className="text-lg font-bold text-foreground">{selected.posts_count}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">Likes received</p>
                    <p className="text-lg font-bold text-foreground">{selected.likes_received}</p>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">{selected.college?.name ?? 'No institution set'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4 shrink-0" />
                    <span className="truncate">{selected.email ?? 'No email'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    <span className="truncate">Registered {shortDate(selected.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate">Verification: {selected.verification_state}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Heart className="h-4 w-4 shrink-0" />
                    <span className="truncate">Last active {timeAgo(selected.last_active_at)}</span>
                  </div>
                </div>

                {selected.status_reason ? (
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-xs font-semibold text-foreground">Status reason</p>
                    <p className="text-xs text-muted-foreground text-pretty">{selected.status_reason}</p>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(selected)}>
                    <Pencil className="mr-1.5 h-4 w-4" />
                    Edit
                  </Button>
                  {selected.account_status === 'active' ? (
                    <Button variant="outline" size="sm" onClick={() => { setReasonMode('suspend'); setReason(''); }}>
                      <ShieldOff className="mr-1.5 h-4 w-4" />
                      Suspend
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleStatusChange('active', 'Restored by platform owner')}
                      disabled={busy}
                    >
                      <UserCheck className="mr-1.5 h-4 w-4" />
                      Reactivate
                    </Button>
                  )}
                  {selected.account_status === 'blocked' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleStatusChange('active', 'Block lifted by platform owner')}
                      disabled={busy}
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />
                      Unblock
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => { setReasonMode('block'); setReason(''); }}>
                      <Ban className="mr-1.5 h-4 w-4" />
                      Block
                    </Button>
                  )}
                  <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(selected)}>
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Delete
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground text-pretty">
                  Suspending hides the account from the community; blocking also prevents sign-in. Every change is
                  written to the activity log.
                </p>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit student profile</DialogTitle>
            <DialogDescription>Changes are applied immediately and recorded in the activity log.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-username">Username</Label>
              <Input
                id="edit-username"
                value={editForm.username}
                onChange={(event) => setEditForm((prev) => ({ ...prev, username: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={editForm.email}
                onChange={(event) => setEditForm((prev) => ({ ...prev, email: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-bio">Bio</Label>
              <Textarea
                id="edit-bio"
                rows={3}
                value={editForm.bio}
                onChange={(event) => setEditForm((prev) => ({ ...prev, bio: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Institution</Label>
              <Select
                value={editForm.college_id}
                onValueChange={(value) => setEditForm((prev) => ({ ...prev, college_id: value }))}
              >
                <SelectTrigger aria-label="Institution">
                  <SelectValue placeholder="Select institution" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No institution</SelectItem>
                  {collegeOptions.map((college) => (
                    <SelectItem key={college.id} value={college.id}>
                      {college.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleSaveEdit()} disabled={busy}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reasonMode !== null} onOpenChange={(open) => { if (!open) setReasonMode(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{reasonMode === 'block' ? 'Block account' : 'Suspend account'}</DialogTitle>
            <DialogDescription>
              {reasonMode === 'block'
                ? 'Blocking prevents the student from signing in. Give a clear reason for the record.'
                : 'Suspending restricts the account until you reactivate it. Give a clear reason for the record.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="status-reason">Reason</Label>
            <Textarea
              id="status-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explain why this action is being taken"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReasonMode(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy || reason.trim().length < 5}
              onClick={() => void handleStatusChange(reasonMode === 'block' ? 'blocked' : 'suspended', reason.trim())}
            >
              {reasonMode === 'block' ? 'Block account' : 'Suspend account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete @{deleteTarget?.username}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the account, its posts, comments and messages. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              Delete account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
