import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { useAuth } from '@/contexts/AuthContext';
import { addComment, deleteComment, fetchComments } from '@/services/api';
import type { Comment, Post } from '@/types/types';
import { timeAgo } from '@/lib/format';
import { toast } from 'sonner';

export function CommentsSheet({
  post,
  open,
  onOpenChange,
  onCountChange,
}: {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCountChange?: (count: number) => void;
}) {
  const { profile } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!post) return;
    setLoading(true);
    try {
      const rows = await fetchComments(post.id);
      setComments(rows);
      onCountChange?.(rows.reduce((sum, c) => sum + 1 + (c.replies?.length ?? 0), 0));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load comments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && post) {
      setText('');
      setReplyTo(null);
      load();
    }
  }, [open, post?.id]);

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
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not post your comment');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteComment(commentId);
      await load();
      toast.success('Comment removed');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove the comment');
    }
  };

  const renderComment = (comment: Comment, isReply = false) => (
    <div key={comment.id} className={isReply ? 'ml-10 mt-3' : 'mt-4'}>
      <div className="flex items-start gap-2.5">
        <Link to={comment.author_id === profile?.id ? '/profile' : `/u/${comment.author?.username}`}>
          <UserAvatar src={comment.author?.avatar_url} name={comment.author?.username} size={isReply ? 28 : 34} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="flex h-[85dvh] flex-col rounded-t-2xl p-0">
        <SheetHeader className="border-b border-border px-4 py-3">
          <SheetTitle className="text-left text-base">Comments</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : comments.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No comments yet. Start the conversation.
            </p>
          ) : (
            comments.map((comment) => renderComment(comment))
          )}
        </div>
        <div className="border-t border-border p-3">
          {replyTo ? (
            <div className="mb-2 flex items-center justify-between rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
              <span className="truncate">Replying to @{replyTo.author?.username}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="font-medium text-primary">
                Cancel
              </button>
            </div>
          ) : null}
          <div className="flex items-end gap-2">
            <Textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Add a comment"
              rows={1}
              className="min-h-10 flex-1 resize-none"
            />
            <Button size="icon" onClick={handleSubmit} disabled={busy || !text.trim()} aria-label="Send comment">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
