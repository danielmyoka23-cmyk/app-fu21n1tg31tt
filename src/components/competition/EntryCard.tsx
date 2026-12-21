import { Link } from 'react-router-dom';
import { Heart, Play } from 'lucide-react';
import { UserAvatar } from '@/components/user/UserAvatar';
import { compactNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CompetitionEntry } from '@/types/types';

export function EntryCard({
  entry,
  rank,
  onLike,
  busy = false,
  canVote = true,
}: {
  entry: CompetitionEntry;
  rank?: number;
  onLike?: (entry: CompetitionEntry) => void;
  busy?: boolean;
  canVote?: boolean;
}) {
  return (
    <article className="ed-card group overflow-hidden">
      <Link to={`/competitions/entry/${entry.id}`} className="block">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
          {entry.media_type === 'video' ? (
            entry.thumbnail_url ? (
              <img decoding="async"
                src={entry.thumbnail_url}
                alt={entry.caption || 'Competition entry'}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <video
                src={entry.media_url}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            )
          ) : (
            <img decoding="async"
              src={entry.media_url}
              alt={entry.caption || 'Competition entry'}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}

          {entry.media_type === 'video' ? (
            <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white">
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
          ) : null}

          {typeof rank === 'number' ? (
            <span
              className={cn(
                'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] shadow-sm',
                rank === 1
                  ? 'bg-compete-gold text-compete-navy'
                  : rank === 2
                    ? 'bg-compete-silver text-compete-navy'
                    : rank === 3
                      ? 'bg-compete-bronze text-white'
                      : 'bg-background/90 text-foreground',
              )}
            >
              #{rank}
            </span>
          ) : null}
        </div>
      </Link>

      <div className="space-y-2 p-3">
        <div className="flex items-center gap-2">
          <UserAvatar src={entry.author?.avatar_url} name={entry.author?.username} size={28} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              @{entry.author?.username ?? 'student'}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              {entry.author?.college?.short_name ?? entry.author?.college?.name ?? 'MY CHUO'}
            </p>
          </div>
        </div>

        {entry.caption ? (
          <p className="line-clamp-2 text-xs text-muted-foreground text-pretty">{entry.caption}</p>
        ) : null}

        <button
          type="button"
          onClick={() => onLike?.(entry)}
          disabled={busy || !canVote}
          aria-label={entry.liked ? 'Remove your vote' : 'Vote for this entry'}
          className={cn(
            'flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-bold transition-colors',
            entry.liked
              ? 'border-compete-gold bg-compete-gold text-compete-navy'
              : 'border-compete-blue/40 text-compete-blue hover:bg-compete-blue/10',
            (busy || !canVote) && 'opacity-60',
          )}
        >
          <Heart className={cn('h-4 w-4', entry.liked && 'fill-current')} />
          {compactNumber(entry.like_count)}
        </button>
      </div>
    </article>
  );
}
