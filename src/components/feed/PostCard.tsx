import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Download,
  Eye,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Share2,
  Trash2,
  Flag,
  Loader2,
  Maximize2,
  UserRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { compactNumber, timeAgo } from '@/lib/format';
import type { Post } from '@/types/types';
import { useAuth } from '@/contexts/AuthContext';
import { deletePost, recordVideoView, registerShare, toggleLike, toggleSave, updatePost } from '@/services/api';
import { usePostInteraction, writePostInteraction } from '@/lib/postInteractions';
import { playLikeSound, useDoubleTapLike } from '@/lib/useDoubleTapLike';
import { PostCaption } from '@/components/feed/PostCaption';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { ReportDialog } from '@/components/common/ReportDialog';
import { MusicPlayer } from '@/components/feed/MusicPlayer';
import { ImageLightbox, type LightboxImage } from '@/components/feed/ImageLightbox';
import { VideoPlayer } from '@/components/feed/VideoPlayer';
import { VideoViewersSheet } from '@/components/feed/VideoViewersSheet';
import { ShareDialog } from '@/components/feed/ShareDialog';
import { VideoThumb } from '@/components/feed/VideoThumb';
import { FullscreenMediaViewer } from '@/components/feed/FullscreenMediaViewer';
import { downloadMedia, mediaFileName } from '@/lib/download';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

export function PostCard({
  post,
  onChanged,
  onOpenComments,
  compact = false,
  viewerPosts,
}: {
  post: Post;
  onChanged?: (next: Post) => void;
  onOpenComments?: (post: Post) => void;
  compact?: boolean;
  viewerPosts?: Post[];
}) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { liked, saved, likeCount } = usePostInteraction(post);
  const [busyLike, setBusyLike] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editText, setEditText] = useState(post.content);
  const [saving, setSaving] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewCount, setViewCount] = useState(post.view_count ?? 0);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloaded, setDownloaded] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const tapTimer = useRef<number | null>(null);

  // A single tap keeps the existing post viewer; a second tap inside 250ms opens
  // the zoomable image viewer instead. The timer is what separates the two, and
  // it never touches the like action.
  const handleImageTap = () => {
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = null;
      setLightboxOpen(true);
      return;
    }
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = null;
      setViewerOpen(true);
    }, 250);
  };

  const isOwn = post.is_mine ?? profile?.id === post.author_id;
  const lightboxImages: LightboxImage[] = post.media_url
    ? [
        {
          url: post.media_url,
          alt: post.is_anonymous
            ? 'Image posted anonymously'
            : `Post by ${post.author?.username ?? 'a student'}`,
        },
      ]
    : [];
  const canSeeViewers = isOwn || profile?.role === 'owner';

  const handleLike = async () => {
    if (!profile || busyLike) return;
    setBusyLike(true);
    const nextLiked = !liked;
    const nextCount = Math.max(0, likeCount + (nextLiked ? 1 : -1));
    writePostInteraction(post.id, { liked: nextLiked, likeCount: nextCount });
    try {
      await toggleLike(post.id, profile.id, liked);
      if (nextLiked) playLikeSound();
      onChanged?.({ ...post, liked: nextLiked, like_count: nextCount });
    } catch (error) {
      writePostInteraction(post.id, { liked, likeCount });
      toast.error(error instanceof Error ? error.message : 'Could not update like');
    } finally {
      setBusyLike(false);
    }
  };

  const handleDoubleTapLike = () => {
    if (liked || busyLike) return;
    void handleLike();
  };

  const { bursts, onPointerUp } = useDoubleTapLike({ liked, onLike: handleDoubleTapLike });

  const handleSave = async () => {
    if (!profile) return;
    const nextSaved = !saved;
    writePostInteraction(post.id, { saved: nextSaved });
    try {
      await toggleSave(post.id, profile.id, saved);
      toast.success(nextSaved ? 'Saved to your collection' : 'Removed from saved');
      onChanged?.({ ...post, saved: nextSaved });
    } catch (error) {
      writePostInteraction(post.id, { saved });
      toast.error(error instanceof Error ? error.message : 'Could not update saved posts');
    }
  };

  const handleShare = () => {
    setShareOpen(true);
  };

  const handleDownload = async () => {
    if (!post.media_url || downloading) return;
    setDownloading(true);
    setDownloadProgress(0);
    try {
      const fallback = `mychuo-${post.id}.${post.media_type === 'video' ? 'mp4' : 'jpg'}`;
      const name = mediaFileName(post.media_url, fallback);
      await downloadMedia(post.media_url, name, setDownloadProgress);
      setDownloaded(true);
      toast.success('Saved to your device');
      window.setTimeout(() => setDownloaded(false), 2500);
    } catch {
      toast.error('Download failed. Check your connection and try again.');
    } finally {
      setDownloading(false);
      setDownloadProgress(0);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deletePost(post.id);
      toast.success('Post deleted');
      setDeleteOpen(false);
      onChanged?.({ ...post, is_removed: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the post');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!editText.trim()) {
      toast.error('Post text cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await updatePost(post.id, { content: editText.trim() });
      toast.success('Post updated');
      setEditOpen(false);
      onChanged?.({ ...post, content: editText.trim() });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the post');
    } finally {
      setSaving(false);
    }
  };

  if (post.is_removed) return null;

  return (
    <article className="ed-card overflow-hidden">
      <div className="flex items-start gap-3 px-4 pt-3">
        {post.is_anonymous ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <UserRound className="h-5 w-5" />
          </span>
        ) : (
          <Link to={isOwn ? '/profile' : `/u/${post.author?.username}`} className="shrink-0">
            <UserAvatar src={post.author?.avatar_url} name={post.author?.username} size={40} />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {post.is_anonymous ? (
              <span className="truncate text-sm font-semibold text-foreground">
                Anonymous Student
              </span>
            ) : (
              <Link
                to={isOwn ? '/profile' : `/u/${post.author?.username}`}
                className="truncate text-sm font-semibold text-foreground hover:underline"
              >
                @{post.author?.username ?? 'unknown'}
              </Link>
            )}
            {post.is_anonymous ? null : (
              <VerifiedBadge verified={post.author?.is_verified} size={15} />
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {post.is_anonymous ? 'Identity hidden' : (post.author?.college?.name ?? 'MY CHUO')} ·{' '}
            {timeAgo(post.created_at)}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Post options" className="shrink-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {isOwn ? (
              <>
                <DropdownMenuItem onClick={() => setEditOpen(true)}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit post
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete post
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            ) : null}
            <DropdownMenuItem onClick={() => setReportOpen(true)}>
              <Flag className="mr-2 h-4 w-4" /> Report post
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate(`/post/${post.id}`)}>
              <MessageCircle className="mr-2 h-4 w-4" /> View post
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {post.content ? <PostCaption text={post.content} /> : null}

      {post.media_url && post.media_type === 'image' ? (
        <div className="relative bg-muted">
          <button
            type="button"
            onClick={handleImageTap}
            className="block w-full"
            aria-label="Open image full screen"
          >
            <img decoding="async"
              src={post.media_url}
              alt={post.content ? `Post by ${post.author?.username}` : 'Post image'}
              loading="lazy"
              className="block max-h-[70dvh] w-full bg-muted object-contain"
            />
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2 border border-white/50 text-white hover:bg-white/15"
            onClick={() => setViewerOpen(true)}
            aria-label="Open image full screen"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      ) : null}

      {post.media_url && post.media_type === 'video' ? (
        <div className="relative" onPointerUp={onPointerUp}>
          {bursts.map((burst) => (
            <Heart
              key={burst.id}
              aria-hidden
              className="like-heart-pop like-heart-blue pointer-events-none absolute z-10 h-20 w-20"
              style={{ left: burst.x, top: burst.y }}
            />
          ))}
          <VideoPlayer
            src={post.media_url}
            poster={post.thumbnail_url}
            groupId={`post:${post.id}`}
            onView={() => {
              void recordVideoView(post.id).catch(() => undefined);
            }}
          />
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2 border border-white/50 text-white hover:bg-white/15"
            onClick={() => setViewerOpen(true)}
            aria-label="Open video full screen"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      ) : null}

      {post.music ? (
        <div className="mt-1.5 px-3">
          <MusicPlayer
            track={post.music}
            start={post.music_start_seconds ?? 0}
            duration={post.music_duration_seconds ?? 15}
            volume={post.music_volume ?? 1}
            groupId={`post:${post.id}`}
          />
        </div>
      ) : null}

      <div className="flex items-center gap-0.5 px-1.5 py-1 [&>button]:h-9 [&>button]:min-w-9">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLike}
          disabled={busyLike}
          className={cn('gap-1.5 px-2', liked && 'text-primary')}
          aria-label={liked ? 'Unlike post' : 'Like post'}
        >
          <Heart className={cn('h-5 w-5 transition-transform', liked && 'fill-current scale-110')} />
          <span className="text-xs font-medium">{compactNumber(likeCount)}</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2"
          onClick={() => (onOpenComments ? onOpenComments(post) : navigate(`/post/${post.id}`))}
          aria-label="View comments"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="text-xs font-medium">{compactNumber(post.comment_count)}</span>
        </Button>
        <Button variant="ghost" size="sm" className="gap-1.5 px-2" onClick={handleShare} aria-label="Share post">
          <Share2 className="h-5 w-5" />
          <span className="text-xs font-medium">{compactNumber(post.share_count)}</span>
        </Button>
        {post.media_type === 'video' ? (
          canSeeViewers ? (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 px-2"
              onClick={() => setViewersOpen(true)}
              aria-label="View video viewers"
            >
              <Eye className="h-5 w-5" />
              <span className="text-xs font-medium">{compactNumber(viewCount)}</span>
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2 text-muted-foreground">
              <Eye className="h-5 w-5" />
              <span className="text-xs font-medium">{compactNumber(viewCount)}</span>
            </span>
          )
        ) : null}
        <div className="flex-1" />
        {post.media_url ? (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 px-2"
            onClick={() => void handleDownload()}
            disabled={downloading}
            aria-label="Download media"
          >
            {downloading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : downloaded ? (
              <Check className="h-5 w-5 text-primary" />
            ) : (
              <Download className="h-5 w-5" />
            )}
            {downloading ? (
              <span className="text-xs font-medium">{downloadProgress}%</span>
            ) : null}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSave}
          className={cn('px-2', saved && 'text-primary')}
          aria-label={saved ? 'Remove from saved' : 'Save post'}
        >
          <Bookmark className={cn('h-5 w-5', saved && 'fill-current')} />
        </Button>
      </div>

      {!compact && post.comment_count > 0 ? (
        <button
          type="button"
          onClick={() => (onOpenComments ? onOpenComments(post) : navigate(`/post/${post.id}`))}
          className="w-full border-t border-border px-4 py-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          View all {post.comment_count} comments
        </button>
      ) : null}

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

      {post.media_type === 'video' ? (
        <VideoViewersSheet
          postId={post.id}
          total={viewCount}
          open={viewersOpen}
          onOpenChange={setViewersOpen}
        />
      ) : null}

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        targetType="post"
        targetId={post.id}
        targetLabel={`Post by @${post.author?.username ?? 'unknown'}`}
      />

      {post.media_url ? (
        <FullscreenMediaViewer
          posts={viewerPosts && viewerPosts.length > 0 ? viewerPosts : [post]}
          startIndex={Math.max(
            0,
            (viewerPosts && viewerPosts.length > 0 ? viewerPosts : [post]).findIndex(
              (item) => item.id === post.id,
            ),
          )}
          open={viewerOpen}
          onOpenChange={setViewerOpen}
          onOpenComments={(next) => {
            setViewerOpen(false);
            onOpenComments?.(next);
          }}
        />
      ) : null}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit post</DialogTitle>
          </DialogHeader>
          <Textarea value={editText} onChange={(event) => setEditText(event.target.value)} rows={5} />
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the post, its likes and comments from MY CHUO. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete post'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ImageLightbox
        images={lightboxImages}
        startIndex={0}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
      />
    </article>
  );
}

export function PostGridCard({ post }: { post: Post }) {
  return (
    <Link
      to={`/post/${post.id}`}
      className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
    >
      {post.media_url && post.media_type === 'image' ? (
        <img decoding="async"
          src={post.media_url}
          alt={post.content || 'Post'}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : post.media_url && post.media_type === 'video' ? (
        <VideoThumb
          src={post.media_url}
          thumbnailUrl={post.thumbnail_url}
          thumbnailVersion={post.thumbnail_version}
          postId={post.id}
          ownerId={post.author_id}
          alt={post.content || 'Video post'}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-secondary p-3">
          <p className="line-clamp-6 text-center text-xs font-medium text-secondary-foreground">
            {post.content || 'Text post'}
          </p>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
        <span className="flex items-center gap-1">
          <Heart className="h-3 w-3" /> {compactNumber(post.like_count)}
        </span>
        <span className="flex items-center gap-1">
          <MessageCircle className="h-3 w-3" /> {compactNumber(post.comment_count)}
        </span>
      </div>
    </Link>
  );
}

export function SendIcon() {
  return <Send className="h-4 w-4" />;
}
