import type { Competition } from '@/types/types';

export type CompetitionPhase = 'draft' | 'upcoming' | 'active' | 'completed' | 'archived';

type CompetitionTiming = Pick<Competition, 'status' | 'start_at' | 'end_at'>;

export function competitionPhase(competition: CompetitionTiming, now = Date.now()): CompetitionPhase {
  if (competition.status === 'draft') return 'draft';
  if (competition.status === 'archived') return 'archived';
  const start = new Date(competition.start_at).getTime();
  const end = new Date(competition.end_at).getTime();
  if (now < start) return 'upcoming';
  if (competition.status === 'closed' || now > end) return 'completed';
  return 'active';
}

export const PHASE_LABEL: Record<CompetitionPhase, string> = {
  draft: 'Draft',
  upcoming: 'Upcoming',
  active: 'Active',
  completed: 'Completed',
  archived: 'Archived',
};

export function canSubmitEntry(
  competition: CompetitionTiming & { participation_open: boolean },
  now = Date.now(),
): boolean {
  return competitionPhase(competition, now) === 'active' && competition.participation_open;
}

export function canVote(competition: CompetitionTiming, now = Date.now()): boolean {
  return competitionPhase(competition, now) === 'active';
}

export function formatDateRange(startAt: string, endAt: string): string {
  const format = (value: string) =>
    new Date(value).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  return `${format(startAt)} – ${format(endAt)}`;
}

export function daysLeft(endAt: string): number {
  return Math.max(0, Math.ceil((new Date(endAt).getTime() - Date.now()) / 86_400_000));
}
