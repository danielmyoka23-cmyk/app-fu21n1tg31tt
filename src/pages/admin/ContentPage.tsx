import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Heart,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import {
  adminFetchComments,
  adminFetchPosts,
  adminFetchStories,
  adminLog,
  adminRemoveComment,
  adminRemovePost,
  adminRemoveStory,
  adminRestorePost,
} from '@/services/api';
import type { Comment, MediaKind, Post, Story } from '@/types/types';
import { dateTime, timeAgo } from '@/lib/format';

const PAGE_SIZE = 10;

const MEDIA_LABEL: Record<MediaKind, string> = {
  image: 'Image',
  video: 'Video',
  text: 'Text',
};

function MediaThumb({ url, type, size = 40 }: { url: string | null; type: MediaKind; size?: number }) {
  if (url && type === 'image') {
    return (
      <img decoding="async"
        src={url}
        alt="Post media"
        loading="lazy"
        className="shrink-0 rounded-md border border-border object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground"
      style={{ width: size, height: size }}
    >
      {type === 'video' ? <Video className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
    </span>
  );
}

function hoursRemaining(expiresAt: string) {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 3_600_000));
}

export default function ContentPage() {
  const [tab, setTab] = useState('posts');

  const [posts, setPosts] = useState<Post[]>([]);
  const [postTotal, setPostTotal] = useState(0);
  const [postPage, setPostPage] = useState(1);
  const [postSearchInput, setPostSearchInput] = useState('');
  const [postSearch, setPostSearch] = useState('');
  const [mediaType, setMediaType] = useState<'all' | MediaKind>('all');
  const [postsLoading, setPostsLoading] = useState(true);

  const [stories, setStories] = useState<Story[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(true);

  const [comments, setComments] = useState<Comment[]>([]);
  const [commentSearchInput, setCommentSearchInput] = useState('');
  const [commentSearch, setCommentSearch] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(true);

  const [busy, setBusy] = useState(false);
  const [removePost, setRemovePost] = useState<Post | null>(null);
  const [removeReason, setRemoveReason] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<{ type: 'story' | 'comment'; id: string; label: string } | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPostSearch(postSearchInput.trim());
      setPostPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [postSearchInput]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCommentSearch(commentSearchInput.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [commentSearchInput]);

  const loadPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const result = await adminFetchPosts({
        search: postSearch || undefined,
        mediaType,
        page: postPage,
        pageSize: PAGE_SIZE,
      });
      setPosts(result.items);
      setPostTotal(result.total);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load posts');
    } finally {
      setPostsLoading(false);
    }
  }, [postSearch, mediaType, postPage]);

  const loadStories = useCallback(async () => {
    setStoriesLoading(true);
    try {
      const rows = await adminFetchStories();
      setStories(rows.filter((story) => !story.is_removed));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load stories');
    } finally {
      setStoriesLoading(false);
    }
  }, []);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    try {
      const rows = await adminFetchComments(commentSearch || undefined);
      setComments(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load comments');
    } finally {
      setCommentsLoading(false);
    }
  }, [commentSearch]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const postTotalPages = Math.max(1, Math.ceil(postTotal / PAGE_SIZE));

  const handleRemovePost = async () => {
    if (!removePost) return;
    if (removeReason.trim().length < 5) {
      toast.error('Give a reason of at least 5 characters');
      return;
    }
    setBusy(true);
    try {
      await adminRemovePost(removePost.id, removeReason.trim());
      await adminLog('post_removed', 'post', removePost.id, `Removed post: ${removeReason.trim()}`);
      toast.success('Post removed from the feed');
      setRemovePost(null);
      setRemoveReason('');
      await loadPosts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove post');
    } finally {
      setBusy(false);
    }
  };

  const handleRestorePost = async (post: Post) => {
    setBusy(true);
    try {
      await adminRestorePost(post.id);
      await adminLog('post_restored', 'post', post.id, 'Restored a previously removed post');
      toast.success('Post restored');
      await loadPosts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not restore post');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      if (confirmTarget.type === 'story') {
        await adminRemoveStory(confirmTarget.id);
        await adminLog('story_removed', 'story', confirmTarget.id, `Removed story by ${confirmTarget.label}`);
        toast.success('Story removed');
        await loadStories();
      } else {
        await adminRemoveComment(confirmTarget.id);
        await adminLog('comment_removed', 'comment', confirmTarget.id, `Removed comment by ${confirmTarget.label}`);
        toast.success('Comment removed');
        await loadComments();
      }
      setConfirmTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove content');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Content moderation"
      description="Review posts, stories and comments across MY CHUO"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void loadPosts();
            void loadStories();
            void loadComments();
          }}
        >
          <RefreshCw className="mr-1.5 h-4 w-4" />
          Refresh
        </Button>
      }
    >
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="w-full justify-start overflow-x-auto md:w-auto">
          <TabsTrigger value="posts" className="gap-1.5">
            <Layers className="h-4 w-4" />
            Posts
          </TabsTrigger>
          <TabsTrigger value="stories" className="gap-1.5">
            <ImageIcon className="h-4 w-4" />
            Stories
          </TabsTrigger>
          <TabsTrigger value="comments" className="gap-1.5">
            <MessageSquare className="h-4 w-4" />
            Comments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="mt-0">
          <AdminSectionCard
            title="Posts"
            description={`${postTotal} posts · page ${postPage} of ${postTotalPages}`}
            className="min-w-0"
          >
            <div className="grid gap-3 border-b border-border p-4 md:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={postSearchInput}
                  onChange={(event) => setPostSearchInput(event.target.value)}
                  placeholder="Search post captions"
                  className="pl-9"
                  aria-label="Search posts"
                />
              </div>
              <Select
                value={mediaType}
                onValueChange={(value) => {
                  setMediaType(value as 'all' | MediaKind);
                  setPostPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by media type">
                  <SelectValue placeholder="All media types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All media types</SelectItem>
                  <SelectItem value="image">Images</SelectItem>
                  <SelectItem value="video">Videos</SelectItem>
                  <SelectItem value="text">Text only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {postsLoading ? (
              <LoadingBlock label="Loading posts" />
            ) : posts.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No posts found"
                description="No posts match the current search and media filter."
              />
            ) : (
              <>
                <div className="w-full max-w-full overflow-x-auto bg-card">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left">
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Media
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Author
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Caption
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Type
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Engagement
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Created
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Status
                        </th>
                        <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {posts.map((post) => (
                        <tr key={post.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                          <td className="whitespace-nowrap px-4 py-3">
                            <MediaThumb url={post.media_url} type={post.media_type} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="flex items-center gap-2">
                              <UserAvatar src={post.author?.avatar_url} name={post.author?.username} size={28} />
                              <span className="text-sm text-foreground">@{post.author?.username ?? 'unknown'}</span>
                            </div>
                          </td>
                          <td className="max-w-[220px] whitespace-nowrap px-4 py-3">
                            <span className="block truncate text-muted-foreground">
                              {post.content?.trim() ? post.content : 'No caption'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant="secondary">{MEDIA_LABEL[post.media_type]}</Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3.5 w-3.5" />
                              {post.like_count}
                            </span>
                            <span className="ml-3 inline-flex items-center gap-1">
                              <MessageSquare className="h-3.5 w-3.5" />
                              {post.comment_count}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{dateTime(post.created_at)}</td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {post.is_removed ? (
                              <Badge className="border-transparent bg-destructive/10 text-destructive">Removed</Badge>
                            ) : (
                              <Badge className="border-transparent bg-secondary text-primary">Visible</Badge>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            {post.is_removed ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void handleRestorePost(post)}
                                disabled={busy}
                              >
                                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setRemovePost(post);
                                  setRemoveReason('');
                                }}
                              >
                                <Trash2 className="mr-1 h-3.5 w-3.5 text-destructive" />
                                Remove
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Page {postPage} of {postTotalPages} · {postTotal} total
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPostPage((prev) => Math.max(1, prev - 1))}
                      disabled={postPage <= 1 || postsLoading}
                    >
                      <ChevronLeft className="mr-1 h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPostPage((prev) => Math.min(postTotalPages, prev + 1))}
                      disabled={postPage >= postTotalPages || postsLoading}
                    >
                      Next
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </AdminSectionCard>
        </TabsContent>

        <TabsContent value="stories" className="mt-0">
          <AdminSectionCard
            title="Active stories"
            description={`${stories.length} stories currently visible`}
            className="min-w-0"
          >
            {storiesLoading ? (
              <LoadingBlock label="Loading stories" />
            ) : stories.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title="No active stories"
                description="Stories disappear automatically after 24 hours."
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
                {stories.map((story) => (
                  <div key={story.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
                    <div className="relative aspect-[3/4] w-full bg-muted">
                      {story.media_type === 'image' ? (
                        <img decoding="async"
                          src={story.media_url}
                          alt={story.caption || 'Story media'}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <Video className="h-8 w-8" />
                        </div>
                      )}
                      <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-medium text-foreground">
                        <Clock className="h-3 w-3" />
                        {hoursRemaining(story.expires_at)}h left
                      </span>
                    </div>
                    <div className="space-y-2 p-2.5">
                      <div className="flex items-center gap-1.5">
                        <UserAvatar src={story.author?.avatar_url} name={story.author?.username} size={22} />
                        <span className="truncate text-xs font-medium text-foreground">
                          @{story.author?.username ?? 'unknown'}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground">{timeAgo(story.created_at)}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() =>
                          setConfirmTarget({
                            type: 'story',
                            id: story.id,
                            label: `@${story.author?.username ?? 'unknown'}`,
                          })
                        }
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminSectionCard>
        </TabsContent>

        <TabsContent value="comments" className="mt-0">
          <AdminSectionCard
            title="Comments"
            description={`${comments.length} most recent comments`}
            className="min-w-0"
          >
            <div className="border-b border-border p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={commentSearchInput}
                  onChange={(event) => setCommentSearchInput(event.target.value)}
                  placeholder="Search comment text"
                  className="pl-9"
                  aria-label="Search comments"
                />
              </div>
            </div>
            {commentsLoading ? (
              <LoadingBlock label="Loading comments" />
            ) : comments.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No comments found"
                description="No comments match the current search."
              />
            ) : (
              <ul className="divide-y divide-border">
                {comments.map((comment) => (
                  <li key={comment.id} className="flex items-start gap-3 p-4">
                    <UserAvatar src={comment.author?.avatar_url} name={comment.author?.username} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
                          @{comment.author?.username ?? 'unknown'}
                        </span>
                        <span className="text-xs text-muted-foreground">{dateTime(comment.created_at)}</span>
                        {comment.is_removed ? (
                          <Badge className="border-transparent bg-destructive/10 text-destructive">Removed</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-foreground text-pretty">{comment.content}</p>
                    </div>
                    {comment.is_removed ? null : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setConfirmTarget({
                            type: 'comment',
                            id: comment.id,
                            label: `@${comment.author?.username ?? 'unknown'}`,
                          })
                        }
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5 text-destructive" />
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </AdminSectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={removePost !== null} onOpenChange={(open) => { if (!open) setRemovePost(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove post</DialogTitle>
            <DialogDescription>
              The post by @{removePost?.author?.username ?? 'unknown'} will be hidden from every feed. The author is
              not notified automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="post-remove-reason">Reason</Label>
            <Textarea
              id="post-remove-reason"
              rows={3}
              value={removeReason}
              onChange={(event) => setRemoveReason(event.target.value)}
              placeholder="e.g. Harassment or hate speech"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemovePost(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleRemovePost()} disabled={busy}>
              Remove post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmTarget !== null} onOpenChange={(open) => { if (!open) setConfirmTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove this {confirmTarget?.type === 'story' ? 'story' : 'comment'}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Content by {confirmTarget?.label} will be hidden from the platform immediately. This is recorded in the
              activity log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmRemove();
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
