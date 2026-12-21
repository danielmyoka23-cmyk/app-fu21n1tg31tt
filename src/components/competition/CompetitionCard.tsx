import { Link } from 'react-router-dom';
import { CalendarDays, Trophy, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Competition } from '@/types/types';
import { PHASE_LABEL, competitionPhase, formatDateRange } from '@/lib/competition';

const PHASE_STYLE: Record<string, string> = {
  active: 'bg-compete-gold text-compete-navy',
  upcoming: 'bg-compete-blue text-white',
  completed: 'bg-muted text-muted-foreground',
  archived: 'bg-muted text-muted-foreground',
  draft: 'bg-muted text-muted-foreground',
};

export function CompetitionCard({
  competition,
  featured = false,
}: {
  competition: Competition;
  featured?: boolean;
}) {
  const phase = competitionPhase(competition);

  return (
    <Link
      to={`/competitions/${competition.id}`}
      className={cn(
        'ed-card ed-card-hover group block overflow-hidden',
        featured && 'md:col-span-2',
      )}
    >
      <div
        className={cn(
          'relative w-full overflow-hidden bg-muted',
          featured ? 'aspect-[16/9]' : 'aspect-[4/3]',
        )}
      >
        {competition.cover_image_url ? (
          <img decoding="async"
            src={competition.cover_image_url}
            alt={competition.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-compete-navy">
            <Trophy className="h-10 w-10 text-compete-gold/70" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span
            className={cn(
              'rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]',
              PHASE_STYLE[phase],
            )}
          >
            {PHASE_LABEL[phase]}
          </span>
          {competition.is_featured ? (
            <span className="rounded-full bg-compete-navy/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
              Featured
            </span>
          ) : null}
        </div>
      </div>

      <div className="space-y-2 p-4">
        {competition.category ? (
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-compete-blue">
            {competition.category.name}
          </p>
        ) : null}
        <h3 className="line-clamp-2 text-base font-bold text-foreground text-balance">
          {competition.title}
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground text-pretty">
          {competition.description ||
            'Open the challenge to read the rules and submit your entry.'}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDateRange(competition.start_at, competition.end_at)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            {competition.entry_count ?? 0} entries
          </span>
        </div>
      </div>
    </Link>
  );
}
