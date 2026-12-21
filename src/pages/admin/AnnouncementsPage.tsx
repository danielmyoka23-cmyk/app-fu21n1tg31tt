import { useCallback, useEffect, useState } from 'react';
import { Bell, Megaphone, Pencil, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  adminDeleteAnnouncement,
  adminFetchAnnouncements,
  adminLog,
  adminPublishAnnouncement,
  adminUpdateAnnouncement,
  fetchAllColleges,
} from '@/services/api';
import type { Announcement, College } from '@/types/types';
import { dateTime, shortDate } from '@/lib/format';

interface AnnouncementForm {
  title: string;
  content: string;
  audience: string;
  status: 'draft' | 'published';
}

const EMPTY_FORM: AnnouncementForm = { title: '', content: '', audience: 'all', status: 'published' };

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<AnnouncementForm>(EMPTY_FORM);
  const [editTarget, setEditTarget] = useState<Announcement | null>(null);
  const [editForm, setEditForm] = useState<AnnouncementForm>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, collegeRows] = await Promise.all([adminFetchAnnouncements(), fetchAllColleges()]);
      setAnnouncements(rows);
      setColleges(collegeRows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load announcements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (status: 'draft' | 'published') => {
    if (!form.title.trim()) {
      toast.error('Announcement title is required');
      return;
    }
    if (!form.content.trim()) {
      toast.error('Announcement content is required');
      return;
    }
    setBusy(true);
    try {
      await adminPublishAnnouncement({
        title: form.title.trim(),
        content: form.content.trim(),
        collegeId: form.audience === 'all' ? null : form.audience,
        status,
      });
      await adminLog(
        status === 'published' ? 'announcement_published' : 'announcement_drafted',
        'announcement',
        form.title.trim(),
        `${status === 'published' ? 'Published' : 'Drafted'} announcement "${form.title.trim()}"`,
      );
      toast.success(status === 'published' ? 'Announcement published' : 'Draft saved');
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save announcement');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async () => {
    if (!editTarget) return;
    if (!editForm.title.trim() || !editForm.content.trim()) {
      toast.error('Title and content are required');
      return;
    }
    setBusy(true);
    try {
      await adminUpdateAnnouncement(editTarget.id, {
        title: editForm.title.trim(),
        content: editForm.content.trim(),
        target_college_id: editForm.audience === 'all' ? null : editForm.audience,
        status: editForm.status,
      });
      await adminLog(
        'announcement_updated',
        'announcement',
        editTarget.id,
        `Updated announcement "${editForm.title.trim()}"`,
      );
      toast.success('Announcement updated');
      setEditTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update announcement');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminDeleteAnnouncement(deleteTarget.id);
      await adminLog(
        'announcement_deleted',
        'announcement',
        deleteTarget.id,
        `Deleted announcement "${deleteTarget.title}"`,
      );
      toast.success('Announcement deleted');
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete announcement');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Announcements"
      description="Broadcast official updates to students"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary p-3">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs text-foreground text-pretty">
            Published announcements appear in every targeted student&apos;s notification centre. Drafts stay private
            until you publish them.
          </p>
        </div>

        <AdminSectionCard
          title="Announcement history"
          description={`${announcements.length} announcements`}
          className="min-w-0"
          action={
            <Button size="sm" onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" />
              New announcement
            </Button>
          }
        >
          {loading ? (
            <LoadingBlock label="Loading announcements" />
          ) : announcements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No announcements yet"
              description="Publish your first update to reach students across MY CHUO."
              action={
                <Button size="sm" onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true); }}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  New announcement
                </Button>
              }
            />
          ) : (
            <div className="w-full max-w-full overflow-x-auto bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Title
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Audience
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Status
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Published
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {announcements.map((announcement) => (
                    <tr key={announcement.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="max-w-[280px] whitespace-nowrap px-4 py-3">
                        <p className="truncate font-medium text-foreground">{announcement.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{announcement.content}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {announcement.college?.name ?? 'All students'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {announcement.status === 'published' ? (
                          <Badge className="border-transparent bg-secondary text-primary">Published</Badge>
                        ) : (
                          <Badge className="border-transparent bg-muted text-muted-foreground">Draft</Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {announcement.status === 'published' ? shortDate(announcement.published_at) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditTarget(announcement);
                              setEditForm({
                                title: announcement.title,
                                content: announcement.content,
                                audience: announcement.target_college_id ?? 'all',
                                status: announcement.status,
                              });
                            }}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(announcement)}>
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
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New announcement</DialogTitle>
            <DialogDescription>Write an official update and choose who receives it.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="announcement-title">Title</Label>
              <Input
                id="announcement-title"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Semester registration closes on Friday"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="announcement-content">Content</Label>
              <Textarea
                id="announcement-content"
                rows={5}
                value={form.content}
                onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
                placeholder="Share the details students need to know"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select
                value={form.audience}
                onValueChange={(value) => setForm((prev) => ({ ...prev, audience: value }))}
              >
                <SelectTrigger aria-label="Announcement audience">
                  <SelectValue placeholder="Select audience" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All students</SelectItem>
                  {colleges.map((college) => (
                    <SelectItem key={college.id} value={college.id}>
                      {college.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 md:flex-row">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={() => void handleCreate('draft')} disabled={busy}>
              Save as draft
            </Button>
            <Button onClick={() => void handleCreate('published')} disabled={busy}>
              <Send className="mr-1.5 h-4 w-4" />
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editTarget !== null} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit announcement</DialogTitle>
            <DialogDescription>Update the content, audience or publication status.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-announcement-title">Title</Label>
              <Input
                id="edit-announcement-title"
                value={editForm.title}
                onChange={(event) => setEditForm((prev) => ({ ...prev, title: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-announcement-content">Content</Label>
              <Textarea
                id="edit-announcement-content"
                rows={5}
                value={editForm.content}
                onChange={(event) => setEditForm((prev) => ({ ...prev, content: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select
                value={editForm.audience}
                onValueChange={(value) => setEditForm((prev) => ({ ...prev, audience: value }))}
              >
                <SelectTrigger aria-label="Announcement audience">
                  <SelectValue placeholder="Select audience" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All students</SelectItem>
                  {colleges.map((college) => (
                    <SelectItem key={college.id} value={college.id}>
                      {college.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(value) =>
                  setEditForm((prev) => ({ ...prev, status: value as 'draft' | 'published' }))
                }
              >
                <SelectTrigger aria-label="Announcement status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editTarget ? (
              <p className="text-xs text-muted-foreground">Created {dateTime(editTarget.created_at)}</p>
            ) : null}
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
            <AlertDialogTitle>Delete this announcement?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.title}&rdquo; will be removed from the notification centre. This cannot be undone.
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
              Delete announcement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
