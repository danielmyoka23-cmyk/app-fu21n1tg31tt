import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Loader2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { fetchVideoViewers } from '@/services/api';
import type { VideoViewer } from '@/types/types';
import { compactNumber, timeAgo } from '@/lib/format';

const PAGE_SIZE = 30;

export function VideoViewersSheet({
  postId,
  total,
  open,
  onOpenChange,
}: {
  postId: string;
  total: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [viewers, setViewers] = useState<VideoViewer[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const load = useCallback(
    async (offset: number) => {
      if (offset === 0) setLoading(true);
      else setLoadingMore(true);
      try {
        const rows = await fetchVideoViewers(postId, PAGE_SIZE, offset);
        setViewers((prev) => (offset === 0 ? rows : [...prev, ...rows]));
        setHasMore(rows.length === PAGE_SIZE);
        setError(null);
      } catch {
        setError('Only the video owner can see the full viewers list.');
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [postId],
  );

  useEffect(() => {
    if (!open) return;
    setViewers([]);
    setHasMore(true);
    void load(0);
  }, [open, load]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[80dvh] rounded-t-2xl">
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Eye className="h-4 w-4 text-primary" />
            {compactNumber(total)} {total === 1 ? 'view' : 'views'}
          </SheetTitle>
          <SheetDescription>People who watched this video, newest first.</SheetDescription>
        </SheetHeader>

        <div className="mt-2 min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <p className="px-1 py-8 text-center text-sm text-muted-foreground">{error}</p>
          ) : viewers.length === 0 ? (
            <p className="px-1 py-8 text-center text-sm text-muted-foreground">
              No views recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {viewers.map((viewer) => (
                <li key={viewer.id}>
                  <Link
                    to={`/u/${viewer.username}`}
                    onClick={() => onOpenChange(false)}
                    className="flex min-h-12 items-center gap-3 py-2 transition-colors hover:bg-muted"
                  >
                    <UserAvatar src={viewer.avatar_url} name={viewer.username} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="truncate text-sm font-semibold text-foreground">
                          @{viewer.username}
                        </span>
                        <VerifiedBadge verified={viewer.is_verified} size={13} />
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {timeAgo(viewer.viewed_at)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {hasMore && !loading && !error ? (
            <Button
              variant="ghost"
              className="mt-2 w-full"
              disabled={loadingMore}
              onClick={() => void load(viewers.length)}
            >
              {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Load more viewers'}
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
