import { BadgeCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function VerifiedBadge({
  verified,
  className,
  size = 16,
}: {
  verified?: boolean | null;
  className?: string;
  size?: number;
}) {
  if (!verified) return null;
  return (
    <BadgeCheck
      aria-label="Verified account"
      className={cn('shrink-0 text-primary', className)}
      style={{ width: size, height: size }}
      strokeWidth={2.4}
    />
  );
}
