import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Flame, Sparkles, Trophy } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { CompetitionCard } from '@/components/competition/CompetitionCard';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Button } from '@/components/ui/button';
import { compactNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { competitionPhase } from '@/lib/competition';
import {
  fetchCompetitionCategories,
  fetchCompetitionLeaderboard,
  fetchCompetitions,
} from '@/services/api';
import type {
  Competition,
  CompetitionCategory,
  CompetitionLeaderboardRow,
} from '@/types/types';

type Filter = 'all' | string;

export default function CompetitionHomePage() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [categories, setCategories] = useState<CompetitionCategory[]>([]);
  const [topRows, setTopRows] = useState<CompetitionLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, cats] = await Promise.all([
        fetchCompetitions(),
        fetchCompetitionCategories(),
      ]);
      setCompetitions(list);
      setCategories(cats);

      const active = list.filter((item) => competitionPhase(item) === 'active');
      const lead = active.find((item) => item.is_featured) ?? active[0];
      if (lead) {
        const rows = await fetchCompetitionLeaderboard(lead.id);
        setTopRows(rows.slice(0, 5));
      } else {
        setTopRows([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? competitions
        : competitions.filter((item) => item.category_id === filter),
    [competitions, filter],
  );

  const featured = filtered.filter((item) => item.is_featured);
  const active = filtered.filter((item) => competitionPhase(item) === 'active');
  const upcoming = filtered.filter((item) => competitionPhase(item) === 'upcoming');
  const completed = filtered.filter((item) => {
    const phase = competitionPhase(item);
    return phase === 'completed' || phase === 'archived';
  });
  const popular = [...filtered]
    .sort((a, b) => (b.entry_count ?? 0) - (a.entry_count ?? 0))
    .slice(0, 4);

  return (
    <AppShell>
      <PageHeader
        title="UN Competition"
        subtitle="Student challenges across Tanzania"
        icon={Trophy}
      />

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        <section className="relative overflow-hidden rounded-2xl bg-compete-navy px-5 py-6 text-white shadow-sm">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-compete-gold/15" />
          <div className="absolute -bottom-12 right-12 h-28 w-28 rounded-full bg-compete-blue/25" />
          <div className="relative space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-compete-gold">
              Compete. Vote. Win.
            </p>
            <h2 className="text-xl font-bold text-balance text-white">
              Show Tanzania what your campus can do
            </h2>
            <p className="max-w-md text-sm text-white/75 text-pretty">
              Enter a challenge, collect votes from fellow students, and climb the live leaderboard.
            </p>
            <Button
              variant="ghost"
              className="mt-1 border border-compete-gold/70 text-compete-gold hover:bg-compete-gold/10 hover:text-compete-gold"
              asChild
            >
              <Link to={active[0] ? `/competitions/${active[0].id}` : '/competitions'}>
                {active[0] ? 'Join an active challenge' : 'Browse challenges'}
              </Link>
            </Button>
          </div>
        </section>

        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
              filter === 'all'
                ? 'border-compete-navy bg-compete-navy text-white'
                : 'border-border bg-card text-muted-foreground hover:text-foreground',
            )}
          >
            All categories
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setFilter(category.id)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                filter === category.id
                  ? 'border-compete-navy bg-compete-navy text-white'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {category.name}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingBlock label="Loading competitions" />
        ) : competitions.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No competitions yet"
            description="The MY CHUO owner has not published a challenge yet. Check back soon."
          />
        ) : (
          <div className="mt-6 space-y-8">
            {featured.length > 0 ? (
              <section className="space-y-3">
                <SectionTitle icon={Sparkles} title="Featured challenges" />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {featured.slice(0, 2).map((item, index) => (
                    <CompetitionCard key={item.id} competition={item} featured={index === 0} />
                  ))}
                </div>
              </section>
            ) : null}

            {active.length > 0 ? (
              <section className="space-y-3">
                <SectionTitle icon={Flame} title="Active competitions" />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {active.map((item) => (
                    <CompetitionCard key={item.id} competition={item} />
                  ))}
                </div>
              </section>
            ) : null}

            {topRows.length > 0 ? (
              <section className="space-y-3">
                <SectionTitle icon={Crown} title="Top participants" />
                <div className="ed-card divide-y divide-border overflow-hidden">
                  {topRows.map((row, index) => (
                    <Link
                      key={row.entry_id}
                      to={`/competitions/entry/${row.entry_id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted"
                    >
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                          index === 0
                            ? 'bg-compete-gold text-compete-navy'
                            : index === 1
                              ? 'bg-compete-silver text-compete-navy'
                              : index === 2
                                ? 'bg-compete-bronze text-white'
                                : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {index + 1}
                      </span>
                      <UserAvatar src={row.avatar_url} name={row.username} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          @{row.username}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {row.college_short_name ?? row.college_name ?? 'MY CHUO'}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-compete-navy">
                        {compactNumber(row.like_count)}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {upcoming.length > 0 ? (
              <section className="space-y-3">
                <SectionTitle icon={Trophy} title="Upcoming competitions" />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {upcoming.map((item) => (
                    <CompetitionCard key={item.id} competition={item} />
                  ))}
                </div>
              </section>
            ) : null}

            {popular.length > 0 ? (
              <section className="space-y-3">
                <SectionTitle icon={Flame} title="Popular challenges" />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {popular.map((item) => (
                    <CompetitionCard key={item.id} competition={item} />
                  ))}
                </div>
              </section>
            ) : null}

            {completed.length > 0 ? (
              <section className="space-y-3">
                <SectionTitle icon={Trophy} title="Completed competitions" />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {completed.map((item) => (
                    <CompetitionCard key={item.id} competition={item} />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-compete-gold" />
      <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-foreground">{title}</h2>
      <div className="sig-masthead-rule flex-1" />
    </div>
  );
}
