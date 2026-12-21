import { formatDistanceToNowStrict, format, isToday, isYesterday } from 'date-fns';

export function timeAgo(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (diff < 60_000) return 'just now';
  return `${formatDistanceToNowStrict(date)} ago`;
}

export function shortDate(value: string | null | undefined): string {
  if (!value) return '—';
  return format(new Date(value), 'd MMM yyyy');
}

export function dateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return format(new Date(value), 'd MMM yyyy, HH:mm');
}

export function messageTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (isToday(date)) return format(date, 'HH:mm');
  if (isYesterday(date)) return `Yesterday ${format(date, 'HH:mm')}`;
  return format(date, 'd MMM, HH:mm');
}

export function storyAge(value: string): string {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000));
  return hours < 1 ? 'Just now' : `${hours}h ago`;
}

export function hoursLeft(expiresAt: string): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 3_600_000));
}

export function compactNumber(value: number | null | undefined): string {
  const n = value ?? 0;
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
}

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#[a-zA-Z0-9_]+/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

export function extractMentions(text: string): string[] {
  const matches = text.match(/@[a-zA-Z0-9_]{3,30}/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}
