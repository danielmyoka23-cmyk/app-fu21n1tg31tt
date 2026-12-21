import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, MessageCircle, MoreVertical, PenSquare, Search, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import {
  deleteConversation,
  fetchConversations,
  fetchFollowers,
  fetchFollowing,
  startConversation,
} from '@/services/api';
import type { Conversation, Profile } from '@/types/types';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

function isOnline(partner: Profile | null | undefined): boolean {
  if (!partner?.is_online || !partner.last_active_at) return false;
  return Date.now() - new Date(partner.last_active_at).getTime() < ONLINE_WINDOW_MS;
}

export default function MessagesPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [lastSender, setLastSender] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<Profile[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [term, setTerm] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (forEveryone: boolean) => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteConversation(deleteTarget.id, forEveryone);
      setConversations((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      toast.success(
        forEveryone ? 'Conversation deleted for both of you' : 'Conversation removed from your list',
      );
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete this conversation');
    } finally {
      setDeleting(false);
    }
  };

  const load = useCallback(
    async (silent = false) => {
      if (!profile?.id) return;
      if (!silent) setLoading(true);
      try {
        const rows = await fetchConversations(profile.id);
        setConversations(rows);

        const ids = rows.map((row) => row.id);
        if (ids.length === 0) {
          setLastSender({});
          return;
        }

        const { data } = await supabase
          .from('messages')
          .select('conversation_id, sender_id, created_at')
          .in('conversation_id', ids)
          .order('created_at', { ascending: false })
          .limit(400);

        const map: Record<string, string> = {};
        for (const row of (data ?? []) as { conversation_id: string; sender_id: string }[]) {
          if (!map[row.conversation_id]) map[row.conversation_id] = row.sender_id;
        }
        setLastSender(map);
      } catch {
        if (!silent) toast.error('Could not load your conversations');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [profile?.id],
  );

  useEffect(() => {
    if (!profile?.id) return;
    void load();
  }, [profile?.id, load]);

  /* Live refresh on new messages and conversation updates */
  useEffect(() => {
    if (!profile?.id) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void load(true);
      }, 400);
    };

    const channel = supabase
      .channel(`messages-list-${profile.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, schedule)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'conversations' }, schedule)
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [profile?.id, load]);

  /* Load contacts for the "New message" dialog */
  useEffect(() => {
    if (!open || !profile?.id) return;
    let active = true;
    setAccountsLoading(true);

    Promise.all([fetchFollowing(profile.id), fetchFollowers(profile.id)])
      .then(([following, followers]) => {
        if (!active) return;
        const map = new Map<string, Profile>();
        for (const person of [...following, ...followers]) {
          if (person && person.id !== profile.id) map.set(person.id, person);
        }
        setAccounts(Array.from(map.values()).sort((a, b) => a.username.localeCompare(b.username)));
      })
      .catch(() => {
        if (active) toast.error('Could not load your contacts');
      })
      .finally(() => {
        if (active) setAccountsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, profile?.id]);

  const filteredAccounts = useMemo(() => {
    const clean = term.trim().toLowerCase();
    if (!clean) return accounts;
    return accounts.filter((person) => person.username.toLowerCase().includes(clean));
  }, [accounts, term]);

  const handleStart = async (otherId: string) => {
    if (startingId) return;
    setStartingId(otherId);
    try {
      const conversationId = await startConversation(otherId);
      setOpen(false);
      setTerm('');
      navigate(`/messages/${conversationId}`);
    } catch {
      toast.error('Could not start this conversation');
    } finally {
      setStartingId(null);
    }
  };

  const openDialog = () => {
    setTerm('');
    setOpen(true);
  };

  return (
    <AppShell>
      <PageHeader
        title="Messages"
        subtitle="Private chats with students you follow"
        icon={MessageCircle}
        action={
          <Button size="sm" className="gap-2" onClick={openDialog}>
            <PenSquare className="h-4 w-4" />
            New message
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-2xl">
        {loading ? (
          <LoadingBlock label="Loading conversations" />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title="No conversations yet"
            description="Start a private chat with a student you follow or who follows you."
            action={
              <Button size="sm" className="gap-2" onClick={openDialog}>
                <PenSquare className="h-4 w-4" />
                New message
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {conversations.map((conversation) => {
              const partner = conversation.partner ?? null;
              const online = isOnline(partner);
              const unread = conversation.unread_count ?? 0;
              const preview = conversation.last_message ?? 'No messages yet';
              const mine = lastSender[conversation.id] === user?.id;

              return (
                <li key={conversation.id} className="flex items-center gap-1 pr-2">
                  <Link
                    to={`/messages/${conversation.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar src={partner?.avatar_url} name={partner?.username} size={48} />
                      {online ? (
                        <span
                          aria-label="Online"
                          className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-primary"
                        />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'truncate text-sm',
                            unread > 0
                              ? 'font-bold text-foreground'
                              : 'font-semibold text-foreground',
                          )}
                        >
                          @{partner?.username ?? 'student'}
                        </span>
                        <VerifiedBadge verified={partner?.is_verified} size={14} />
                        <span className="ml-auto shrink-0 whitespace-nowrap text-[11px] text-muted-foreground">
                          {timeAgo(conversation.last_message_at)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p
                          className={cn(
                            'truncate text-xs',
                            unread > 0 ? 'font-medium text-foreground' : 'text-muted-foreground',
                          )}
                        >
                          {mine ? 'You: ' : ''}
                          {preview}
                        </p>
                        {unread > 0 ? (
                          <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Options for chat with ${partner?.username ?? 'student'}`}
                        className="shrink-0 text-muted-foreground"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem
                        className="gap-2 text-destructive focus:text-destructive"
                        onSelect={() => setDeleteTarget(conversation)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete conversation
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80dvh] gap-0 overflow-hidden p-0 md:max-w-md">
          <DialogHeader className="border-b border-border px-4 py-3 text-left">
            <DialogTitle className="text-base">New message</DialogTitle>
            <DialogDescription className="text-xs">
              Pick a student you follow or who follows you.
            </DialogDescription>
          </DialogHeader>

          <div className="border-b border-border px-4 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search by username"
                aria-label="Search accounts by username"
                className="pl-9"
              />
            </div>
          </div>

          <div className="max-h-[52dvh] overflow-y-auto">
            {accountsLoading ? (
              <LoadingBlock label="Loading contacts" />
            ) : filteredAccounts.length === 0 ? (
              <EmptyState
                icon={Users}
                title={accounts.length === 0 ? 'No contacts yet' : 'No matching students'}
                description={
                  accounts.length === 0
                    ? 'Follow students to start a private conversation with them.'
                    : 'Try a different username.'
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {filteredAccounts.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      onClick={() => void handleStart(person.id)}
                      disabled={startingId !== null}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted disabled:opacity-60"
                    >
                      <UserAvatar src={person.avatar_url} name={person.username} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-foreground">
                            @{person.username}
                          </span>
                          <VerifiedBadge verified={person.is_verified} size={14} />
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {person.college?.short_name ?? person.college?.name ?? 'MY CHUO'}
                        </p>
                      </div>
                      {startingId === person.id ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(next) => !next && setDeleteTarget(null)}>
        <DialogContent className="w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this conversation?</DialogTitle>
            <DialogDescription>
              Choose how you want to remove your chat with @
              {deleteTarget?.partner?.username ?? 'this student'}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Button
              variant="outline"
              className="h-auto w-full flex-col items-start gap-0.5 whitespace-normal px-3 py-2.5 text-left"
              disabled={deleting}
              onClick={() => void handleDelete(false)}
            >
              <span className="text-sm font-semibold">Delete for me</span>
              <span className="w-full whitespace-normal break-words text-xs font-normal text-muted-foreground">
                Removes this chat from your list. They keep their copy.
              </span>
            </Button>
            <Button
              variant="outline"
              className="h-auto w-full flex-col items-start gap-0.5 whitespace-normal border-destructive/40 px-3 py-2.5 text-left text-destructive hover:text-destructive"
              disabled={deleting}
              onClick={() => void handleDelete(true)}
            >
              <span className="text-sm font-semibold">Delete for everyone</span>
              <span className="w-full whitespace-normal break-words text-xs font-normal text-muted-foreground">
                Permanently deletes all messages for both of you. This cannot be undone.
              </span>
            </Button>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
