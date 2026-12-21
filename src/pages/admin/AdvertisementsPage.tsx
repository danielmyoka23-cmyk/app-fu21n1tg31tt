import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Eye,
  ImagePlus,
  Loader2,
  Megaphone,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell, AdminStatCard } from '@/components/layout/AdminShell';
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
import { useAuth } from '@/contexts/AuthContext';
import { adminDeleteAd, adminFetchAds, adminSaveAd, uploadMedia } from '@/services/api';
import type { AdPlacement, AdStatus, Advertisement } from '@/types/types';
import { compactNumber, shortDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface AdForm {
  id?: string;
  title: string;
  sponsor_name: string;
  description: string;
  media_url: string;
  media_type: 'image' | 'video';
  link_url: string;
  placement: AdPlacement;
  start_date: string;
  end_date: string;
  status: AdStatus;
}

const today = () => new Date().toISOString().slice(0, 10);
const inDays = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const emptyForm = (): AdForm => ({
  title: '',
  sponsor_name: '',
  description: '',
  media_url: '',
  media_type: 'image',
  link_url: '',
  placement: 'home_feed',
  start_date: today(),
  end_date: inDays(14),
  status: 'draft',
});

const STATUS_LABEL: Record<AdStatus, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  active: 'Active',
  paused: 'Paused',
  expired: 'Expired',
};

const PLACEMENT_LABEL: Record<AdPlacement, string> = {
  home_feed: 'Home feed',
  discovery: 'Discovery',
};

function statusClass(status: AdStatus): string {
  switch (status) {
    case 'active':
      return 'bg-primary text-primary-foreground';
    case 'scheduled':
      return 'bg-secondary text-secondary-foreground';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

export default function AdvertisementsPage() {
  const { profile } = useAuth();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AdForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Advertisement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const rows = await adminFetchAds();
      setAds(rows);
    } catch {
      toast.error('Could not load advertisements');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const active = ads.filter((ad) => ad.status === 'active').length;
    const impressions = ads.reduce((sum, ad) => sum + (ad.impression_count ?? 0), 0);
    const clicks = ads.reduce((sum, ad) => sum + (ad.click_count ?? 0), 0);
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    return { active, impressions, clicks, ctr };
  }, [ads]);

  const openCreate = () => {
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (ad: Advertisement) => {
    setForm({
      id: ad.id,
      title: ad.title,
      sponsor_name: ad.sponsor_name,
      description: ad.description ?? '',
      media_url: ad.media_url ?? '',
      media_type: ad.media_type,
      link_url: ad.link_url ?? '',
      placement: ad.placement,
      start_date: ad.start_date.slice(0, 10),
      end_date: ad.end_date.slice(0, 10),
      status: ad.status,
    });
    setFormOpen(true);
  };

  const handleUpload = async (file: File | null) => {
    if (!file || !profile) return;
    const isVideo = file.type.startsWith('video/');
    if (!file.type.startsWith('image/') && !isVideo) {
      toast.error('Choose an image or a video file');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Files must be 50MB or smaller');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadMedia('ads', profile.id, file);
      setForm((prev) => ({ ...prev, media_url: url, media_type: isVideo ? 'video' : 'image' }));
      toast.success('Creative uploaded');
    } catch {
      toast.error('Could not upload the creative');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.sponsor_name.trim()) {
      toast.error('Add a title and a sponsor name');
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      toast.error('The end date must be after the start date');
      return;
    }
    setSaving(true);
    try {
      await adminSaveAd({
        id: form.id,
        title: form.title.trim(),
        sponsor_name: form.sponsor_name.trim(),
        description: form.description.trim(),
        media_url: form.media_url || null,
        media_type: form.media_type,
        link_url: form.link_url.trim() || null,
        placement: form.placement,
        start_date: new Date(`${form.start_date}T00:00:00`).toISOString(),
        end_date: new Date(`${form.end_date}T23:59:59`).toISOString(),
        status: form.status,
      });
      toast.success(form.id ? 'Advertisement updated' : 'Advertisement created');
      setFormOpen(false);
      await load(true);
    } catch {
      toast.error('Could not save the advertisement');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (ad: Advertisement) => {
    const next: AdStatus = ad.status === 'active' ? 'paused' : 'active';
    try {
      await adminSaveAd({
        id: ad.id,
        title: ad.title,
        sponsor_name: ad.sponsor_name,
        description: ad.description ?? '',
        media_url: ad.media_url,
        media_type: ad.media_type,
        link_url: ad.link_url,
        placement: ad.placement,
        start_date: ad.start_date,
        end_date: ad.end_date,
        status: next,
      });
      setAds((prev) => prev.map((row) => (row.id === ad.id ? { ...row, status: next } : row)));
      toast.success(next === 'active' ? 'Advertisement published' : 'Advertisement paused');
    } catch {
      toast.error('Could not update the advertisement');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminDeleteAd(deleteTarget.id);
      setAds((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      toast.success('Advertisement deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete the advertisement');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      title="Advertisement"
      description="Create, schedule and measure sponsored placements across MY CHUO."
      action={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void load(true)} disabled={refreshing}>
            <RefreshCw className={cn('mr-1.5 h-4 w-4', refreshing && 'animate-spin')} />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1.5 h-4 w-4" />
            New advertisement
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <AdminStatCard label="Total ads" value={compactNumber(ads.length)} icon={Megaphone} />
        <AdminStatCard label="Active" value={compactNumber(stats.active)} icon={Play} />
        <AdminStatCard label="Impressions" value={compactNumber(stats.impressions)} icon={Eye} />
        <AdminStatCard
          label="Clicks"
          value={`${compactNumber(stats.clicks)} · ${stats.ctr.toFixed(1)}%`}
          icon={MousePointerClick}
        />
      </div>

      <AdminSectionCard
        title="All advertisements"
        description="Sponsored content is always labelled in the student feed."
      >
        {loading ? (
          <LoadingBlock label="Loading advertisements" />
        ) : ads.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No advertisements yet"
            description="Create your first sponsored placement to reach students across Tanzania."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="mr-1.5 h-4 w-4" />
                New advertisement
              </Button>
            }
          />
        ) : (
          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full min-w-max text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="whitespace-nowrap px-4 py-2 text-xs font-semibold text-muted-foreground">
                    Advertisement
                  </th>
                  <th className="whitespace-nowrap px-4 py-2 text-xs font-semibold text-muted-foreground">
                    Placement
                  </th>
                  <th className="whitespace-nowrap px-4 py-2 text-xs font-semibold text-muted-foreground">
                    Schedule
                  </th>
                  <th className="whitespace-nowrap px-4 py-2 text-xs font-semibold text-muted-foreground">
                    Status
                  </th>
                  <th className="whitespace-nowrap px-4 py-2 text-xs font-semibold text-muted-foreground">
                    Performance
                  </th>
                  <th className="whitespace-nowrap px-4 py-2 text-right text-xs font-semibold text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {ads.map((ad) => (
                  <tr key={ad.id} className="border-b border-border last:border-0">
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        {ad.media_url && ad.media_type === 'image' ? (
                          <img decoding="async"
                            src={ad.media_url}
                            alt=""
                            className="h-9 w-9 shrink-0 rounded-md object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <ImagePlus className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate font-semibold text-foreground">
                            {ad.title}
                          </p>
                          <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                            {ad.sponsor_name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {PLACEMENT_LABEL[ad.placement]}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {shortDate(ad.start_date)} – {shortDate(ad.end_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge className={cn('border-0', statusClass(ad.status))}>
                        {STATUS_LABEL[ad.status]}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {compactNumber(ad.impression_count ?? 0)} views ·{' '}
                      {compactNumber(ad.click_count ?? 0)} clicks
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={ad.status === 'active' ? 'Pause advertisement' : 'Publish advertisement'}
                          onClick={() => void toggleStatus(ad)}
                        >
                          {ad.status === 'active' ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Edit advertisement"
                          onClick={() => openEdit(ad)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Delete advertisement"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(ad)}
                        >
                          <Trash2 className="h-4 w-4" />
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

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] max-w-[calc(100%-2rem)] overflow-y-auto md:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Edit advertisement' : 'New advertisement'}</DialogTitle>
            <DialogDescription>
              Sponsored placements are clearly labelled and never mixed into student posts.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ad-title">Advertisement title</Label>
              <Input
                id="ad-title"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Campus data bundle"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ad-sponsor">Company or sponsor</Label>
              <Input
                id="ad-sponsor"
                value={form.sponsor_name}
                onChange={(event) => setForm((prev) => ({ ...prev, sponsor_name: event.target.value }))}
                placeholder="Vodacom Tanzania"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ad-description">Description</Label>
            <Textarea
              id="ad-description"
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              rows={3}
              placeholder="What should students know about this offer?"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Creative</Label>
            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-muted p-3 md:flex-row md:items-center">
              {form.media_url ? (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {form.media_type === 'video' ? (
                    <video src={form.media_url} className="h-14 w-20 rounded-md object-cover" muted />
                  ) : (
                    <img decoding="async" src={form.media_url} alt="" className="h-14 w-20 rounded-md object-cover" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                    {form.media_type === 'video' ? 'Video creative' : 'Image creative'} uploaded
                  </span>
                </div>
              ) : (
                <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                  Upload an image or video (up to 50MB).
                </p>
              )}
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="h-3.5 w-3.5" />
                )}
                {uploading ? 'Uploading' : 'Upload'}
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(event) => void handleUpload(event.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ad-link">External website link</Label>
            <Input
              id="ad-link"
              value={form.link_url}
              onChange={(event) => setForm((prev) => ({ ...prev, link_url: event.target.value }))}
              placeholder="https://example.co.tz/offer"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ad-placement">Placement</Label>
              <Select
                value={form.placement}
                onValueChange={(value) =>
                  setForm((prev) => ({ ...prev, placement: value as AdPlacement }))
                }
              >
                <SelectTrigger id="ad-placement">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="home_feed">Home feed</SelectItem>
                  <SelectItem value="discovery">Discovery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ad-status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) => setForm((prev) => ({ ...prev, status: value as AdStatus }))}
              >
                <SelectTrigger id="ad-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ad-start">Start date</Label>
              <Input
                id="ad-start"
                type="date"
                value={form.start_date}
                onChange={(event) => setForm((prev) => ({ ...prev, start_date: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ad-end">End date</Label>
              <Input
                id="ad-end"
                type="date"
                value={form.end_date}
                onChange={(event) => setForm((prev) => ({ ...prev, end_date: event.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void handleSave()} disabled={saving || uploading}>
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              {form.id ? 'Save changes' : 'Create advertisement'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(next) => !next && setDeleteTarget(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this advertisement?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleteTarget?.title}” will be removed permanently, including its performance history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <BarChart3 className="h-4 w-4 shrink-0" />
        Impressions are counted once per viewer when the sponsored card becomes visible. Clicks are
        counted when a student opens the sponsor link.
      </div>
    </AdminShell>
  );
}
