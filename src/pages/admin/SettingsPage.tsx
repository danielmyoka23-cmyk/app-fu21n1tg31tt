import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Image as ImageIcon,
  LifeBuoy,
  Lock,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { adminLog, adminUpdateSettings, fetchPlatformSettings } from '@/services/api';
import type { PlatformSettings } from '@/types/types';
import { dateTime } from '@/lib/format';

interface SettingsForm {
  site_name: string;
  tagline: string;
  logo_url: string;
  registration_open: boolean;
  maintenance_mode: boolean;
  auto_hide_reported: boolean;
  max_post_length: number;
  community_guidelines: string;
  support_email: string;
}

const EMPTY_FORM: SettingsForm = {
  site_name: 'MY CHUO',
  tagline: '',
  logo_url: '',
  registration_open: true,
  maintenance_mode: false,
  auto_hide_reported: true,
  max_post_length: 500,
  community_guidelines: '',
  support_email: '',
};

function toForm(settings: PlatformSettings): SettingsForm {
  return {
    site_name: settings.site_name ?? '',
    tagline: settings.tagline ?? '',
    logo_url: settings.logo_url ?? '',
    registration_open: settings.registration_open,
    maintenance_mode: settings.maintenance_mode,
    auto_hide_reported: settings.auto_hide_reported,
    max_post_length: settings.max_post_length ?? 500,
    community_guidelines: settings.community_guidelines ?? '',
    support_email: settings.support_email ?? '',
  };
}

export default function AdminSettingsPage() {
  const { profile } = useAuth();
  const [form, setForm] = useState<SettingsForm>(EMPTY_FORM);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const settings = await fetchPlatformSettings();
      if (settings) {
        setForm(toForm(settings));
        setUpdatedAt(settings.updated_at);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load platform settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async () => {
    if (!form.site_name.trim()) {
      toast.error('Site name is required');
      return;
    }
    if (!Number.isFinite(form.max_post_length) || form.max_post_length < 50) {
      toast.error('Maximum post length must be at least 50 characters');
      return;
    }
    setSaving(true);
    try {
      await adminUpdateSettings({
        site_name: form.site_name.trim(),
        tagline: form.tagline.trim(),
        logo_url: form.logo_url.trim() || null,
        registration_open: form.registration_open,
        maintenance_mode: form.maintenance_mode,
        auto_hide_reported: form.auto_hide_reported,
        max_post_length: Math.round(form.max_post_length),
        community_guidelines: form.community_guidelines,
        support_email: form.support_email.trim(),
      });
      await adminLog(
        'settings_updated',
        'platform',
        '1',
        `Updated platform settings (registration ${form.registration_open ? 'open' : 'closed'}, maintenance ${
          form.maintenance_mode ? 'on' : 'off'
        })`,
      );
      toast.success('Platform settings saved');
      setUpdatedAt(new Date().toISOString());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Platform settings"
      description="Branding, registration and moderation rules"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading || saving}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Reload
        </Button>
      }
    >
      {loading ? (
        <LoadingBlock label="Loading platform settings" />
      ) : (
        <div className="space-y-4">
          {form.maintenance_mode ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-destructive">Maintenance mode is on</p>
                <p className="text-xs text-foreground text-pretty">
                  Students cannot use the platform while maintenance mode is enabled. Turn it off and save to restore
                  access.
                </p>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <AdminSectionCard title="Branding" description="How MY CHUO presents itself" className="min-w-0">
              <div className="space-y-3 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="site-name">Site name</Label>
                  <Input
                    id="site-name"
                    value={form.site_name}
                    onChange={(event) => setForm((prev) => ({ ...prev, site_name: event.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tagline">Tagline</Label>
                  <Input
                    id="tagline"
                    value={form.tagline}
                    onChange={(event) => setForm((prev) => ({ ...prev, tagline: event.target.value }))}
                    placeholder="The student network for Tanzania"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="logo-url">Logo URL</Label>
                  <Input
                    id="logo-url"
                    value={form.logo_url}
                    onChange={(event) => setForm((prev) => ({ ...prev, logo_url: event.target.value }))}
                    placeholder="https://..."
                  />
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-muted p-2.5">
                  <ImageIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground text-pretty">
                    Leave the logo URL empty to use the default MY CHUO mark.
                  </p>
                </div>
              </div>
            </AdminSectionCard>

            <AdminSectionCard title="Registration" description="Control who can create an account" className="min-w-0">
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Registration open</p>
                    <p className="text-xs text-muted-foreground text-pretty">
                      When off, new students cannot sign up. Existing accounts keep working.
                    </p>
                  </div>
                  <Switch
                    checked={form.registration_open}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, registration_open: checked }))}
                    aria-label="Registration open"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Maintenance mode</p>
                    <p className="text-xs text-muted-foreground text-pretty">
                      Shows a maintenance notice and pauses student access.
                    </p>
                  </div>
                  <Switch
                    checked={form.maintenance_mode}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, maintenance_mode: checked }))}
                    aria-label="Maintenance mode"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-muted p-2.5">
                  <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground text-pretty">
                    Institution lists are managed from the Institutions page.
                  </p>
                </div>
              </div>
            </AdminSectionCard>

            <AdminSectionCard title="Moderation" description="Automated safety behaviour" className="min-w-0">
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Auto-hide reported posts</p>
                    <p className="text-xs text-muted-foreground text-pretty">
                      Temporarily hides content as soon as it is reported, pending your review.
                    </p>
                  </div>
                  <Switch
                    checked={form.auto_hide_reported}
                    onCheckedChange={(checked) => setForm((prev) => ({ ...prev, auto_hide_reported: checked }))}
                    aria-label="Auto-hide reported posts"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="max-post-length">Maximum post length</Label>
                  <Input
                    id="max-post-length"
                    type="number"
                    min={50}
                    max={5000}
                    value={form.max_post_length}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, max_post_length: Number(event.target.value) }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">Characters allowed per post (50–5000).</p>
                </div>
              </div>
            </AdminSectionCard>

            <AdminSectionCard title="Support" description="Where students get help" className="min-w-0">
              <div className="space-y-3 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="support-email">Support email</Label>
                  <Input
                    id="support-email"
                    type="email"
                    value={form.support_email}
                    onChange={(event) => setForm((prev) => ({ ...prev, support_email: event.target.value }))}
                    placeholder="support@mychuo.co.tz"
                  />
                </div>
                <div className="flex items-start gap-2 rounded-lg bg-muted p-2.5">
                  <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground text-pretty">
                    This address is shown in the help and report flows so students can reach the owner directly.
                  </p>
                </div>
              </div>
            </AdminSectionCard>
          </div>

          <AdminSectionCard
            title="Community guidelines"
            description="Shown to students during registration and reporting"
            className="min-w-0"
          >
            <div className="space-y-3 p-4">
              <Textarea
                rows={6}
                value={form.community_guidelines}
                onChange={(event) => setForm((prev) => ({ ...prev, community_guidelines: event.target.value }))}
                placeholder="Describe the behaviour expected from every student on MY CHUO"
                aria-label="Community guidelines"
              />
              <p className="text-xs text-muted-foreground">
                Keep the guidelines short and specific. They are referenced when moderating reports.
              </p>
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Owner account" description="Administrator identity" className="min-w-0">
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <UserAvatar src={profile?.avatar_url} name={profile?.username} size={44} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <span className="truncate">@{profile?.username ?? 'owner'}</span>
                    <Badge className="border-transparent bg-secondary text-primary">Owner</Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{profile?.email ?? 'No email on file'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg bg-muted p-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <p className="text-xs text-muted-foreground text-pretty">
                  Administrator privileges are assigned server-side and cannot be granted through registration. There is
                  exactly one owner account for MY CHUO.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Role: {profile?.role ?? 'owner'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {profile?.college?.name ?? 'No institution'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <UserCog className="h-3.5 w-3.5" />
                  {updatedAt ? `Settings updated ${dateTime(updatedAt)}` : 'Settings not yet saved'}
                </span>
              </div>
            </div>
          </AdminSectionCard>

          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Settings className="h-3.5 w-3.5" />
              Changes apply to every student as soon as you save.
            </p>
            <Button onClick={() => void handleSave()} disabled={saving}>
              <Save className="mr-1.5 h-4 w-4" />
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
