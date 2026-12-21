import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Flag, Heart, Loader2, Share2, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { ReportEntryDialog } from '@/components/competition/ReportEntryDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { compactNumber, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { canVote, competitionPhase } from '@/lib/competition';
import { fetchCompetitionEntry, toggleCompetitionEntryLike } from '@/services/api';
import type { CompetitionEntry } from '@/types/types';

export default function CompetitionEntryPage() {
  const { entryId } = useParams<{ entryId: string }>();
  const { profile } = useAuth();
  const [entry, setEntry] = useState<CompetitionEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const load = useCallback(async () => {
    if (!entryId) return;
    setLoading(true);
    try {
      const item = await fetchCompetitionEntry(entryId, profile?.id ?? null);
      setEntry(item);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load this entry');
    } finally {
      setLoading(false);
    }
  }, [entryId, profile?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleVote = async () => {
    if (!entry) return;
    if (!profile) {
      toast.error('Sign in to vote');
      return;
    }
    setBusy(true);
    try {
      const result = await toggleCompetitionEntryLike(entry.id);
      setEntry({ ...entry, liked: result.liked, like_count: result.likeCount });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not register your vote');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    if (!entry) return;
    const url = `${window.location.origin}/competitions/entry/${entry.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: entry.caption || 'MY CHUO competition entry', url });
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
        <LoadingBlock label="Loading entry" />
      </AppShell>
    );
  }

  if (!entry) {
    return (
      <AppShell>
        <EmptyState
          icon={Trophy}
          title="Entry not found"
          description="This entry may have been removed by the owner."
          action={
            <Button asChild>
              <Link to="/competitions">Back to competitions</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const isOwn = entry.user_id === profile?.id;
  const votingOpen = entry.competition ? canVote(entry.competition) : false;
  const phase = entry.competition ? competitionPhase(entry.competition) : 'active';

  return (
    <AppShell>
      <div className="relative w-full bg-black">
        <div className="relative mx-auto flex max-h-[78dvh] w-full items-center justify-center">
          {entry.media_type === 'video' ? (
            <video
              src={entry.media_url}
              poster={entry.thumbnail_url ?? undefined}
              controls
              playsInline
              preload="metadata"
              className="max-h-[78dvh] w-full object-contain"
            />
          ) : (
            <img decoding="async"
              src={entry.media_url}
              alt={entry.caption || 'Competition entry'}
              className="max-h-[78dvh] w-full object-contain"
            />
          )}

          <Button
            variant="ghost"
            size="icon"
            className="absolute left-3 top-3 border border-white/50 text-white hover:bg-white/15"
            asChild
          >
            <Link
              to={entry.competition_id ? `/competitions/${entry.competition_id}` : '/competitions'}
              aria-label="Back to challenge"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        <div className="flex items-center gap-3">
          <UserAvatar src={entry.author?.avatar_url} name={entry.author?.username} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Link
                to={isOwn ? '/profile' : `/u/${entry.author?.username}`}
                className="truncate text-sm font-semibold text-foreground hover:underline"
              >
                @{entry.author?.username ?? 'student'}
              </Link>
              <VerifiedBadge verified={entry.author?.is_verified} size={15} />
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {entry.author?.college?.name ?? 'MY CHUO'} · {timeAgo(entry.created_at)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleShare}
            aria-label="Share this entry"
          >
            <Share2 className="h-5 w-5" />
          </Button>
          {!isOwn ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setReportOpen(true)}
              aria-label="Report this entry"
            >
              <Flag className="h-5 w-5" />
            </Button>
          ) : null}
        </div>

        {entry.caption ? (
          <h1 className="mt-3 text-base font-bold text-foreground text-balance">{entry.caption}</h1>
        ) : null}
        {entry.description ? (
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground text-pretty">
            {entry.description}
          </p>
        ) : null}

        {entry.competition ? (
          <Link
            to={`/competitions/${entry.competition.id}`}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <Trophy className="h-3.5 w-3.5" />
            {entry.competition.title}
          </Link>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <Button
            onClick={handleVote}
            disabled={busy || isOwn || !votingOpen}
            variant={entry.liked ? 'default' : 'outline'}
            className="flex-1"
          >
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Heart className={cn('mr-2 h-4 w-4', entry.liked && 'fill-current')} />
            )}
            {compactNumber(entry.like_count)} votes
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/competitions/${entry.competition_id}/leaderboard`}>Leaderboard</Link>
          </Button>
        </div>

        {isOwn ? (
          <p className="mt-2 text-xs text-muted-foreground">
            You cannot vote for your own entry.
          </p>
        ) : !votingOpen ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {phase === 'upcoming'
              ? 'Voting opens when the challenge starts.'
              : 'Voting is closed for this challenge.'}
          </p>
        ) : null}
      </div>

      <ReportEntryDialog open={reportOpen} onOpenChange={setReportOpen} entryId={entry.id} />
    </AppShell>
  );
}
