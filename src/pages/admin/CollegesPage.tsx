import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Pencil, Plus, RefreshCw, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  adminCollegeStudentCounts,
  adminCreateCollege,
  adminDeleteCollege,
  adminLog,
  adminUpdateCollege,
  fetchAllColleges,
} from '@/services/api';
import type { College } from '@/types/types';
import { shortDate } from '@/lib/format';

interface CollegeForm {
  name: string;
  short_name: string;
  region: string;
}

const EMPTY_FORM: CollegeForm = { name: '', short_name: '', region: '' };

export default function CollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<CollegeForm>(EMPTY_FORM);
  const [editTarget, setEditTarget] = useState<College | null>(null);
  const [editForm, setEditForm] = useState<CollegeForm>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<College | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, studentCounts] = await Promise.all([fetchAllColleges(), adminCollegeStudentCounts()]);
      setColleges(rows);
      setCounts(studentCounts);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load institutions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return colleges;
    return colleges.filter((college) =>
      [college.name, college.short_name ?? '', college.region ?? ''].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  }, [colleges, search]);

  const describeError = (error: unknown, fallback: string) => {
    const message = error instanceof Error ? error.message : fallback;
    if (message.toLowerCase().includes('duplicate') || message.toLowerCase().includes('unique')) {
      return `Institution name must be unique — ${message}`;
    }
    return message;
  };

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error('Institution name is required');
      return;
    }
    setBusy(true);
    try {
      await adminCreateCollege({
        name: form.name.trim(),
        short_name: form.short_name.trim() || undefined,
        region: form.region.trim() || undefined,
      });
      await adminLog('college_created', 'college', form.name.trim(), `Added institution ${form.name.trim()}`);
      toast.success('Institution added');
      setAddOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (error) {
      toast.error(describeError(error, 'Could not add institution'));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async () => {
    if (!editTarget) return;
    if (!editForm.name.trim()) {
      toast.error('Institution name is required');
      return;
    }
    setBusy(true);
    try {
      await adminUpdateCollege(editTarget.id, {
        name: editForm.name.trim(),
        short_name: editForm.short_name.trim() || null,
        region: editForm.region.trim() || null,
      });
      await adminLog('college_updated', 'college', editTarget.id, `Updated institution ${editForm.name.trim()}`);
      toast.success('Institution updated');
      setEditTarget(null);
      await load();
    } catch (error) {
      toast.error(describeError(error, 'Could not update institution'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (college: College, next: boolean) => {
    setColleges((prev) => prev.map((row) => (row.id === college.id ? { ...row, is_active: next } : row)));
    try {
      await adminUpdateCollege(college.id, { is_active: next });
      await adminLog(
        next ? 'college_activated' : 'college_deactivated',
        'college',
        college.id,
        `${next ? 'Activated' : 'Deactivated'} institution ${college.name}`,
      );
      toast.success(`${college.name} is now ${next ? 'active' : 'inactive'}`);
    } catch (error) {
      setColleges((prev) => prev.map((row) => (row.id === college.id ? { ...row, is_active: !next } : row)));
      toast.error(error instanceof Error ? error.message : 'Could not change institution status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminDeleteCollege(deleteTarget.id);
      await adminLog('college_deleted', 'college', deleteTarget.id, `Deleted institution ${deleteTarget.name}`);
      toast.success('Institution deleted');
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete institution');
    } finally {
      setBusy(false);
    }
  };

  const deleteStudentCount = deleteTarget ? counts[deleteTarget.id] ?? 0 : 0;

  return (
    <AdminShell
      title="Institutions"
      description="Colleges and universities students can join"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <AdminSectionCard
          title="Institution directory"
          description={`${colleges.length} institutions · ${colleges.filter((c) => c.is_active).length} active`}
          className="min-w-0"
          action={
            <Button size="sm" onClick={() => { setForm(EMPTY_FORM); setAddOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add institution
            </Button>
          }
        >
          <div className="border-b border-border p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, short name or region"
                className="pl-9"
                aria-label="Search institutions"
              />
            </div>
          </div>

          {loading ? (
            <LoadingBlock label="Loading institutions" />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={colleges.length === 0 ? 'No institutions yet' : 'No institutions match your search'}
              description={
                colleges.length === 0
                  ? 'Add the first college or university so students can pick their campus.'
                  : 'Try a different name, short name or region.'
              }
              action={
                colleges.length === 0 ? (
                  <Button size="sm" onClick={() => { setForm(EMPTY_FORM); setAddOpen(true); }}>
                    <Plus className="mr-1.5 h-4 w-4" />
                    Add institution
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="w-full max-w-full overflow-x-auto bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Institution
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Short name
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Region
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Students
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Added
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Active
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((college) => (
                    <tr key={college.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                            <Building2 className="h-4 w-4" />
                          </span>
                          <span className="font-medium text-foreground">{college.name}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {college.short_name ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{college.region ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant="secondary" className="gap-1">
                          <Users className="h-3 w-3" />
                          {counts[college.id] ?? 0}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{shortDate(college.created_at)}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={college.is_active}
                            onCheckedChange={(checked) => void handleToggleActive(college, checked)}
                            aria-label={`Toggle ${college.name}`}
                          />
                          <span className="text-xs text-muted-foreground">
                            {college.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditTarget(college);
                              setEditForm({
                                name: college.name,
                                short_name: college.short_name ?? '',
                                region: college.region ?? '',
                              });
                            }}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(college)}>
                            <Trash2 className="mr-1 h-3.5 w-3.5 text-destructive" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>

        <p className="text-xs text-muted-foreground text-pretty">
          Deactivating an institution hides it from registration and profile editing without removing existing
          students. Institutions with registered students cannot be deleted.
        </p>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add institution</DialogTitle>
            <DialogDescription>Institution names must be unique across the platform.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="college-name">Name</Label>
              <Input
                id="college-name"
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="University of Dar es Salaam"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="college-short">Short name</Label>
              <Input
                id="college-short"
                value={form.short_name}
                onChange={(event) => setForm((prev) => ({ ...prev, short_name: event.target.value }))}
                placeholder="UDSM"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="college-region">Region</Label>
              <Input
                id="college-region"
                value={form.region}
                onChange={(event) => setForm((prev) => ({ ...prev, region: event.target.value }))}
                placeholder="Dar es Salaam"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleCreate()} disabled={busy}>
              Add institution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editTarget !== null} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit institution</DialogTitle>
            <DialogDescription>Update how this institution appears to students.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-college-name">Name</Label>
              <Input
                id="edit-college-name"
                value={editForm.name}
                onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-college-short">Short name</Label>
              <Input
                id="edit-college-short"
                value={editForm.short_name}
                onChange={(event) => setEditForm((prev) => ({ ...prev, short_name: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-college-region">Region</Label>
              <Input
                id="edit-college-region"
                value={editForm.region}
                onChange={(event) => setEditForm((prev) => ({ ...prev, region: event.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button onClick={() => void handleUpdate()} disabled={busy}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteStudentCount > 0
                ? `${deleteTarget?.name} has ${deleteStudentCount} registered ${
                    deleteStudentCount === 1 ? 'student' : 'students'
                  }. Move them to another institution before deleting, or deactivate this institution instead.`
                : 'This removes the institution from the registration list. This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteStudentCount > 0 || busy}
              onClick={(event) => {
                event.preventDefault();
                if (deleteStudentCount > 0) return;
                void handleDelete();
              }}
            >
              Delete institution
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
