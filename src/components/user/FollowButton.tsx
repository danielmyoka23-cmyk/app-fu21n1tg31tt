import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { fetchFollowState, followUser, unfollowUser } from '@/services/api';
import type { Profile } from '@/types/types';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

type State = 'none' | 'pending' | 'accepted';

export function FollowButton({
  target,
  onChange,
  size = 'sm',
  className,
}: {
  target: Profile;
  onChange?: (state: State) => void;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}) {
  const { profile } = useAuth();
  const [state, setState] = useState<State>('none');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!profile || profile.id === target.id) return;
    fetchFollowState(profile.id, target.id)
      .then((next) => {
        if (active) setState(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [profile?.id, target.id]);

  if (!profile || profile.id === target.id) return null;

  const handleClick = async () => {
    setBusy(true);
    try {
      if (state === 'none') {
        const next = await followUser(profile.id, target);
        setState(next);
        onChange?.(next);
        toast.success(next === 'pending' ? 'Follow request sent' : `Following @${target.username}`);
      } else {
        await unfollowUser(profile.id, target.id);
        setState('none');
        onChange?.('none');
        toast.success(`Unfollowed @${target.username}`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update follow state');
    } finally {
      setBusy(false);
    }
  };

  const label = state === 'accepted' ? 'Following' : state === 'pending' ? 'Requested' : 'Follow';

  return (
    <Button
      size={size}
      variant={state === 'none' ? 'default' : 'secondary'}
      className={className}
      onClick={handleClick}
      disabled={busy}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : label}
    </Button>
  );
}
