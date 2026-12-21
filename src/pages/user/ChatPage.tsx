import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  FileText,
  Forward,
  ImagePlus,
  Loader2,
  MessageCircle,
  Mic,
  MoreVertical,
  Palette,
  Paperclip,
  Reply,
  RotateCcw,
  Send,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
  clearTyping,
  deleteConversation,
  deleteMessages,
  fetchConversation,
  fetchMessages,
  forwardMessages,
  markConversationSeen,
  markChatNotificationsRead,
  sendMessage,
  setTyping,
  uploadChatAttachment,
} from '@/services/api';
import { ChatAttachmentBubble, formatFileSize } from '@/components/chat/ChatAttachmentBubble';
import { VoiceMessageRecorder, type RecordedVoice } from '@/components/chat/VoiceMessageRecorder';
import { MessageActionSheet } from '@/components/chat/MessageActionSheet';
import { DeleteMessageDialog } from '@/components/chat/DeleteMessageDialog';
import { ForwardMessageDialog } from '@/components/chat/ForwardMessageDialog';
import { AttachmentPickerSheet } from '@/components/chat/AttachmentPickerSheet';
import { canCopyMessage } from '@/lib/messagePreview';
import { compressWallpaperImage } from '@/lib/wallpaperImage';
import { formatDuration } from '@/lib/voice';
import type { Conversation, Message, Profile } from '@/types/types';
import { messageTime, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  CHAT_THEMES,
  CHAT_WALLPAPERS,
  DEFAULT_SCRIM,
  customWallpaperStyle,
  getTheme,
  getWallpaper,
  useChatAppearance,
  type ChatThemeId,
  type ChatWallpaperId,
  type CustomWallpaper,
} from '@/lib/chatAppearance';

const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const TYPING_WINDOW_MS = 4000;
const TYPING_THROTTLE_MS = 2000;
const DELETE_FOR_EVERYONE_WINDOW_MS = 60 * 60 * 1000;
const LONG_PRESS_MS = 450;

type PendingUpload = {
  id: string;
  file: File;
  preview: string | null;
  progress: number;
  status: 'uploading' | 'failed';
  replyToId: string | null;
  voiceMs?: number;
};

const EMOJIS = [
  '😀', '😂', '😍', '😊', '😎', '🤔',
  '😅', '😭', '😮', '😴', '👍', '👏',
  '🙌', '🙏', '🔥', '💯', '🎉', '❤️',
  '✨', '📚', '🎓', '☕', '🌍', '👋',
];

export default function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [partnerTypingAt, setPartnerTypingAt] = useState<number | null>(null);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const {
    themeId,
    wallpaperId,
    customWallpaper,
    theme,
    wallpaper,
    save: saveAppearance,
    setCustomWallpaper,
  } = useChatAppearance();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [draftTheme, setDraftTheme] = useState<ChatThemeId>(themeId);
  const [draftWallpaper, setDraftWallpaper] = useState<ChatWallpaperId>(wallpaperId);
  const [draftCustom, setDraftCustom] = useState<CustomWallpaper | null>(customWallpaper);
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [selection, setSelection] = useState<string[]>([]);
  const [actionMessage, setActionMessage] = useState<Message | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<Message[] | null>(null);
  const [forwardTargets, setForwardTargets] = useState<Message[] | null>(null);
  const [messageBusy, setMessageBusy] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastTypingRef = useRef(0);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const wallpaperInput = useRef<HTMLInputElement>(null);
  const pressTimer = useRef<number | null>(null);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  const load = useCallback(async () => {
    if (!conversationId || !user?.id) return;
    setLoading(true);
    setMissing(false);
    try {
      const row = await fetchConversation(conversationId);
      if (!row) {
        setMissing(true);
        return;
      }
      setConversation(row);

      const partnerId = row.user1_id === user.id ? row.user2_id : row.user1_id;
      const { data: partnerRow } = await supabase
        .from('profiles')
        .select('*, college:colleges(name, short_name)')
        .eq('id', partnerId)
        .maybeSingle();
      setPartner((partnerRow as Profile | null) ?? null);

      const rows = await fetchMessages(conversationId, 200);
      setMessages(rows);

      await markConversationSeen(conversationId);

      const { data: typingRow } = await supabase
        .from('typing_indicators')
        .select('user_id, updated_at')
        .eq('conversation_id', conversationId)
        .neq('user_id', user.id)
        .maybeSingle();
      if (typingRow?.updated_at) {
        const age = Date.now() - new Date(typingRow.updated_at).getTime();
        if (age < TYPING_WINDOW_MS) setPartnerTypingAt(Date.now());
      }
    } catch {
      setMissing(true);
      toast.error('Could not load this conversation');
    } finally {
      setLoading(false);
    }
  }, [conversationId, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  /* Realtime: new messages + typing indicators for this conversation */
  useEffect(() => {
    if (!conversationId || !user?.id) return;

    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((item) => item.id === incoming.id)) return prev;
            const optimisticIndex = prev.findIndex(
              (item) =>
                item.id.startsWith('local-') &&
                item.sender_id === incoming.sender_id &&
                item.content === incoming.content,
            );
            if (optimisticIndex >= 0) {
              const next = [...prev];
              next[optimisticIndex] = incoming;
              return next;
            }
            return [...prev, incoming];
          });
          if (incoming.sender_id !== user.id) {
            void markConversationSeen(conversationId);
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as Message;
          setMessages((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'typing_indicators',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = (payload.new ?? payload.old) as { user_id?: string } | null;
          if (!row?.user_id || row.user_id === user.id) return;
          if (payload.eventType === 'DELETE') {
            setPartnerTypingAt(null);
          } else {
            setPartnerTypingAt(Date.now());
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, user?.id]);

  /* Clear message notifications once the conversation is open and seen. */
  useEffect(() => {
    if (!user?.id || !partner?.id) return;
    void markChatNotificationsRead(user.id, partner.id).catch(() => undefined);
  }, [user?.id, partner?.id]);

  /* Expire the partner typing indicator after a few seconds of silence */
  useEffect(() => {
    if (!partnerTypingAt) {
      setPartnerTyping(false);
      return;
    }
    const remaining = TYPING_WINDOW_MS - (Date.now() - partnerTypingAt);
    if (remaining <= 0) {
      setPartnerTyping(false);
      return;
    }
    setPartnerTyping(true);
    const timer = setTimeout(() => setPartnerTyping(false), remaining);
    return () => clearTimeout(timer);
  }, [partnerTypingAt]);

  /* Keep the newest message in view */
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, partnerTyping, loading]);

  const messageMap = useMemo(() => {
    const map = new Map<string, Message>();
    for (const item of messages) map.set(item.id, item);
    return map;
  }, [messages]);

  const lastOwnId = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index].sender_id === user?.id) return messages[index].id;
    }
    return null;
  }, [messages, user?.id]);

  const online = Boolean(
    partner?.is_online &&
      partner.last_active_at &&
      Date.now() - new Date(partner.last_active_at).getTime() < ONLINE_WINDOW_MS,
  );

  const presenceLine = partnerTyping
    ? 'typing…'
    : online
      ? 'Online'
      : partner?.last_active_at
        ? `Last active ${timeAgo(partner.last_active_at)}`
        : 'Offline';

  const senderLabel = (senderId: string) =>
    senderId === user?.id ? 'You' : `@${partner?.username ?? 'student'}`;

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!conversationId || !user?.id) return;
    const now = Date.now();
    if (value.trim() && now - lastTypingRef.current > TYPING_THROTTLE_MS) {
      lastTypingRef.current = now;
      void setTyping(conversationId, user.id);
    }
  };

  const appendEmoji = (emoji: string) => {
    setDraft((prev) => prev + emoji);
    inputRef.current?.focus();
  };

  const startReply = (message: Message) => {
    setReplyTo(message);
    inputRef.current?.focus();
  };

  const scrollToMessage = (id: string) => {
    const node = messageRefs.current.get(id);
    if (!node) {
      toast.error('The original message is no longer in this conversation');
      return;
    }
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(id);
    window.setTimeout(() => setHighlightId((current) => (current === id ? null : current)), 1600);
  };

  const runUpload = useCallback(
    async (
      id: string,
      file: File,
      replyToId: string | null,
      meta?: { durationMs?: number; waveform?: number[] },
    ) => {
      if (!conversationId || !user?.id) return;
      setPending((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: 'uploading', progress: 0 } : item,
        ),
      );
      try {
        const attachment = await uploadChatAttachment(
          conversationId,
          user.id,
          file,
          (percent) => {
            setPending((prev) =>
              prev.map((item) => (item.id === id ? { ...item, progress: percent } : item)),
            );
          },
          meta,
        );
        await sendMessage(conversationId, user.id, '', replyToId, attachment);
        setPending((prev) => {
          const item = prev.find((entry) => entry.id === id);
          if (item?.preview) URL.revokeObjectURL(item.preview);
          return prev.filter((entry) => entry.id !== id);
        });
      } catch {
        setPending((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: 'failed' } : item)),
        );
        toast.error('Attachment could not be sent');
      }
    },
    [conversationId, user?.id],
  );

  const queueAttachments = (files: File[]) => {
    if (!conversationId || !user?.id || files.length === 0) return;
    const accepted = files.filter((file) => {
      if (file.size > 50 * 1024 * 1024) {
        toast.error(`${file.name} is larger than 50MB`);
        return false;
      }
      return true;
    });
    if (accepted.length === 0) return;

    const replyToId = replyTo?.id ?? null;
    const items: PendingUpload[] = accepted.map((file) => ({
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      preview:
        file.type.startsWith('image/') || file.type.startsWith('video/')
          ? URL.createObjectURL(file)
          : null,
      progress: 0,
      status: 'uploading',
      replyToId,
    }));

    setPending((prev) => [...prev, ...items]);
    setReplyTo(null);
    setAttachOpen(false);
    for (const item of items) void runUpload(item.id, item.file, replyToId);
  };

  const queueVoice = (recorded: RecordedVoice) => {
    if (!conversationId || !user?.id) return;
    const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const replyToId = replyTo?.id ?? null;
    setPending((prev) => [
      ...prev,
      {
        id,
        file: recorded.file,
        preview: null,
        progress: 0,
        status: 'uploading',
        replyToId,
        voiceMs: recorded.durationMs,
      },
    ]);
    setReplyTo(null);
    setRecorderOpen(false);
    void runUpload(id, recorded.file, replyToId, {
      durationMs: recorded.durationMs,
      waveform: recorded.waveform,
    });
  };

  const handleWallpaperPick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a photo from your gallery');
      return;
    }
    setWallpaperBusy(true);
    try {
      const url = await compressWallpaperImage(file);
      setDraftCustom((prev) => ({ url, scrim: prev?.scrim ?? DEFAULT_SCRIM }));
    } catch {
      toast.error('That photo could not be read. Try a different one.');
    } finally {
      setWallpaperBusy(false);
    }
  };

  const handleSend = async () => {
    const content = draft.trim();
    if (!content || !conversationId || !user?.id || sending) return;

    const optimistic: Message = {
      id: `local-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: user.id,
      content,
      seen_at: null,
      created_at: new Date().toISOString(),
      reply_to_id: replyTo?.id ?? null,
      attachment_url: null,
      attachment_type: null,
      attachment_name: null,
      attachment_size: null,
      attachment_mime: null,
      attachment_duration_ms: null,
      attachment_waveform: null,
      deleted_for_everyone_at: null,
      is_forwarded: false,
    };

    setSending(true);
    setMessages((prev) => [...prev, optimistic]);
    setDraft('');
    setReplyTo(null);
    lastTypingRef.current = 0;

    try {
      await sendMessage(conversationId, user.id, content, optimistic.reply_to_id);
    } catch {
      setMessages((prev) => prev.filter((item) => item.id !== optimistic.id));
      setDraft(content);
      toast.error('Message could not be sent');
      setSending(false);
      return;
    }

    setSending(false);
    void clearTyping(conversationId, user.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleDelete = async (forEveryone: boolean) => {
    if (!conversationId) return;
    setDeleting(true);
    try {
      await deleteConversation(conversationId, forEveryone);
      toast.success(forEveryone ? 'Conversation deleted for both of you' : 'Conversation removed from your list');
      navigate('/messages');
    } catch {
      toast.error('Could not delete this conversation');
      setDeleting(false);
    }
  };

  /* ---------------------- per-message selection & actions ---------------------- */

  const clearPress = () => {
    if (pressTimer.current) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    pressOrigin.current = null;
  };

  const beginPress = (message: Message, event: React.PointerEvent) => {
    if (message.id.startsWith('local-')) return;
    clearPress();
    pressOrigin.current = { x: event.clientX, y: event.clientY };
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null;
      suppressClick.current = true;
      setSelection([message.id]);
      setActionMessage(message);
      if (typeof navigator.vibrate === 'function') navigator.vibrate(12);
    }, LONG_PRESS_MS);
  };

  const movePress = (event: React.PointerEvent) => {
    if (!pressOrigin.current) return;
    if (
      Math.abs(event.clientX - pressOrigin.current.x) > 14 ||
      Math.abs(event.clientY - pressOrigin.current.y) > 14
    ) {
      clearPress();
    }
  };

  const toggleSelection = (id: string) => {
    setSelection((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const clearSelection = () => {
    setSelection([]);
    setActionMessage(null);
  };

  const selectedMessages = useMemo(
    () => messages.filter((message) => selection.includes(message.id)),
    [messages, selection],
  );

  const canDeleteForEveryone =
    selectedMessages.length > 0 &&
    selectedMessages.every(
      (message) =>
        message.sender_id === user?.id &&
        !message.deleted_for_everyone_at &&
        Date.now() - new Date(message.created_at).getTime() < DELETE_FOR_EVERYONE_WINDOW_MS,
    );

  const copySelection = async () => {
    const text = selectedMessages
      .filter((message) => canCopyMessage(message))
      .map((message) => message.content)
      .join('\n');
    if (!text) {
      toast.error('There is no text to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    toast.success('Copied to clipboard');
    clearSelection();
  };

  const confirmDeleteMessages = async (forEveryone: boolean) => {
    if (!deleteTargets || deleteTargets.length === 0) return;
    setMessageBusy(true);
    const ids = deleteTargets.map((message) => message.id);
    try {
      await deleteMessages(ids, forEveryone);
      if (forEveryone) {
        const stamp = new Date().toISOString();
        setMessages((prev) =>
          prev.map((message) =>
            ids.includes(message.id)
              ? {
                  ...message,
                  content: '',
                  attachment_url: null,
                  attachment_type: null,
                  attachment_name: null,
                  attachment_size: null,
                  attachment_mime: null,
                  attachment_duration_ms: null,
                  attachment_waveform: null,
                  reply_to_id: null,
                  deleted_for_everyone_at: stamp,
                }
              : message,
          ),
        );
      } else {
        setMessages((prev) => prev.filter((message) => !ids.includes(message.id)));
      }
      toast.success(
        forEveryone
          ? ids.length === 1
            ? 'Message deleted for everyone'
            : `${ids.length} messages deleted for everyone`
          : ids.length === 1
            ? 'Message deleted'
            : `${ids.length} messages deleted`,
      );
      setDeleteTargets(null);
      clearSelection();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete these messages');
    } finally {
      setMessageBusy(false);
    }
  };

  const confirmForward = async (conversationIds: string[]) => {
    if (!forwardTargets || forwardTargets.length === 0 || conversationIds.length === 0) return;
    setMessageBusy(true);
    try {
      const count = await forwardMessages(
        forwardTargets.map((message) => message.id),
        conversationIds,
      );
      toast.success(count === 1 ? 'Message forwarded' : `${count} messages forwarded`);
      setForwardTargets(null);
      clearSelection();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not forward these messages');
    } finally {
      setMessageBusy(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="-mb-20 flex h-[calc(100dvh-3.5rem)] flex-col justify-center md:mb-0 md:h-dvh">
          <LoadingBlock label="Opening conversation" />
        </div>
      </AppShell>
    );
  }

  if (missing || !conversation) {
    return (
      <AppShell>
        <div className="-mb-20 flex h-[calc(100dvh-3.5rem)] flex-col justify-center md:mb-0 md:h-dvh">
          <EmptyState
            icon={MessageCircle}
            title="Conversation not found"
            description="This chat may have been removed, or you no longer have access to it."
            action={
              <Button asChild size="sm" className="gap-2">
                <Link to="/messages">
                  <ArrowLeft className="h-4 w-4" />
                  Back to messages
                </Link>
              </Button>
            }
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="-mb-20 flex h-[calc(100dvh-3.5rem)] flex-col md:mb-0 md:h-dvh">
        <header className="flex shrink-0 items-center gap-2 border-b border-border bg-card px-2 py-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to messages"
            onClick={() => navigate('/messages')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <Link
            to={partner?.username ? `/u/${partner.username}` : '/messages'}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 transition-colors hover:bg-muted"
          >
            <div className="relative shrink-0">
              <UserAvatar src={partner?.avatar_url} name={partner?.username} size={38} />
              {online ? (
                <span
                  aria-label="Online"
                  className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-primary"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-foreground">
                  @{partner?.username ?? 'student'}
                </span>
                <VerifiedBadge verified={partner?.is_verified} size={14} />
              </div>
              <p
                className={cn(
                  'truncate text-[11px]',
                  partnerTyping ? 'font-medium text-primary' : 'text-muted-foreground',
                )}
              >
                {presenceLine}
              </p>
            </div>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Conversation options">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                className="gap-2"
                onSelect={() => {
                  setDraftTheme(themeId);
                  setDraftWallpaper(wallpaperId);
                  setDraftCustom(customWallpaper);
                  setAppearanceOpen(true);
                }}
              >
                <Palette className="h-4 w-4" />
                Chat appearance
              </DropdownMenuItem>
              <DropdownMenuItem
                className="gap-2 text-destructive focus:text-destructive"
                onSelect={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete conversation
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <div
          ref={scrollRef}
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4',
            !customWallpaper && wallpaper.className,
          )}
          style={customWallpaper ? customWallpaperStyle(customWallpaper) : undefined}
        >
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5">
            {messages.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-foreground">
                  Say hello to @{partner?.username ?? 'your classmate'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  This is the start of your private conversation.
                </p>
              </div>
            ) : (
              messages.map((message) => {
                const own = message.sender_id === user?.id;
                const quoted = message.reply_to_id ? messageMap.get(message.reply_to_id) : null;
                const selected = selection.includes(message.id);
                const deleted = Boolean(message.deleted_for_everyone_at);
                return (
                  <div
                    key={message.id}
                    ref={(node) => {
                      if (node) messageRefs.current.set(message.id, node);
                      else messageRefs.current.delete(message.id);
                    }}
                    onPointerDown={(event) => beginPress(message, event)}
                    onPointerMove={movePress}
                    onPointerUp={clearPress}
                    onPointerCancel={clearPress}
                    onPointerLeave={clearPress}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      if (message.id.startsWith('local-')) return;
                      setSelection([message.id]);
                      setActionMessage(message);
                    }}
                    onClick={() => {
                      if (suppressClick.current) {
                        suppressClick.current = false;
                        return;
                      }
                      if (selection.length > 0) toggleSelection(message.id);
                    }}
                    className={cn(
                      'chat-pressable flex w-full touch-pan-y select-none rounded-xl transition-colors',
                      own ? 'justify-end' : 'justify-start',
                      selected
                        ? 'bg-primary/10 ring-1 ring-primary/40'
                        : highlightId === message.id
                          ? 'bg-secondary/70'
                          : 'bg-transparent',
                    )}
                  >
                    <div className={cn('flex max-w-[80%] flex-col', own ? 'items-end' : 'items-start')}>
                      <div
                        className={cn(
                          'w-full animate-in whitespace-pre-wrap break-words text-sm leading-relaxed fade-in slide-in-from-bottom-1 duration-200',
                          deleted
                            ? 'rounded-xl border border-dashed border-border bg-muted/60 px-3.5 py-2 italic text-muted-foreground'
                            : message.attachment_type === 'image' || message.attachment_type === 'video'
                              ? 'overflow-hidden p-1'
                              : 'px-3.5 py-2',
                          deleted ? '' : own ? theme.own : theme.other,
                        )}
                      >
                        {deleted ? (
                          <span className="flex items-center gap-1.5 text-xs">
                            <Ban className="h-3.5 w-3.5" />
                            This message was deleted
                          </span>
                        ) : (
                          <>
                            {message.is_forwarded ? (
                              <span className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                                <Forward className="h-3 w-3" />
                                Forwarded
                              </span>
                            ) : null}
                        {message.reply_to_id ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              scrollToMessage(message.reply_to_id as string);
                            }}
                            className={cn(
                              'mb-1.5 block w-full rounded-md border-l-2 px-2 py-1 text-left text-xs',
                              own
                                ? 'border-primary-foreground/60 bg-primary-foreground/15 text-primary-foreground/90'
                                : 'border-primary bg-muted text-muted-foreground',
                            )}
                          >
                            <span className="block truncate font-semibold">
                              {quoted ? senderLabel(quoted.sender_id) : 'Original message'}
                            </span>
                            <span className="block truncate">
                              {quoted ? quoted.content : 'This message is no longer available'}
                            </span>
                          </button>
                        ) : null}
                        {message.attachment_type ? (
                          <div className={cn(message.content ? 'mb-1.5' : 'mb-0')}>
                            <ChatAttachmentBubble message={message} own={own} />
                          </div>
                        ) : null}
                        {message.content}
                          </>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 px-1">
                        <span className="text-[10px] tabular-nums text-muted-foreground">
                          {messageTime(message.created_at)}
                        </span>
                        {own && message.id === lastOwnId ? (
                          <span className="text-[10px] font-medium text-muted-foreground">
                            {message.seen_at ? 'Seen' : 'Sent'}
                          </span>
                        ) : null}
                        {!message.id.startsWith('local-') ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              startReply(message);
                            }}
                            aria-label="Reply to this message"
                            className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:text-primary"
                          >
                            <Reply className="h-3 w-3" />
                            Reply
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {pending.map((item) => (
              <div key={item.id} className="flex w-full justify-end">
                <div className="flex max-w-[80%] flex-col items-end">
                  <div className={cn('w-full overflow-hidden', theme.own)}>
                    {item.preview ? (
                      <img decoding="async"
                        src={item.preview}
                        alt="Uploading attachment"
                        className="max-h-72 w-full object-cover opacity-90"
                      />
                    ) : (
                      <div className="flex items-center gap-2 px-3.5 py-2.5">
                        {item.voiceMs ? (
                          <Mic className="h-4 w-4 shrink-0" />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0" />
                        )}
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {item.voiceMs
                            ? `Voice message · ${formatDuration(item.voiceMs)}`
                            : item.file.name}
                        </span>
                        {item.voiceMs ? null : (
                          <span className="shrink-0 text-[10px] opacity-80">
                            {formatFileSize(item.file.size)}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="px-3.5 py-2">
                      {item.status === 'failed' ? (
                        <button
                          type="button"
                          onClick={() => void runUpload(item.id, item.file, item.replyToId)}
                          className="flex items-center gap-1.5 text-[11px] font-semibold"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Failed — tap to retry
                        </button>
                      ) : (
                        <>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-primary-foreground/25">
                            <div
                              className="h-full rounded-full bg-primary-foreground transition-all"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                          <p className="mt-1 text-[10px] opacity-90">
                            Sending… {item.progress}%
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {partnerTyping ? (
              <div className="flex w-full justify-start">
                <div className={cn('flex items-center gap-1 px-3.5 py-2.5', theme.other)}>
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:240ms]" />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 border-t border-border bg-card pb-16 md:pb-0">
          {selection.length > 0 ? (
            <div className="mx-auto flex w-full max-w-3xl items-center gap-1 px-2 py-2.5">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cancel selection"
                onClick={clearSelection}
                className="h-11 w-11 shrink-0 rounded-full"
              >
                <X className="h-5 w-5" />
              </Button>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                {selection.length} selected
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy selected messages"
                onClick={() => void copySelection()}
                className="h-11 w-11 shrink-0 rounded-full"
              >
                <Copy className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Forward selected messages"
                onClick={() => setForwardTargets(selectedMessages)}
                className="h-11 w-11 shrink-0 rounded-full"
              >
                <Forward className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete selected messages"
                onClick={() => setDeleteTargets(selectedMessages)}
                className="h-11 w-11 shrink-0 rounded-full text-destructive"
              >
                <Trash2 className="h-5 w-5" />
              </Button>
            </div>
          ) : (
          <>
          {replyTo ? (
            <div className="mx-auto flex w-full max-w-3xl items-start gap-2 px-3 pt-2">
              <div className="min-w-0 flex-1 rounded-md border-l-2 border-primary bg-muted px-2 py-1.5">
                <p className="truncate text-[11px] font-semibold text-primary">
                  Replying to {senderLabel(replyTo.sender_id)}
                </p>
                <p className="truncate text-xs text-muted-foreground">{replyTo.content}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cancel reply"
                className="h-8 w-8 shrink-0"
                onClick={() => setReplyTo(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : null}

          {recorderOpen ? (
            <VoiceMessageRecorder onSend={queueVoice} onClose={() => setRecorderOpen(false)} />
          ) : (
          <div className="mx-auto flex w-full max-w-3xl items-end gap-1.5 px-2 py-2.5">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Attach a file"
              className="h-11 w-11 shrink-0 rounded-full text-muted-foreground hover:bg-muted"
              onClick={() => setAttachOpen(true)}
            >
              <Paperclip className="h-5 w-5" />
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Insert emoji"
                  className="h-11 w-11 shrink-0 rounded-full text-muted-foreground hover:bg-muted"
                >
                  <Smile className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" side="top" className="w-64 p-2">
                <div className="grid grid-cols-6 gap-1">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      aria-label="Insert emoji"
                      onClick={() => appendEmoji(emoji)}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-lg transition-colors hover:bg-muted"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <Textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => handleDraftChange(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder={replyTo ? 'Write your reply…' : 'Write a message…'}
              aria-label="Message"
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border-border bg-card px-3 py-2.5 shadow-sm"
            />

            {draft.trim() ? (
              <Button
                size="icon"
                aria-label="Send message"
                onClick={() => void handleSend()}
                disabled={sending}
                className="h-11 w-11 shrink-0 rounded-full shadow-sm"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <Button
                size="icon"
                aria-label="Record a voice message"
                onPointerDown={(event) => {
                  event.preventDefault();
                  setRecorderOpen(true);
                }}
                onClick={() => setRecorderOpen(true)}
                onContextMenu={(event) => event.preventDefault()}
                className="h-11 w-11 shrink-0 touch-none select-none rounded-full shadow-sm"
              >
                <Mic className="h-5 w-5" />
              </Button>
            )}
          </div>
          )}
          </>
          )}
        </div>
      </div>

            <Dialog open={appearanceOpen} onOpenChange={setAppearanceOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] overflow-y-auto md:max-w-lg">
          <DialogHeader>
            <DialogTitle>Chat appearance</DialogTitle>
            <DialogDescription>
              Pick a bubble theme and wallpaper. This only changes your own view.
            </DialogDescription>
          </DialogHeader>

          <div
            className={cn(
              'rounded-2xl border border-border p-3',
              !draftCustom && getWallpaper(draftWallpaper).className,
            )}
            style={draftCustom ? customWallpaperStyle(draftCustom) : undefined}
          >
            <div className="flex flex-col gap-2">
              <div className="flex justify-start">
                <div className={cn('max-w-[78%] px-3 py-2 text-sm', getTheme(draftTheme).other)}>
                  Are you joining the study group tonight?
                </div>
              </div>
              <div className="flex justify-end">
                <div className={cn('max-w-[78%] px-3 py-2 text-sm', getTheme(draftTheme).own)}>
                  Yes, see you at 4pm.
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Bubble theme
            </p>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {CHAT_THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDraftTheme(item.id)}
                  className={cn(
                    'rounded-xl border p-2 text-left transition-colors',
                    draftTheme === item.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:bg-muted',
                  )}
                >
                  <div className={cn('mb-1.5 h-6 w-full rounded-md', item.swatch)} />
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-foreground">
                    {item.label}
                    {draftTheme === item.id ? <Check className="h-3 w-3 text-primary" /> : null}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Wallpaper
            </p>
            <div className="grid grid-cols-4 gap-2 md:grid-cols-7">
              {CHAT_WALLPAPERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDraftWallpaper(item.id);
                    setDraftCustom(null);
                  }}
                  className={cn(
                    'rounded-lg border p-1 transition-colors',
                    draftWallpaper === item.id ? 'border-primary' : 'border-border hover:bg-muted',
                  )}
                >
                  <div className={cn('h-8 w-full rounded', item.swatch)} />
                  <p className="mt-1 truncate text-[10px] text-muted-foreground">{item.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Your photo
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => wallpaperInput.current?.click()}
                disabled={wallpaperBusy}
              >
                {wallpaperBusy ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="mr-1.5 h-4 w-4" />
                )}
                {draftCustom ? 'Change photo' : 'Choose from gallery'}
              </Button>
              {draftCustom ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDraftCustom(null)}
                  className="text-muted-foreground"
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Remove
                </Button>
              ) : null}
            </div>

            {draftCustom ? (
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                  <span>Readability overlay</span>
                  <span className="tabular-nums">{Math.round(draftCustom.scrim * 100)}%</span>
                </div>
                <Slider
                  value={[Math.round(draftCustom.scrim * 100)]}
                  min={15}
                  max={90}
                  step={5}
                  onValueChange={([value]) =>
                    setDraftCustom((prev) => (prev ? { ...prev, scrim: value / 100 } : prev))
                  }
                />
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Pick a photo from your gallery. Only you will see it.
              </p>
            )}

            <input
              ref={wallpaperInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleWallpaperPick(event)}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setAppearanceOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                saveAppearance(draftTheme, draftWallpaper);
                if (!setCustomWallpaper(draftCustom)) {
                  toast.error('The wallpaper could not be saved on this device');
                }
                setAppearanceOpen(false);
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this conversation?</DialogTitle>
            <DialogDescription>
              Choose how you want to remove your chat with @{partner?.username ?? 'this student'}.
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
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MessageActionSheet
        message={actionMessage}
        open={Boolean(actionMessage)}
        onOpenChange={(open) => {
          if (!open) setActionMessage(null);
        }}
        canCopy={Boolean(actionMessage && canCopyMessage(actionMessage))}
        onCopy={() => {
          setActionMessage(null);
          void copySelection();
        }}
        onForward={() => {
          setActionMessage(null);
          setForwardTargets(selectedMessages);
        }}
        onDelete={() => {
          setActionMessage(null);
          setDeleteTargets(selectedMessages);
        }}
        onSelectMore={() => setActionMessage(null)}
      />

      <DeleteMessageDialog
        open={Boolean(deleteTargets)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargets(null);
        }}
        count={deleteTargets?.length ?? 0}
        canDeleteForEveryone={canDeleteForEveryone}
        busy={messageBusy}
        onConfirm={(forEveryone) => void confirmDeleteMessages(forEveryone)}
      />

      <ForwardMessageDialog
        open={Boolean(forwardTargets)}
        onOpenChange={(open) => {
          if (!open) setForwardTargets(null);
        }}
        messages={forwardTargets ?? []}
        currentConversationId={conversationId ?? ''}
        busy={messageBusy}
        onConfirm={(ids) => void confirmForward(ids)}
      />

      <AttachmentPickerSheet
        open={attachOpen}
        onOpenChange={setAttachOpen}
        onPick={queueAttachments}
      />

    </AppShell>
  );
}
