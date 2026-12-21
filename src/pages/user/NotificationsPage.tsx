import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AtSign,
  BadgeCheck,
  Bell,
  BellOff,
  CheckCheck,
  Heart,
  Loader2,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Settings,
  UserCheck,
  UserPlus,
  Trophy,
} from 'lucide-react';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import {
  fetchAnnouncements,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/api';
import type { Announcement, AppNotification, NotificationType } from '@/types/types';
import { UserAvatar } from '@/components/user/UserAvatar';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { shortDate, timeAgo } from '@/lib/format';
import { toast } from 'sonner';

type Filter = 'all' | 'unread';

function NotificationGlyph({ type }: { type: NotificationType }) {
  const className = 'h-5 w-5';
  switch (type) {
    case 'like':
      return <Heart className={className} />;
    case 'comment':
    case 'reply':
      return <MessageCircle className={className} />;
    case 'mention':
      return <AtSign className={className} />;
    case 'follow':
    case 'follow_request':
      return <UserPlus className={className} />;
    case 'follow_accepted':
      return <UserCheck className={className} />;
    case 'message':
      return <MessageSquare className={className} />;
    case 'verification':
      return <BadgeCheck className={className} />;
    case 'announcement':
      return <Megaphone className={className} />;
    case 'competition_new':
    case 'competition_result':
    case 'competition_winner':
      return <Trophy className={className} />;
    case 'competition_entry_approved':
    case 'competition_entry_rejected':
      return <BadgeCheck className={className} />;
    case 'competition_closing':
      return <Bell className={className} />;
    default:
      return <Bell className={className} />;
  }
}

export default function NotificationsPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const [notifications, official] = await Promise.all([
        fetchNotifications(profile.id),
        fetchAnnouncements(),
      ]);
      setItems(notifications);
      setAnnouncements(official);
    } catch {
      toast.error('Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!profile) return;
    const channel = supabase
      .channel(`notifications-page-${profile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        () => {
          load();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, load]);

  const handleMarkAll = async () => {
    if (!profile) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(profile.id);
      setItems((prev) => prev.map((row) => ({ ...row, is_read: true })));
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not mark notifications as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleOpen = async (notification: AppNotification) => {
    if (!notification.is_read) {
      setItems((prev) => prev.map((row) => (row.id === notification.id ? { ...row, is_read: true } : row)));
      try {
        await markNotificationRead(notification.id);
      } catch {
        /* keep the optimistic state; the list refreshes on the next realtime event */
      }
    }

    switch (notification.type) {
      case 'like':
      case 'comment':
      case 'reply':
      case 'mention':
        if (notification.entity_id) navigate(`/post/${notification.entity_id}`);
        break;
      case 'follow':
      case 'follow_request':
      case 'follow_accepted':
        if (notification.actor?.username) navigate(`/u/${notification.actor.username}`);
        break;
      case 'message':
        if (notification.entity_id) navigate(`/messages/${notification.entity_id}`);
        break;
      case 'verification':
        navigate('/verification');
        break;
      case 'announcement':
        document.getElementById('announcements')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      default:
        break;
    }
  };

  const unreadCount = items.filter((row) => !row.is_read).length;
  const visible = filter === 'unread' ? items.filter((row) => !row.is_read) : items;

  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
        icon={Bell}
        action={
          <div className="flex shrink-0 items-center gap-1.5">
            <Button size="sm" variant="ghost" asChild>
              <Link to="/settings">
                <Settings className="mr-1.5 h-4 w-4" />
                <span className="sr-only md:not-sr-only">Preferences</span>
              </Link>
            </Button>
            <Button size="sm" variant="secondary" onClick={handleMarkAll} disabled={markingAll || unreadCount === 0}>
              {markingAll ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="mr-1.5 h-4 w-4" />
              )}
              Mark all read
            </Button>
          </div>
        }
      />

      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-4">
        {/* --------------------------- announcements --------------------------- */}
        {announcements.length > 0 ? (
          <section id="announcements" className="space-y-2">
            <h2 className="ed-meta">Official announcements</h2>
            {announcements.map((announcement) => (
              <article key={announcement.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <Megaphone className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-foreground">{announcement.title}</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground text-pretty">
                      {announcement.content}
                    </p>
                    <p className="ed-meta mt-2">
                      {shortDate(announcement.published_at ?? announcement.created_at)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : null}

        {/* ------------------------------ filters ------------------------------ */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={
              filter === 'all'
                ? 'rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground'
                : 'rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground'
            }
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={
              filter === 'unread'
                ? 'rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground'
                : 'rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground'
            }
          >
            Unread{unreadCount > 0 ? ` (${unreadCount})` : ''}
          </button>
        </div>

        {/* ------------------------------- list -------------------------------- */}
        {loading ? (
          <LoadingBlock label="Loading notifications" />
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={BellOff}
              title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              description={
                filter === 'unread'
                  ? 'You have read everything. New activity will appear here.'
                  : 'Likes, comments, follows and messages will show up here.'
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {visible.map((notification) => (
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => handleOpen(notification)}
                  className={
                    notification.is_read
                      ? 'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted'
                      : 'flex w-full items-start gap-3 bg-secondary/40 px-4 py-3 text-left transition-colors hover:bg-muted'
                  }
                >
                  {notification.actor ? (
                    <UserAvatar
                      src={notification.actor.avatar_url}
                      name={notification.actor.username}
                      size={40}
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                      <NotificationGlyph type={notification.type} />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-foreground text-pretty">{notification.content}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{timeAgo(notification.created_at)}</span>
                      {notification.actor ? <span>@{notification.actor.username}</span> : null}
                    </p>
                  </div>

                  {!notification.is_read ? (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
