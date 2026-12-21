import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Podium } from '@/components/competition/Podium';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Button } from '@/components/ui/button';
import { supabase } from '@/db/supabase';
import { compactNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PHASE_LABEL, competitionPhase, formatDateRange } from '@/lib/competition';
import { fetchCompetition, fetchCompetitionLeaderboard } from '@/services/api';
import type { Competition, CompetitionLeaderboardRow } from '@/types/types';

const MEDAL_BADGE = [
  'bg-compete-gold text-compete-navy',
  'bg-compete-silver text-compete-navy',
  'bg-compete-bronze text-white',
];

export default function CompetitionLeaderboardPage() {
  const { competitionId } = useParams<{ competitionId: string }>();
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [rows, setRows] = useState<CompetitionLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!competitionId) return;
    try {
      const [item, list] = await Promise.all([
        fetchCompetition(competitionId),
        fetchCompetitionLeaderboard(competitionId),
      ]);
      setCompetition(item);
      setRows(list);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load the leaderboard');
    } finally {
      setLoading(false);
    }
  }, [competitionId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!competitionId) return;
    const channel = supabase
      .channel(`competition-board-${competitionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'competition_entries',
          filter: `competition_id=eq.${competitionId}`,
        },
        () => {
          void load();
        },
      )
      .subscribe();

    const timer = window.setInterval(() => {
      void load();
    }, 20000);

    return () => {
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [competitionId, load]);

  if (loading) {
    return (
      <AppShell>
        <LoadingBlock label="Loading leaderboard" />
      </AppShell>
    );
  }

  if (!competition) {
    return (
      <AppShell>
        <EmptyState
          icon={Trophy}
          title="Leaderboard unavailable"
          description="This competition may have been removed."
          action={
            <Button asChild>
              <Link to="/competitions">Back to competitions</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const phase = competitionPhase(competition);
  const frozen = phase === 'completed' || phase === 'archived';

  return (
    <AppShell>
      <div className="bg-compete-navy text-white">
        <div className="mx-auto w-full max-w-2xl px-4 py-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              asChild
              aria-label="Back to challenge"
              className="text-white hover:bg-white/10 hover:text-white"
            >
              <Link to={`/competitions/${competition.id}`}>
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-compete-gold">
                Leaderboard
              </p>
              <h1 className="truncate text-lg font-bold text-white">{competition.title}</h1>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]',
                frozen ? 'bg-white/15 text-white/80' : 'bg-compete-gold text-compete-navy',
              )}
            >
              {PHASE_LABEL[phase]}
            </span>
          </div>
          <p className="mt-2 text-xs text-white/70">
            {formatDateRange(competition.start_at, competition.end_at)}
            {frozen ? ' · Final ranking frozen' : ' · Updates live as students vote'}
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 py-5">
        {rows.length === 0 ? (
          <EmptyState
            icon={Crown}
            title="No ranked entries yet"
            description="The leaderboard appears once entries are approved and start collecting votes."
          />
        ) : (
          <>
            <div className="rounded-2xl border border-border bg-compete-surface p-4 shadow-sm">
              <Podium rows={rows} />
            </div>

            <div className="mt-6">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-compete-gold" />
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-foreground">
                  Full ranking
                </h2>
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-medium text-muted-foreground">
                  {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {rows.map((row) => {
                  const medal = row.rank_position <= 3 ? MEDAL_BADGE[row.rank_position - 1] : null;

                  return (
                    <Link
                      key={row.entry_id}
                      to={`/competitions/entry/${row.entry_id}`}
                      className="flex items-center gap-3 border-b border-border px-3 py-3 transition-colors last:border-b-0 hover:bg-muted"
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                          medal ?? 'bg-muted text-muted-foreground',
                        )}
                      >
                        {row.rank_position}
                      </span>

                      <UserAvatar src={row.avatar_url} name={row.username} size={36} />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          @{row.username}
                          {row.is_winner ? (
                            <span className="ml-1.5 rounded-full bg-compete-gold px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-compete-navy">
                              Winner
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {row.college_short_name ?? row.college_name ?? 'MY CHUO'}
                        </p>
                      </div>

                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {row.media_type === 'image' ? (
                          <img
                            src={row.media_url}
                            alt={row.caption || 'Entry'}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : row.thumbnail_url ? (
                          <img
                            src={row.thumbnail_url}
                            alt={row.caption || 'Entry'}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <video
                            src={row.media_url}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <div className="w-12 shrink-0 text-right">
                        <p className="text-sm font-bold leading-tight text-foreground">
                          {compactNumber(row.like_count)}
                        </p>
                        <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                          votes
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
