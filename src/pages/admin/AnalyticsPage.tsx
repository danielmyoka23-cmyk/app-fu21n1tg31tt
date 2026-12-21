import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, BarChart3, Building2, Eye, Heart, MessageSquare, RefreshCw, Sparkles, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell, AdminStatCard } from '@/components/layout/AdminShell';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  adminActivityBreakdown,
  adminCollegeDistribution,
  adminFetchPosts,
  adminStats,
  adminTimeseries,
  fetchAllColleges,
} from '@/services/api';
import type {
  ActivityBreakdown,
  AdminStats,
  College,
  CollegeDistribution,
  Post,
  TimeseriesPoint,
} from '@/types/types';
import { compactNumber } from '@/lib/format';

const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 8,
  fontSize: 12,
  color: 'hsl(var(--foreground))',
};

const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

function dayLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function dayKey(value: string) {
  return value.slice(0, 10);
}

export default function AnalyticsPage() {
  const [days, setDays] = useState('30');
  const [collegeId, setCollegeId] = useState('all');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [series, setSeries] = useState<TimeseriesPoint[]>([]);
  const [distribution, setDistribution] = useState<CollegeDistribution[]>([]);
  const [breakdown, setBreakdown] = useState<ActivityBreakdown | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextStats, nextSeries, nextDistribution, nextBreakdown, postResult, collegeRows] = await Promise.all([
        adminStats(),
        adminTimeseries(Number(days)),
        adminCollegeDistribution(),
        adminActivityBreakdown(),
        adminFetchPosts({ page: 1, pageSize: 200 }),
        fetchAllColleges(),
      ]);
      setStats(nextStats);
      setSeries(nextSeries);
      setDistribution(nextDistribution);
      setBreakdown(nextBreakdown);
      setPosts(postResult.items);
      setColleges(collegeRows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load analytics');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  const postTypeData = useMemo(() => {
    const buckets = new Map<string, { day: string; image: number; video: number; text: number }>();
    for (const point of series) {
      buckets.set(dayKey(point.day), { day: point.day, image: 0, video: 0, text: 0 });
    }
    for (const post of posts) {
      const key = dayKey(post.created_at);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      if (post.media_type === 'image') bucket.image += 1;
      else if (post.media_type === 'video') bucket.video += 1;
      else bucket.text += 1;
    }
    return Array.from(buckets.values());
  }, [series, posts]);

  const collegeData = useMemo(() => {
    const rows =
      collegeId === 'all' ? distribution : distribution.filter((row) => row.college_id === collegeId);
    return [...rows]
      .sort((a, b) => b.students - a.students)
      .slice(0, 10)
      .map((row) => ({ name: row.college_name, students: row.students, posts: row.posts }));
  }, [distribution, collegeId]);

  const verificationData = useMemo(
    () => [
      { name: 'Pending', value: breakdown?.verification_pending ?? 0 },
      { name: 'Approved', value: breakdown?.verification_approved ?? 0 },
      { name: 'Rejected', value: breakdown?.verification_rejected ?? 0 },
    ],
    [breakdown],
  );

  const reportData = useMemo(
    () => [
      { name: 'Pending', value: breakdown?.reports_pending ?? 0 },
      { name: 'Under review', value: breakdown?.reports_review ?? 0 },
      { name: 'Resolved', value: breakdown?.reports_resolved ?? 0 },
      { name: 'Rejected', value: breakdown?.reports_rejected ?? 0 },
    ],
    [breakdown],
  );

  const hasVerificationData = verificationData.some((entry) => entry.value > 0);

  return (
    <AdminShell
      title="Analytics"
      description="Growth, engagement and moderation trends"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <AdminSectionCard title="Filters" description="Choose a reporting window and institution" className="min-w-0">
          <div className="grid gap-3 p-4 md:grid-cols-2">
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger aria-label="Date range">
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Select value={collegeId} onValueChange={setCollegeId}>
              <SelectTrigger aria-label="Institution filter">
                <SelectValue placeholder="All institutions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All institutions</SelectItem>
                {colleges.map((college) => (
                  <SelectItem key={college.id} value={college.id}>
                    {college.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </AdminSectionCard>

        {loading && series.length === 0 ? (
          <LoadingBlock label="Loading analytics" />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <AdminStatCard label="Daily active" value={compactNumber(breakdown?.dau)} icon={Activity} tone="primary" hint="Last 24 hours" />
              <AdminStatCard label="Weekly active" value={compactNumber(breakdown?.wau)} icon={Users} hint="Last 7 days" />
              <AdminStatCard label="Monthly active" value={compactNumber(breakdown?.mau)} icon={Users} hint="Last 30 days" />
              <AdminStatCard label="Total students" value={compactNumber(stats?.total_users)} icon={Users} />
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <AdminStatCard label="Story views" value={compactNumber(breakdown?.story_views)} icon={Eye} />
              <AdminStatCard label="Story reactions" value={compactNumber(breakdown?.story_reactions)} icon={Heart} />
              <AdminStatCard label="Total posts" value={compactNumber(stats?.total_posts)} icon={Sparkles} />
              <AdminStatCard label="Total messages" value={compactNumber(stats?.total_messages)} icon={MessageSquare} />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <AdminSectionCard title="Student registration growth" description={`New accounts · last ${days} days`} className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="analyticsUsers" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.02} />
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
                        fill="url(#analyticsUsers)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </AdminSectionCard>

              <AdminSectionCard title="Post creation by type" description="Stacked daily totals" className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={postTypeData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12 }} tickFormatter={dayLabel} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={dayLabel} />
                      <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                      <Bar dataKey="image" name="Images" stackId="posts" fill="hsl(var(--chart-1))" />
                      <Bar dataKey="video" name="Videos" stackId="posts" fill="hsl(var(--chart-2))" />
                      <Bar dataKey="text" name="Text" stackId="posts" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </AdminSectionCard>

              <AdminSectionCard title="Likes and comments" description="Engagement trend" className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12 }} tickFormatter={dayLabel} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={dayLabel} />
                      <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                      <Line type="monotone" dataKey="likes" name="Likes" stroke="hsl(var(--chart-3))" strokeWidth={2} dot={false} />
                      <Line
                        type="monotone"
                        dataKey="comments"
                        name="Comments"
                        stroke="hsl(var(--chart-4))"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </AdminSectionCard>

              <AdminSectionCard
                title="Students by institution"
                description={collegeId === 'all' ? 'Top 10 institutions' : 'Selected institution'}
                className="min-w-0"
              >
                <div className="w-full min-w-0 overflow-hidden p-3">
                  {collegeData.length === 0 ? (
                    <p className="py-16 text-center text-sm text-muted-foreground">No institution data available.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart
                        data={collegeData}
                        layout="vertical"
                        margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          tick={{ fontSize: 12 }}
                          stroke="hsl(var(--muted-foreground))"
                          width={110}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                        <Bar dataKey="students" name="Students" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </AdminSectionCard>

              <AdminSectionCard title="Messaging activity" description="Messages sent per day" className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="analyticsMessages" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-5))" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="hsl(var(--chart-5))" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12 }} tickFormatter={dayLabel} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={dayLabel} />
                      <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                      <Area
                        type="monotone"
                        dataKey="messages"
                        name="Messages"
                        stroke="hsl(var(--chart-5))"
                        fill="url(#analyticsMessages)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </AdminSectionCard>

              <AdminSectionCard title="Verification outcomes" description="All-time request status" className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  {hasVerificationData ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                        <Pie
                          data={verificationData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={90}
                          paddingAngle={2}
                        >
                          {verificationData.map((entry, index) => (
                            <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="py-16 text-center text-sm text-muted-foreground">No verification requests yet.</p>
                  )}
                </div>
              </AdminSectionCard>

              <AdminSectionCard title="Report and moderation status" description="All-time report outcomes" className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={reportData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                      <Bar dataKey="value" name="Reports" radius={[4, 4, 0, 0]}>
                        {reportData.map((entry, index) => (
                          <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </AdminSectionCard>

              <AdminSectionCard title="Institution reach" description="Posts published per institution" className="min-w-0">
                <div className="w-full min-w-0 overflow-hidden p-3">
                  {collegeData.length === 0 ? (
                    <p className="py-16 text-center text-sm text-muted-foreground">No institution data available.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={collegeData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" interval={0} angle={-20} textAnchor="end" height={60} />
                        <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend layout="horizontal" wrapperStyle={{ paddingTop: 8 }} />
                        <Bar dataKey="posts" name="Posts" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </AdminSectionCard>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <BarChart3 className="h-3.5 w-3.5" />
              Post type breakdown is calculated from the 200 most recent posts. Institution filters apply to the
              institution charts.
            </p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Building2 className="h-3.5 w-3.5" />
              {colleges.length} institutions tracked · {distribution.length} with student activity.
            </p>
          </>
        )}
      </div>
    </AdminShell>
  );
}
