import { useEffect, useMemo, useState } from 'react';
import { Check, Forward, Loader2, Search } from 'lucide-react';
import { toast } from 'sonner';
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
import { UserAvatar } from '@/components/user/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { fetchConversations } from '@/services/api';
import { messagePreviewText } from '@/lib/messagePreview';
import { cn } from '@/lib/utils';
import type { Conversation, Message } from '@/types/types';

interface ForwardMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  messages: Message[];
  currentConversationId: string;
  busy: boolean;
  onConfirm: (conversationIds: string[]) => void;
}

export function ForwardMessageDialog({
  open,
  onOpenChange,
  messages,
  currentConversationId,
  busy,
  onConfirm,
}: ForwardMessageDialogProps) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [term, setTerm] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !user?.id) return;
    let active = true;
    setLoading(true);
    setPicked([]);
    setTerm('');
    fetchConversations(user.id)
      .then((rows) => {
        if (active) setConversations(rows);
      })
      .catch(() => {
        if (active) toast.error('Could not load your contacts');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, user?.id]);

  const targets = useMemo(
    () => conversations.filter((item) => item.id !== currentConversationId),
    [conversations, currentConversationId],
  );

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return targets;
    return targets.filter((item) => (item.partner?.username ?? '').toLowerCase().includes(needle));
  }, [targets, term]);

  const toggle = (id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const preview = messages.slice(0, 2);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-[calc(100%-2rem)] overflow-y-auto md:max-w-md">
        <DialogHeader>
          <DialogTitle>Forward message</DialogTitle>
          <DialogDescription>
            {messages.length === 1
              ? 'Pick one or more contacts to forward this message to.'
              : `Pick one or more contacts to forward these ${messages.length} messages to.`}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border bg-muted/60 p-3">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <Forward className="h-3 w-3" />
            Preview
          </p>
          <div className="space-y-1">
            {preview.map((message) => (
              <p key={message.id} className="line-clamp-2 text-xs text-foreground">
                {messagePreviewText(message)}
              </p>
            ))}
            {messages.length > preview.length ? (
              <p className="text-[11px] text-muted-foreground">
                +{messages.length - preview.length} more
              </p>
            ) : null}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search contacts"
            aria-label="Search contacts"
            className="pl-8"
          />
        </div>

        <div className="max-h-64 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {targets.length === 0
                ? 'You have no other conversations yet. Start a chat first, then forward to it.'
                : 'No contacts match that search.'}
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {filtered.map((item) => {
                const active = picked.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggle(item.id)}
                    className={cn(
                      'flex min-h-12 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors',
                      active ? 'bg-primary/10' : 'hover:bg-muted',
                    )}
                  >
                    <UserAvatar
                      src={item.partner?.avatar_url}
                      name={item.partner?.username}
                      size={34}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      @{item.partner?.username ?? 'student'}
                    </span>
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border',
                      )}
                    >
                      {active ? <Check className="h-3 w-3" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(picked)}
            disabled={busy || picked.length === 0}
            className="gap-1.5"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Forward className="h-4 w-4" />
            )}
            Forward{picked.length > 0 ? ` (${picked.length})` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
