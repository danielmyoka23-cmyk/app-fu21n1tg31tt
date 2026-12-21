import { EyeOff, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Shared anonymous-posting control.
 *
 * The whole row is the tap target so it stays comfortable on mobile, and the
 * ON/OFF wording is spelled out in the label rather than implied by the switch
 * position alone — colour is never the only signal.
 */
export function AnonymousToggle({
  checked,
  onChange,
  tone = 'light',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  tone?: 'light' | 'dark';
}) {
  const dark = tone === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={checked ? 'Anonymous posting on' : 'Anonymous posting off'}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors',
        checked
          ? dark
            ? 'border-primary/60 bg-primary/15'
            : 'border-primary/50 bg-primary/5'
          : dark
            ? 'border-white/15 bg-white/5'
            : 'border-border bg-muted/40',
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors',
          checked
            ? 'bg-primary text-primary-foreground'
            : dark
              ? 'bg-white/10 text-white/70'
              : 'bg-muted text-muted-foreground',
        )}
      >
        {checked ? <EyeOff className="h-5 w-5" /> : <UserRound className="h-5 w-5" />}
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block text-sm font-semibold',
            checked ? 'text-primary' : dark ? 'text-white' : 'text-foreground',
          )}
        >
          Anonymous Posting {checked ? 'ON' : 'OFF'}
        </span>
        <span
          className={cn(
            'mt-0.5 block text-[11px] leading-snug',
            dark ? 'text-white/60' : 'text-muted-foreground',
          )}
        >
          {checked
            ? 'Your identity will be hidden from other students.'
            : 'Your name and profile will be visible.'}
        </span>
      </span>

      <span
        aria-hidden
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors',
          checked ? 'bg-primary' : dark ? 'bg-white/25' : 'bg-muted-foreground/35',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  );
}
