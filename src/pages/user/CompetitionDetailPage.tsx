import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Crown,
  Loader2,
  Share2,
  Trophy,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { EntryCard } from '@/components/competition/EntryCard';
import { SubmitEntryDialog } from '@/components/competition/SubmitEntryDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { compactNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  PHASE_LABEL,
  canSubmitEntry,
  canVote,
  competitionPhase,
  daysLeft,
  formatDateRange,
} from '@/lib/competition';
import {
  fetchCompetition,
  fetchCompetitionEntries,
  toggleCompetitionEntryLike,
} from '@/services/api';
import type { Competition, CompetitionEntry } from '@/types/types';

export default function CompetitionDetailPage() {
  const { competitionId } = useParams<{ competitionId: string }>();
  const { profile } = useAuth();
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [entries, setEntries] = useState<CompetitionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [busyEntry, setBusyEntry] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!competitionId) return;
    setLoading(true);
    try {
      const [item, list] = await Promise.all([
        fetchCompetition(competitionId),
        fetchCompetitionEntries(competitionId, profile?.id ?? null),
      ]);
      setCompetition(item);
      setEntries(list);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load this competition');
    } finally {
      setLoading(false);
    }
  }, [competitionId, profile?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleVote = async (entry: CompetitionEntry) => {
    if (!profile) {
      toast.error('Sign in to vote');
      return;
    }
    setBusyEntry(entry.id);
    try {
      const result = await toggleCompetitionEntryLike(entry.id);
      setEntries((prev) =>
        prev
          .map((item) =>
            item.id === entry.id
              ? { ...item, liked: result.liked, like_count: result.likeCount }
              : item,
          )
          .sort((a, b) => b.like_count - a.like_count),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not register your vote');
    } finally {
      setBusyEntry(null);
    }
  };

  const handleShare = async () => {
    if (!competition) return;
    const url = `${window.location.origin}/competitions/${competition.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: competition.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied');
      }
    } catch {
      /* user dismissed the share sheet */
    }
  };

  if (loading) {
    return (
      <AppShell>
        <LoadingBlock label="Loading challenge" />
      </AppShell>
    );
  }

  if (!competition) {
    return (
      <AppShell>
        <EmptyState
          icon={Trophy}
          title="Challenge not found"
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
  const myEntries = entries.filter((entry) => entry.user_id === profile?.id);
  const votingOpen = canVote(competition);
  const submissionOpen = canSubmitEntry(competition);

  return (
    <AppShell>
      <div className="relative w-full overflow-hidden bg-muted">
        <div className="aspect-[16/10] w-full md:aspect-[16/7]">
          {competition.cover_image_url ? (
            <img decoding="async"
              src={competition.cover_image_url}
              alt={competition.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-compete-navy">
              <Trophy className="h-12 w-12 text-primary-foreground/70" />
            </div>
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <Button
            variant="ghost"
            size="icon"
            className="border border-white/50 text-white hover:bg-white/15"
            asChild
          >
            <Link to="/competitions" aria-label="Back to competitions">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="border border-white/50 text-white hover:bg-white/15"
            onClick={handleShare}
            aria-label="Share this challenge"
          >
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
        <div className="absolute inset-x-0 bottom-0 space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-foreground">
              {PHASE_LABEL[phase]}
            </span>
            {competition.category ? (
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                {competition.category.name}
              </span>
            ) : null}
          </div>
          <h1 className="text-xl font-bold text-white text-balance md:text-2xl">
            {competition.title}
          </h1>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDateRange(competition.start_at, competition.end_at)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            {entries.length} entries
          </span>
          {phase === 'active' ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
              {daysLeft(competition.end_at)} days left
            </span>
          ) : null}
        </div>

        {competition.description ? (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground text-pretty">
            {competition.description}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            onClick={() => setSubmitOpen(true)}
            disabled={!submissionOpen || !profile}
            className="flex-1 md:flex-none"
          >
            {submissionOpen ? 'Submit your entry' : 'Submissions closed'}
          </Button>
          <Button variant="outline" asChild className="flex-1 md:flex-none">
            <Link to={`/competitions/${competition.id}/leaderboard`}>
              <Crown className="mr-2 h-4 w-4" /> Leaderboard
            </Link>
          </Button>
        </div>

        {!profile ? (
          <p className="mt-2 text-xs text-muted-foreground">
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>{' '}
            to submit an entry and vote.
          </p>
        ) : null}

        {competition.rules ? (
          <section className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-foreground">
              Rules
            </h2>
            <div className="sig-masthead-rule mt-2" />
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground text-pretty">
              {competition.rules}
            </p>
          </section>
        ) : null}

        {myEntries.length > 0 ? (
          <section className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-foreground">
              Your entry
            </h2>
            <div className="sig-masthead-rule mt-2" />
            <div className="mt-3 space-y-2">
              {myEntries.map((entry) => (
                <Link
                  key={entry.id}
                  to={`/competitions/entry/${entry.id}`}
                  className="ed-card flex items-center gap-3 p-3"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                    {entry.media_type === 'image' ? (
                      <img decoding="async"
                        src={entry.media_url}
                        alt={entry.caption || 'Your entry'}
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
                    <p className="truncate text-sm font-semibold text-foreground">
                      {entry.caption || 'Untitled entry'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.status === 'pending'
                        ? 'Waiting for owner approval'
                        : entry.status === 'approved'
                          ? `${compactNumber(entry.like_count)} votes`
                          : entry.rejection_reason || 'Not approved'}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]',
                      entry.status === 'approved'
                        ? 'bg-secondary text-secondary-foreground'
                        : entry.status === 'pending'
                          ? 'bg-muted text-muted-foreground'
                          : 'bg-destructive/10 text-destructive',
                    )}
                  >
                    {entry.status}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-foreground">
            Entries
          </h2>
          <div className="sig-masthead-rule mt-2" />
          {entries.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No approved entries yet"
              description="Be the first student to enter this challenge."
            />
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
              {entries.map((entry, index) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  rank={index + 1}
                  busy={busyEntry === entry.id}
                  canVote={votingOpen && entry.user_id !== profile?.id}
                  onLike={handleVote}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <SubmitEntryDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        competition={competition}
        existingCount={myEntries.length}
        onSubmitted={() => void load()}
      />
    </AppShell>
  );
}
