import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Flag,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { compactNumber, shortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  adminDeleteCompetition,
  adminFetchCompetitionEntries,
  adminFetchCompetitionReports,
  adminFetchCompetitions,
  adminPublishCompetitionWinners,
  adminRemoveCompetitionEntry,
  adminResolveCompetitionReport,
  adminReviewCompetitionEntry,
  adminSaveCompetition,
  adminSaveCompetitionCategory,
  fetchCompetitionCategories,
  fetchCompetitionLeaderboard,
  uploadMedia,
} from '@/services/api';
import type {
  Competition,
  CompetitionCategory,
  CompetitionEntry,
  CompetitionEntryReport,
  CompetitionLeaderboardRow,
  CompetitionStatus,
} from '@/types/types';

interface CompetitionForm {
  id?: string;
  title: string;
  description: string;
  rules: string;
  coverImageUrl: string;
  categoryId: string;
  startAt: string;
  endAt: string;
  status: CompetitionStatus;
  isFeatured: boolean;
  allowMultipleEntries: boolean;
  participationOpen: boolean;
}

const emptyForm = (): CompetitionForm => {
  const now = new Date();
  const end = new Date(now.getTime() + 14 * 86_400_000);
  const toInput = (value: Date) => value.toISOString().slice(0, 16);
  return {
    title: '',
    description: '',
    rules: '',
    coverImageUrl: '',
    categoryId: '',
    startAt: toInput(now),
    endAt: toInput(end),
    status: 'draft',
    isFeatured: false,
    allowMultipleEntries: false,
    participationOpen: true,
  };
};

export default function CompetitionsPage() {
  const { profile } = useAuth();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [categories, setCategories] = useState<CompetitionCategory[]>([]);
  const [entries, setEntries] = useState<CompetitionEntry[]>([]);
  const [reports, setReports] = useState<CompetitionEntryReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CompetitionForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Competition | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [winnersFor, setWinnersFor] = useState<Competition | null>(null);
  const [board, setBoard] = useState<CompetitionLeaderboardRow[]>([]);
  const [selectedWinners, setSelectedWinners] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, cats, entryList, reportList] = await Promise.all([
        adminFetchCompetitions(),
        fetchCompetitionCategories(),
        adminFetchCompetitionEntries(),
        adminFetchCompetitionReports(),
      ]);
      setCompetitions(list);
      setCategories(cats);
      setEntries(entryList);
      setReports(reportList);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load competitions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingEntries = useMemo(
    () => entries.filter((entry) => entry.status === 'pending'),
    [entries],
  );

  const openCreate = () => {
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (competition: Competition) => {
    setForm({
      id: competition.id,
      title: competition.title,
      description: competition.description,
      rules: competition.rules,
      coverImageUrl: competition.cover_image_url ?? '',
      categoryId: competition.category_id ?? '',
      startAt: new Date(competition.start_at).toISOString().slice(0, 16),
      endAt: new Date(competition.end_at).toISOString().slice(0, 16),
      status: competition.status,
      isFeatured: competition.is_featured,
      allowMultipleEntries: competition.allow_multiple_entries,
      participationOpen: competition.participation_open,
    });
    setFormOpen(true);
  };

  const handleCover = async (file: File) => {
    if (!profile) return;
    setUploading(true);
    try {
      const url = await uploadMedia('competitions', profile.id, file);
      setForm((prev) => ({ ...prev, coverImageUrl: url }));
      toast.success('Cover image uploaded');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload the cover image');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Add a competition title');
      return;
    }
    if (new Date(form.endAt) <= new Date(form.startAt)) {
      toast.error('The end date must be after the start date');
      return;
    }
    setSaving(true);
    try {
      await adminSaveCompetition({
        id: form.id,
        title: form.title.trim(),
        description: form.description.trim(),
        rules: form.rules.trim(),
        coverImageUrl: form.coverImageUrl || null,
        categoryId: form.categoryId || null,
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        status: form.status,
        isFeatured: form.isFeatured,
        allowMultipleEntries: form.allowMultipleEntries,
        participationOpen: form.participationOpen,
      });
      toast.success(form.id ? 'Competition updated' : 'Competition created');
      setFormOpen(false);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the competition');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminDeleteCompetition(deleteTarget.id);
      toast.success('Competition deleted');
      setDeleteTarget(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the competition');
    }
  };

  const handleReview = async (entry: CompetitionEntry, status: 'approved' | 'rejected') => {
    try {
      await adminReviewCompetitionEntry(entry.id, status, null);
      toast.success(status === 'approved' ? 'Entry approved' : 'Entry rejected');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the entry');
    }
  };

  const handleRemoveEntry = async (entry: CompetitionEntry) => {
    try {
      await adminRemoveCompetitionEntry(entry.id);
      toast.success('Entry removed from the competition');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove the entry');
    }
  };

  const openWinners = async (competition: Competition) => {
    setWinnersFor(competition);
    setSelectedWinners(competition.winner_entry_ids ?? []);
    try {
      const rows = await fetchCompetitionLeaderboard(competition.id);
      setBoard(rows);
    } catch {
      setBoard([]);
    }
  };

  const handlePublishWinners = async () => {
    if (!winnersFor) return;
    try {
      await adminPublishCompetitionWinners(winnersFor.id, selectedWinners);
      toast.success('Winners published and competition closed');
      setWinnersFor(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not publish winners');
    }
  };

  const handleCategory = async () => {
    if (!categoryName.trim()) {
      toast.error('Enter a category name');
      return;
    }
    try {
      await adminSaveCompetitionCategory({ name: categoryName.trim(), isActive: true });
      toast.success('Category added');
      setCategoryName('');
      setCategoryOpen(false);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add the category');
    }
  };

  const handleReport = async (
    report: CompetitionEntryReport,
    status: 'under_review' | 'resolved' | 'rejected',
  ) => {
    try {
      await adminResolveCompetitionReport(report.id, status);
      toast.success('Report updated');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the report');
    }
  };

  return (
    <AdminShell title="UN Competition" description="Challenges, entries and winners">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> New competition
          </Button>
          <Button variant="outline" onClick={() => setCategoryOpen(true)}>
            <Trophy className="mr-2 h-4 w-4" /> Add category
          </Button>
        </div>

        {loading ? (
          <LoadingBlock label="Loading competitions" />
        ) : (
          <Tabs defaultValue="competitions">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="competitions">Competitions</TabsTrigger>
              <TabsTrigger value="entries">
                Entries{pendingEntries.length > 0 ? ` (${pendingEntries.length})` : ''}
              </TabsTrigger>
              <TabsTrigger value="reports">Reports</TabsTrigger>
            </TabsList>

            <TabsContent value="competitions" className="mt-4 space-y-3">
              {competitions.length === 0 ? (
                <EmptyState
                  icon={Trophy}
                  title="No competitions yet"
                  description="Create your first challenge to open submissions."
                />
              ) : (
                competitions.map((competition) => (
                  <AdminSectionCard key={competition.id} title={competition.title}>
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                        {competition.cover_image_url ? (
                          <img decoding="async"
                            src={competition.cover_image_url}
                            alt={competition.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Trophy className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">{competition.status}</Badge>
                          {competition.is_featured ? <Badge>Featured</Badge> : null}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {shortDate(competition.start_at)} – {shortDate(competition.end_at)} ·{' '}
                          {competition.entry_count ?? 0} entries
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(competition)} aria-label="Edit competition">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => void openWinners(competition)} aria-label="Declare winners">
                          <Crown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => setDeleteTarget(competition)}
                          aria-label="Delete competition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </AdminSectionCard>
                ))
              )}
            </TabsContent>

            <TabsContent value="entries" className="mt-4 space-y-3">
              {entries.length === 0 ? (
                <EmptyState
                  icon={ImagePlus}
                  title="No entries submitted"
                  description="Student entries will appear here for approval."
                />
              ) : (
                entries.map((entry) => (
                  <AdminSectionCard key={entry.id} title={entry.caption || 'Untitled entry'}>
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                        {entry.media_type === 'image' ? (
                          <img decoding="async"
                            src={entry.media_url}
                            alt={entry.caption || 'Entry'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <video
                            src={entry.media_url}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <UserAvatar
                            src={entry.author?.avatar_url}
                            name={entry.author?.username}
                            size={22}
                          />
                          <span className="truncate text-sm font-semibold text-foreground">
                            @{entry.author?.username ?? 'student'}
                          </span>
                          <Badge
                            variant={
                              entry.status === 'approved'
                                ? 'default'
                                : entry.status === 'rejected'
                                  ? 'destructive'
                                  : 'secondary'
                            }
                          >
                            {entry.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {entry.competition?.title ?? 'Competition'} ·{' '}
                          {compactNumber(entry.like_count)} votes
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-1">
                        {entry.status !== 'approved' ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-primary"
                            onClick={() => void handleReview(entry, 'approved')}
                            aria-label="Approve entry"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {entry.status !== 'rejected' ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => void handleReview(entry, 'rejected')}
                            aria-label="Reject entry"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => void handleRemoveEntry(entry)}
                          aria-label="Remove entry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </AdminSectionCard>
                ))
              )}
            </TabsContent>

            <TabsContent value="reports" className="mt-4 space-y-3">
              {reports.length === 0 ? (
                <EmptyState
                  icon={Flag}
                  title="No reports"
                  description="Reported competition entries will appear here."
                />
              ) : (
                reports.map((report) => (
                  <AdminSectionCard key={report.id} title={report.reason}>
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">{report.status}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground text-pretty">
                          {report.details || 'No additional details'}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Reported by @{report.reporter?.username ?? 'student'} ·{' '}
                          {shortDate(report.created_at)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleReport(report, 'resolved')}
                        >
                          Resolve
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleReport(report, 'rejected')}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </AdminSectionCard>
                ))
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] overflow-y-auto md:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Edit competition' : 'New competition'}</DialogTitle>
            <DialogDescription className="text-pretty">
              Set the challenge details, dates and submission rules.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="comp-title">Title</Label>
              <Input
                id="comp-title"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Campus Voice 2026"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comp-description">Description</Label>
              <Textarea
                id="comp-description"
                rows={3}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comp-rules">Rules</Label>
              <Textarea
                id="comp-rules"
                rows={3}
                value={form.rules}
                onChange={(event) => setForm({ ...form, rules: event.target.value })}
                placeholder="One entry per student. Original performances only."
              />
            </div>

            <div className="space-y-2">
              <Label>Cover image</Label>
              <div className="flex items-center gap-3">
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                  {form.coverImageUrl ? (
                    <img decoding="async"
                      src={form.coverImageUrl}
                      alt="Competition cover"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  Upload cover
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleCover(file);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="comp-category">Category</Label>
                <Select
                  value={form.categoryId || 'none'}
                  onValueChange={(value) =>
                    setForm({ ...form, categoryId: value === 'none' ? '' : value })
                  }
                >
                  <SelectTrigger id="comp-category">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="comp-status">Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(value) =>
                    setForm({ ...form, status: value as CompetitionStatus })
                  }
                >
                  <SelectTrigger id="comp-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="comp-start">Starts</Label>
                <Input
                  id="comp-start"
                  type="datetime-local"
                  value={form.startAt}
                  onChange={(event) => setForm({ ...form, startAt: event.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="comp-end">Ends</Label>
                <Input
                  id="comp-end"
                  type="datetime-local"
                  value={form.endAt}
                  onChange={(event) => setForm({ ...form, endAt: event.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              {[
                { key: 'isFeatured' as const, label: 'Feature this challenge' },
                { key: 'allowMultipleEntries' as const, label: 'Allow multiple entries per student' },
                { key: 'participationOpen' as const, label: 'Participation open' },
              ].map((option) => (
                <label
                  key={option.key}
                  className="flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm text-foreground"
                >
                  <input
                    type="checkbox"
                    checked={form[option.key]}
                    onChange={(event) => setForm({ ...form, [option.key]: event.target.checked })}
                    className="h-4 w-4"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || uploading}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save competition'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent className="w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Add a category</DialogTitle>
            <DialogDescription className="text-pretty">
              New categories appear in the competition filters immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="category-name">Category name</Label>
            <Input
              id="category-name"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="Spoken word"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCategoryOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCategory}>Add category</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(winnersFor)} onOpenChange={(next) => !next && setWinnersFor(null)}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] overflow-y-auto md:max-w-lg">
          <DialogHeader>
            <DialogTitle>Declare winners</DialogTitle>
            <DialogDescription className="text-pretty">
              Select the winning entries for {winnersFor?.title}. Publishing closes the competition
              and freezes the final ranking.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            {board.length === 0 ? (
              <p className="text-sm text-muted-foreground">No approved entries to rank yet.</p>
            ) : (
              board.map((row) => {
                const selected = selectedWinners.includes(row.entry_id);
                return (
                  <button
                    key={row.entry_id}
                    type="button"
                    onClick={() =>
                      setSelectedWinners((prev) =>
                        prev.includes(row.entry_id)
                          ? prev.filter((id) => id !== row.entry_id)
                          : [...prev, row.entry_id],
                      )
                    }
                    className={cn(
                      'flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left transition-colors',
                      selected
                        ? 'border-primary bg-secondary'
                        : 'border-border hover:bg-muted',
                    )}
                  >
                    <span className="w-6 shrink-0 text-sm font-bold text-muted-foreground">
                      {row.rank_position}
                    </span>
                    <UserAvatar src={row.avatar_url} name={row.username} size={28} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      @{row.username}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                      {compactNumber(row.like_count)}
                    </span>
                    {selected ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                  </button>
                );
              })
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setWinnersFor(null)}>
              Cancel
            </Button>
            <Button onClick={handlePublishWinners} disabled={selectedWinners.length === 0}>
              <Crown className="mr-2 h-4 w-4" /> Publish winners
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(next) => !next && setDeleteTarget(null)}>
        <AlertDialogContent className="w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this competition?</AlertDialogTitle>
            <AlertDialogDescription className="text-pretty">
              This permanently removes the challenge, its entries and all votes. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete competition</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
