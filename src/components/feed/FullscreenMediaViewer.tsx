import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Eye,
  Heart,
  Maximize2,
  MessageCircle,
  Minimize2,
  Share2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { ShareDialog } from '@/components/feed/ShareDialog';
import { PostCaption } from '@/components/feed/PostCaption';
import { playLikeSound, useDoubleTapLike } from '@/lib/useDoubleTapLike';
import { useAuth } from '@/contexts/AuthContext';
import { claimPlayback, pauseAllMedia, registerMedia, releasePlayback } from '@/lib/audioController';
import { compactNumber, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { recordVideoView, registerShare, toggleLike, toggleSave } from '@/services/api';
import { usePostInteraction, writePostInteraction } from '@/lib/postInteractions';
import type { Post } from '@/types/types';

export function FullscreenMediaViewer({
  posts,
  startIndex,
  open,
  onOpenChange,
  onOpenComments,
}: {
  posts: Post[];
  startIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenComments?: (post: Post) => void;
}) {
  const { profile } = useAuth();
  const [index, setIndex] = useState(startIndex);
  const [fit, setFit] = useState<'cover' | 'contain'>('cover');
  const [shareOpen, setShareOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchStart = useRef<number | null>(null);
  const viewFired = useRef(false);

  const post = posts[index];
  const { liked, likeCount, saved } = usePostInteraction(post);

  useEffect(() => {
    if (!open) return;
    setIndex(Math.min(Math.max(startIndex, 0), Math.max(posts.length - 1, 0)));
    setFit('cover');
  }, [open, startIndex, posts.length]);

  useEffect(() => {
    if (!post) return;
    viewFired.current = false;
  }, [post?.id]);

  useEffect(() => {
    if (!open) {
      pauseAllMedia();
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
      if (event.key === 'ArrowDown') setIndex((prev) => Math.min(prev + 1, posts.length - 1));
      if (event.key === 'ArrowUp') setIndex((prev) => Math.max(prev - 1, 0));
    };
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, posts.length, onOpenChange]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node || !open || !post || post.media_type !== 'video') return;
    const unregister = registerMedia(node, 'feed', `fullscreen:${post.id}`);
    const play = async () => {
      claimPlayback(node, 'feed', `fullscreen:${post.id}`);
      try {
        await node.play();
      } catch {
        /* autoplay blocked — the native controls remain available */
      }
    };
    void play();
    return () => {
      node.pause();
      releasePlayback(node);
      unregister();
    };
  }, [open, post?.id, post?.media_type]);

  const handleLike = useCallback(async () => {
    if (!post || !profile || busy) return;
    setBusy(true);
    const nextLiked = !liked;
    const nextCount = Math.max(0, likeCount + (nextLiked ? 1 : -1));
    writePostInteraction(post.id, { liked: nextLiked, likeCount: nextCount });
    try {
      await toggleLike(post.id, profile.id, liked);
      if (nextLiked) playLikeSound();
    } catch (error) {
      writePostInteraction(post.id, { liked, likeCount });
      toast.error(error instanceof Error ? error.message : 'Could not update like');
    } finally {
      setBusy(false);
    }
  }, [post, profile, busy, liked, likeCount]);

  const handleDoubleTapLike = useCallback(() => {
    if (liked || busy) return;
    void handleLike();
  }, [liked, busy, handleLike]);

  const { bursts, onPointerUp } = useDoubleTapLike({ liked, onLike: handleDoubleTapLike });

  const handleSave = async () => {
    if (!post || !profile) return;
    const nextSaved = !saved;
    writePostInteraction(post.id, { saved: nextSaved });
    try {
      await toggleSave(post.id, profile.id, saved);
      toast.success(nextSaved ? 'Saved to your collection' : 'Removed from saved');
    } catch (error) {
      writePostInteraction(post.id, { saved });
      toast.error(error instanceof Error ? error.message : 'Could not update saved posts');
    }
  };

  const handleView = () => {
    if (!post || viewFired.current) return;
    viewFired.current = true;
    void recordVideoView(post.id).catch(() => undefined);
  };

  if (!open || !post) return null;

  const isOwn = profile?.id === post.author_id;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 pt-[calc(0.75rem_+_env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close full-screen media"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFit((prev) => (prev === 'cover' ? 'contain' : 'cover'))}
            aria-label={fit === 'cover' ? 'Show the full original image' : 'Fill the screen'}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"
          >
            {fit === 'cover' ? (
              <Minimize2 className="h-5 w-5" />
            ) : (
              <Maximize2 className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      <div
        className="relative flex-1 overflow-hidden"
        onPointerUp={onPointerUp}
        onTouchStart={(event) => {
          touchStart.current = event.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (start === null) return;
          const delta = (event.changedTouches[0]?.clientY ?? start) - start;
          if (Math.abs(delta) < 60) return;
          if (delta < 0) setIndex((prev) => Math.min(prev + 1, posts.length - 1));
          else setIndex((prev) => Math.max(prev - 1, 0));
        }}
      >
        {post.media_type === 'video' ? (
          <video
            ref={videoRef}
            key={post.id}
            src={post.media_url ?? undefined}
            poster={post.thumbnail_url ?? undefined}
            controls
            playsInline
            loop
            preload="metadata"
            onPlay={handleView}
            className={cn(
              'h-full w-full',
              fit === 'cover' ? 'object-cover' : 'object-contain',
            )}
          />
        ) : (
          <img decoding="async"
            key={post.id}
            src={post.media_url ?? undefined}
            alt={post.content || 'Post media'}
            className={cn('h-full w-full', fit === 'cover' ? 'object-cover' : 'object-contain')}
          />
        )}

        {bursts.map((burst) => (
          <Heart
            key={burst.id}
            aria-hidden
            className="like-heart-pop like-heart-blue pointer-events-none absolute z-20 h-24 w-24"
            style={{ left: burst.x, top: burst.y }}
          />
        ))}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 z-10 flex items-end gap-3 p-4 pb-[calc(1rem_+_env(safe-area-inset-bottom))]">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <Link
                to={isOwn ? '/profile' : `/u/${post.author?.username}`}
                className="flex min-w-0 items-center gap-2"
              >
                <UserAvatar
                  src={post.author?.avatar_url}
                  name={post.author?.username}
                  size={34}
                />
                <span className="truncate text-sm font-semibold text-white">
                  @{post.author?.username ?? 'student'}
                </span>
                <VerifiedBadge verified={post.author?.is_verified} size={14} />
              </Link>
            </div>
            {post.content ? <PostCaption text={post.content} variant="overlay" /> : null}
            <p className="text-[11px] text-white/60">
              {post.author?.college?.short_name ?? 'MY CHUO'} · {timeAgo(post.created_at)}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleLike}
              disabled={busy}
              aria-label={liked ? 'Unlike post' : 'Like post'}
              className="flex flex-col items-center gap-0.5 text-white"
            >
              <Heart className={cn('h-7 w-7', liked && 'fill-current text-primary')} />
              <span className="text-[11px] font-semibold">{compactNumber(likeCount)}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenComments?.(post)}
              aria-label="View comments"
              className="flex flex-col items-center gap-0.5 text-white"
            >
              <MessageCircle className="h-7 w-7" />
              <span className="text-[11px] font-semibold">
                {compactNumber(post.comment_count)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label="Share post"
              className="flex flex-col items-center gap-0.5 text-white"
            >
              <Share2 className="h-7 w-7" />
              <span className="text-[11px] font-semibold">{compactNumber(post.share_count)}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              aria-label={saved ? 'Remove from saved' : 'Save post'}
              className="flex flex-col items-center gap-0.5 text-white"
            >
              <Bookmark className={cn('h-7 w-7', saved && 'fill-current text-primary')} />
            </button>
            {post.media_type === 'video' ? (
              <span className="flex flex-col items-center gap-0.5 text-white/80">
                <Eye className="h-6 w-6" />
                <span className="text-[11px] font-semibold">
                  {compactNumber(post.view_count ?? 0)}
                </span>
              </span>
            ) : null}
          </div>
        </div>

        {posts.length > 1 ? (
          <div className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2">
            <button
              type="button"
              onClick={() => setIndex((prev) => Math.max(prev - 1, 0))}
              disabled={index === 0}
              aria-label="Previous post"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur disabled:opacity-30"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => Math.min(prev + 1, posts.length - 1))}
              disabled={index === posts.length - 1}
              aria-label="Next post"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur disabled:opacity-30"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        ) : null}
      </div>

      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        postId={post.id}
        title={`Post by @${post.author?.username ?? 'unknown'}`}
        description={post.content}
        mediaUrl={post.media_url}
        mediaType={post.media_type}
        onShared={() => {
          void registerShare(post.id).catch(() => undefined);
        }}
      />
    </div>
  );
}
