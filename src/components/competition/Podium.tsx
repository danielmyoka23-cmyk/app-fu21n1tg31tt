import { Link } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { UserAvatar } from '@/components/user/UserAvatar';
import { compactNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CompetitionLeaderboardRow } from '@/types/types';

const VISUAL_ORDER = [1, 0, 2];
const COLUMN_HEIGHT = ['h-20', 'h-28', 'h-16'];

/** Gold, silver and bronze — the only three ranks that get a medal. */
const MEDAL = [
  { badge: 'bg-compete-gold text-compete-navy', column: 'bg-compete-gold/15 border-compete-gold/40' },
  { badge: 'bg-compete-silver text-compete-navy', column: 'bg-compete-silver/15 border-compete-silver/40' },
  { badge: 'bg-compete-bronze text-white', column: 'bg-compete-bronze/15 border-compete-bronze/40' },
];

export function Podium({ rows }: { rows: CompetitionLeaderboardRow[] }) {
  const top = rows.slice(0, 3);
  if (top.length === 0) return null;

  return (
    <div className="grid grid-cols-3 items-end gap-2 md:gap-4">
      {VISUAL_ORDER.map((slot, index) => {
        const row = top[slot];
        if (!row) return <div key={`empty-${slot}`} />;
        const isFirst = slot === 0;
        const medal = MEDAL[slot];

        return (
          <Link
            key={row.entry_id}
            to={`/competitions/entry/${row.entry_id}`}
            className="group flex min-w-0 flex-col items-center gap-2"
          >
            <div className="relative">
              {isFirst ? (
                <Crown className="absolute -top-5 left-1/2 h-5 w-5 -translate-x-1/2 text-compete-gold" />
              ) : null}
              <UserAvatar
                src={row.avatar_url}
                name={row.username}
                size={isFirst ? 64 : 52}
                ring={isFirst}
              />
              <span
                className={cn(
                  'absolute -bottom-1 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full text-[10px] font-bold shadow-sm',
                  medal.badge,
                )}
              >
                {slot + 1}
              </span>
            </div>

            <div className="w-full min-w-0 text-center">
              <p className="truncate text-xs font-semibold text-foreground">@{row.username}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {row.college_short_name ?? row.college_name ?? 'MY CHUO'}
              </p>
            </div>

            <div
              className={cn(
                'flex w-full flex-col items-center justify-center gap-0.5 rounded-t-lg border border-b-0 px-1',
                COLUMN_HEIGHT[index],
                medal.column,
              )}
            >
              <span className="text-sm font-bold text-foreground">
                {compactNumber(row.like_count)}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                votes
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
