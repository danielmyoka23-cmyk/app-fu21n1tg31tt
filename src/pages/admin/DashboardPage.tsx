import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  Flag,
  Heart,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  Video,
  FileText,
  Clock,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell, AdminStatCard } from '@/components/layout/AdminShell';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { adminActivityBreakdown, adminStats, adminTimeseries } from '@/services/api';
import type { ActivityBreakdown, AdminStats, TimeseriesPoint } from '@/types/types';
import { compactNumber } from '@/lib/format';

const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 8,
  fontSize: 12,
  color: 'hsl(var(--foreground))',
};

function dayLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function StatGroup({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>
    </section>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [series, setSeries] = useState<TimeseriesPoint[]>([]);
  const [breakdown, setBreakdown] = useState<ActivityBreakdown | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextStats, nextSeries, nextBreakdown] = await Promise.all([
        adminStats(),
        adminTimeseries(14),
        adminActivityBreakdown(),
      ]);
      setStats(nextStats);
      setSeries(nextSeries);
      setBreakdown(nextBreakdown);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const chartData = series.map((point) => ({
    day: point.day,
    users: point.users,
    posts: point.posts,
    likes: point.likes,
    comments: point.comments,
  }));

  return (
    <AdminShell
      title="Owner dashboard"
      description="Platform health, growth and moderation at a glance"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      {loading && !stats ? (
        <LoadingBlock label="Loading platform overview" />
      ) : (
        <div className="space-y-6">
          <StatGroup title="Users" icon={Users}>
            <AdminStatCard label="Total students" value={compactNumber(stats?.total_users)} icon={Users} tone="primary" />
            <AdminStatCard label="Active accounts" value={compactNumber(stats?.active_users)} icon={UserCheck} />
            <AdminStatCard label="Online now" value={compactNumber(stats?.online_users)} icon={Activity} hint="Active in the last 5 minutes" />
            <AdminStatCard label="New (7 days)" value={compactNumber(stats?.new_users_7d)} icon={Sparkles} tone="primary" />
            <AdminStatCard label="Verified" value={compactNumber(stats?.verified_users)} icon={BadgeCheck} />
            <AdminStatCard label="Unverified" value={compactNumber(stats?.unverified_users)} icon={ShieldAlert} />
            <AdminStatCard label="Suspended" value={compactNumber(stats?.suspended_users)} icon={AlertTriangle} tone="warning" />
            <AdminStatCard label="Blocked" value={compactNumber(stats?.blocked_users)} icon={ShieldAlert} tone="danger" />
          </StatGroup>

          <StatGroup title="Content" icon={Layers}>
            <AdminStatCard label="Institutions" value={compactNumber(stats?.total_colleges)} icon={Building2} />
            <AdminStatCard label="Active institutions" value={compactNumber(stats?.active_colleges)} icon={Building2} />
            <AdminStatCard label="Posts" value={compactNumber(stats?.total_posts)} icon={FileText} tone="primary" />
            <AdminStatCard label="New posts (7 days)" value={compactNumber(stats?.new_posts_7d)} icon={Sparkles} />
            <AdminStatCard label="Image posts" value={compactNumber(stats?.image_posts)} icon={ImageIcon} />
            <AdminStatCard label="Video posts" value={compactNumber(stats?.video_posts)} icon={Video} />
            <AdminStatCard label="Text posts" value={compactNumber(stats?.text_posts)} icon={FileText} />
            <AdminStatCard label="Stories" value={compactNumber(stats?.total_stories)} icon={Layers} />
          </StatGroup>

          <StatGroup title="Engagement" icon={Heart}>
            <AdminStatCard label="Likes" value={compactNumber(stats?.total_likes)} icon={Heart} tone="primary" />
            <AdminStatCard label="Comments" value={compactNumber(stats?.total_comments)} icon={MessageSquare} />
            <AdminStatCard label="Conversations" value={compactNumber(stats?.total_chats)} icon={MessageSquare} />
            <AdminStatCard label="Messages" value={compactNumber(stats?.total_messages)} icon={MessageSquare} />
          </StatGroup>

          <StatGroup title="Moderation" icon={Flag}>
            <AdminStatCard label="Reports" value={compactNumber(stats?.total_reports)} icon={Flag} />
            <AdminStatCard label="Open reports" value={compactNumber(stats?.open_reports)} icon={Flag} tone="danger" />
            <AdminStatCard
              label="Pending verifications"
              value={compactNumber(stats?.pending_verifications)}
              icon={BadgeCheck}
              tone="warning"
            />
            <AdminStatCard label="Daily active" value={compactNumber(breakdown?.dau)} icon={Activity} hint="Last 24 hours" />
          </StatGroup>

          <div className="grid gap-4 md:grid-cols-2">
            <AdminSectionCard
              title="New students vs new posts"
              description="Last 14 days"
              className="min-w-0"
            >
              <div className="w-full min-w-0 overflow-hidden p-3">
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="dashPosts" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} tickFormatter={dayLabel} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={dayLabel} />
                    <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                    <Area
                      type="monotone"
                      dataKey="users"
                      name="New students"
                      stroke="hsl(var(--chart-1))"
                      fill="url(#dashUsers)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="posts"
                      name="New posts"
                      stroke="hsl(var(--chart-2))"
                      fill="url(#dashPosts)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </AdminSectionCard>

            <AdminSectionCard title="Likes and comments" description="Last 14 days" className="min-w-0">
              <div className="w-full min-w-0 overflow-hidden p-3">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} tickFormatter={dayLabel} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={dayLabel} />
                    <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                    <Bar dataKey="likes" name="Likes" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="comments" name="Comments" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </AdminSectionCard>
          </div>

          <AdminSectionCard
            title="Needs attention"
            description="Items waiting on the platform owner"
            action={
              <Button variant="ghost" size="sm" asChild>
                <Link to="/admin/reports">
                  Open queue
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            }
          >
            <div className="divide-y divide-border">
              <Link
                to="/admin/verification"
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <BadgeCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">Verification requests</p>
                  <p className="truncate text-xs text-muted-foreground">Students waiting for the blue badge</p>
                </div>
                <span className="shrink-0 text-lg font-bold text-foreground">
                  {compactNumber(stats?.pending_verifications)}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
              <Link to="/admin/reports" className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                  <Flag className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">Open reports</p>
                  <p className="truncate text-xs text-muted-foreground">Safety reports awaiting a decision</p>
                </div>
                <span className="shrink-0 text-lg font-bold text-foreground">{compactNumber(stats?.open_reports)}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                to="/admin/users?status=suspended"
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">Suspended accounts</p>
                  <p className="truncate text-xs text-muted-foreground">Review restrictions you have applied</p>
                </div>
                <span className="shrink-0 text-lg font-bold text-foreground">{compactNumber(stats?.suspended_users)}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </div>
          </AdminSectionCard>

          <div className="grid gap-3 md:grid-cols-3">
            <AdminStatCard label="Weekly active" value={compactNumber(breakdown?.wau)} icon={Activity} hint="Last 7 days" />
            <AdminStatCard label="Monthly active" value={compactNumber(breakdown?.mau)} icon={Activity} hint="Last 30 days" />
            <AdminStatCard
              label="Story reactions"
              value={compactNumber(breakdown?.story_reactions)}
              icon={Heart}
              hint={`${compactNumber(breakdown?.story_views)} story views`}
            />
          </div>

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Figures are calculated live from the platform database each time you refresh.
          </p>
        </div>
      )}
    </AdminShell>
  );
}
