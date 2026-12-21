import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

export function UserAvatar({
  src,
  name,
  size = 40,
  className,
  ring = false,
}: {
  src?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  return (
    <Avatar
      className={cn(
        'shrink-0 border border-border bg-muted',
        ring && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? <AvatarImage src={src} alt={name ?? 'User avatar'} loading="lazy" /> : null}
      <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
