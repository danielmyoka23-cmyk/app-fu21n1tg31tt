import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileQuestion, Loader2, MessageCircle, Send, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { PostCard } from '@/components/feed/PostCard';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock, SkeletonCard } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { useAuth } from '@/contexts/AuthContext';
import useGoBack from '@/hooks/use-go-back';
import { addComment, deleteComment, fetchComments, fetchPost } from '@/services/api';
import type { Comment, Post } from '@/types/types';
import { timeAgo } from '@/lib/format';
import { toast } from 'sonner';

export default function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const goBack = useGoBack();
  const { profile } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [busy, setBusy] = useState(false);

  const loadPost = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const row = await fetchPost(postId, profile?.id ?? null);
      setPost(row);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load this post');
      setPost(null);
    } finally {
      setLoading(false);
    }
  }, [postId, profile?.id]);

  const loadComments = useCallback(async () => {
    if (!postId) return;
    setCommentsLoading(true);
    try {
      setComments(await fetchComments(postId));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load comments');
    } finally {
      setCommentsLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const totalComments = comments.reduce((sum, item) => sum + 1 + (item.replies?.length ?? 0), 0);

  const handleSubmit = async () => {
    if (!profile || !post || !text.trim()) return;
    setBusy(true);
    try {
      await addComment({
        postId: post.id,
        authorId: profile.id,
        content: text.trim(),
        parentId: replyTo?.id ?? null,
      });
      setText('');
      setReplyTo(null);
      await loadComments();
      setPost((prev) => (prev ? { ...prev, comment_count: prev.comment_count + 1 } : prev));
      toast.success(replyTo ? 'Reply posted' : 'Comment posted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not post your comment');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteComment(commentId);
      await loadComments();
      setPost((prev) => (prev ? { ...prev, comment_count: Math.max(0, prev.comment_count - 1) } : prev));
      toast.success('Comment removed');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove the comment');
    }
  };

  const renderComment = (comment: Comment, isReply = false) => (
    <div key={comment.id} className={isReply ? 'ml-9 mt-3' : 'mt-4 first:mt-0'}>
      <div className="flex items-start gap-2.5">
        <Link to={comment.author_id === profile?.id ? '/profile' : `/u/${comment.author?.username}`}>
          <UserAvatar
            src={comment.author?.avatar_url}
            name={comment.author?.username}
            size={isReply ? 28 : 34}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-xs font-semibold text-foreground">@{comment.author?.username}</span>
            <VerifiedBadge verified={comment.author?.is_verified} size={13} />
            <span className="text-[11px] text-muted-foreground">· {timeAgo(comment.created_at)}</span>
          </div>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-foreground text-pretty">
            {comment.content}
          </p>
          <div className="mt-1 flex items-center gap-3">
            {!isReply ? (
              <button
                type="button"
                className="text-[11px] font-medium text-muted-foreground hover:text-primary"
                onClick={() => setReplyTo(comment)}
              >
                Reply
              </button>
            ) : null}
            {comment.author_id === profile?.id ? (
              <button
                type="button"
                className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-destructive"
                onClick={() => handleDelete(comment.id)}
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            ) : null}
          </div>
        </div>
      </div>
      {comment.replies?.map((reply) => renderComment(reply, true))}
    </div>
  );

  return (
    <AppShell>
      <div className="sticky top-[calc(3.5rem_+_env(safe-area-inset-top))] z-20 border-b border-border bg-background/95 backdrop-blur md:top-0">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-2 px-4 py-2.5">
          <Button variant="ghost" size="icon" onClick={goBack} aria-label="Go back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-foreground">Post</h1>
            <p className="ed-meta">Campus conversation</p>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        {loading ? (
          <SkeletonCard />
        ) : !post || post.is_removed ? (
          <EmptyState
            icon={FileQuestion}
            title="Post unavailable or removed"
            description="This post may have been deleted by its author or removed by the MY CHUO team."
            action={
              <Button asChild>
                <Link to="/">Back to the feed</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            <PostCard
              post={post}
              onChanged={(next) => {
                if (next.is_removed) setPost(null);
                else setPost(next);
              }}
            />

            <section className="ed-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                <MessageCircle className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Comments</h2>
                <span className="ml-auto text-xs text-muted-foreground">{totalComments}</span>
              </div>

              <div className="px-4 py-4">
                {commentsLoading ? (
                  <LoadingBlock label="Loading comments" className="py-8" />
                ) : comments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No comments yet. Start the conversation.
                  </p>
                ) : (
                  comments.map((comment) => renderComment(comment))
                )}
              </div>

              <div className="border-t border-border p-3">
                {replyTo ? (
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
                    <span className="truncate">Replying to @{replyTo.author?.username}</span>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      className="shrink-0 font-medium text-primary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : null}
                <div className="flex items-end gap-2">
                  <Textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder={replyTo ? `Reply to @${replyTo.author?.username}` : 'Add a comment'}
                    rows={1}
                    maxLength={1000}
                    className="min-h-10 flex-1 resize-none"
                  />
                  <Button
                    size="icon"
                    onClick={handleSubmit}
                    disabled={busy || !text.trim()}
                    aria-label="Send comment"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
