import { useCallback, useEffect, useState } from 'react';
import { Eye, Lock, MessageSquare, MessagesSquare, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSectionCard, AdminShell, AdminStatCard } from '@/components/layout/AdminShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  adminFetchConversationMessages,
  adminFetchConversations,
  adminLog,
  adminMessagingStats,
} from '@/services/api';
import type { Conversation, Message } from '@/types/types';
import { compactNumber, dateTime, timeAgo } from '@/lib/format';

interface MessagingStats {
  conversations: number;
  messages: number;
  activeToday: number;
  avgPerConversation: number;
}

export default function MessagingPage() {
  const [stats, setStats] = useState<MessagingStats | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<Conversation | null>(null);
  const [reason, setReason] = useState('');
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextStats, rows] = await Promise.all([adminMessagingStats(), adminFetchConversations()]);
      setStats(nextStats);
      setConversations(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load messaging data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeReview = () => {
    setReviewTarget(null);
    setReason('');
    setMessages(null);
    setMessagesLoading(false);
  };

  const handleReveal = async () => {
    if (!reviewTarget) return;
    if (reason.trim().length < 10) {
      toast.error('Describe the safety reason in at least 10 characters');
      return;
    }
    setMessagesLoading(true);
    try {
      const rows = await adminFetchConversationMessages(reviewTarget.id);
      setMessages(rows.slice(-20));
      await adminLog(
        'conversation_reviewed',
        'conversation',
        reviewTarget.id,
        `Reviewed conversation for safety reason: ${reason.trim()}`,
      );
      toast.success('Conversation revealed and review logged');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load conversation');
    } finally {
      setMessagesLoading(false);
    }
  };

  return (
    <AdminShell
      title="Messaging oversight"
      description="Platform messaging volume and safety reviews"
      action={
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'mr-1.5 h-4 w-4 animate-spin' : 'mr-1.5 h-4 w-4'} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <AdminStatCard
            label="Conversations"
            value={compactNumber(stats?.conversations)}
            icon={MessagesSquare}
            tone="primary"
          />
          <AdminStatCard label="Messages" value={compactNumber(stats?.messages)} icon={MessageSquare} />
          <AdminStatCard label="Messages today" value={compactNumber(stats?.activeToday)} icon={Users} />
          <AdminStatCard
            label="Avg per conversation"
            value={stats ? stats.avgPerConversation : '—'}
            icon={MessageSquare}
            hint="Messages per thread"
          />
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary p-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">Private by default</p>
            <p className="text-xs text-foreground text-pretty">
              Student conversations are private. They are only reviewed when investigating a valid safety report, and
              every review is recorded in the activity log with the reason you provide.
            </p>
          </div>
        </div>

        <AdminSectionCard
          title="Recent conversations"
          description={`${conversations.length} most recently active threads`}
          className="min-w-0"
        >
          {loading ? (
            <LoadingBlock label="Loading conversations" />
          ) : conversations.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="No conversations yet"
              description="Direct messages between students will appear here once they start chatting."
            />
          ) : (
            <div className="w-full max-w-full overflow-x-auto bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Participants
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Started
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Last activity
                    </th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {conversations.map((conversation) => (
                    <tr key={conversation.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-2">
                          <UserAvatar src={conversation.partner?.avatar_url} name={conversation.partner?.username} size={28} />
                          <span className="text-foreground">
                            @{conversation.last_message ?? 'unknown'}
                            <span className="mx-1 text-muted-foreground">and</span>
                            @{conversation.partner?.username ?? 'unknown'}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {dateTime(conversation.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {timeAgo(conversation.last_message_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setReviewTarget(conversation);
                            setReason('');
                            setMessages(null);
                          }}
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>
      </div>

      <Dialog open={reviewTarget !== null} onOpenChange={(open) => { if (!open) closeReview(); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review conversation</DialogTitle>
            <DialogDescription>
              Messages stay hidden until you record a valid safety reason. The review is logged permanently.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-lg bg-muted p-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-xs text-muted-foreground text-pretty">
                Only review conversations linked to a report of harassment, fraud, impersonation or another serious
                safety concern.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="review-reason">Safety reason</Label>
              <Textarea
                id="review-reason"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="e.g. Report #1234 alleges harassment in this thread"
                disabled={messages !== null}
              />
              <p className="text-xs text-muted-foreground">{reason.trim().length}/10 characters minimum</p>
            </div>

            {messagesLoading ? (
              <LoadingBlock label="Loading messages" />
            ) : messages ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">Last {messages.length} messages</p>
                <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-border p-2.5">
                  {messages.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">This conversation has no messages.</p>
                  ) : (
                    messages.map((message) => (
                      <div key={message.id} className="rounded-lg bg-muted p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11px] font-medium text-foreground">
                            {message.sender_id.slice(0, 8)}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {dateTime(message.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-foreground text-pretty">{message.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeReview}>
              Close
            </Button>
            {messages === null ? (
              <Button onClick={() => void handleReveal()} disabled={messagesLoading || reason.trim().length < 10}>
                <Eye className="mr-1.5 h-4 w-4" />
                Reveal messages
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
