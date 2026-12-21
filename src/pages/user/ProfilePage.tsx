import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  Check,
  FileText,
  Flag,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  Plus,
  MoreHorizontal,
  Pencil,
  Settings as SettingsIcon,
  ShieldCheck,
  ShieldOff,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import {
  blockUser,
  fetchFeed,
  fetchFollowRequests,
  fetchStoryGroups,
  fetchFollowState,
  fetchFollowers,
  fetchFollowing,
  fetchLikedPosts,
  fetchProfileByUsername,
  fetchSavedPosts,
  isBlockedByMe,
  respondFollowRequest,
  startConversation,
  unblockUser,
} from '@/services/api';
import type { Post, Profile, StoryGroup } from '@/types/types';
import { UserAvatar } from '@/components/user/UserAvatar';
import { StoryViewer } from '@/components/feed/StoryViewer';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { FollowButton } from '@/components/user/FollowButton';
import { PostGridCard } from '@/components/feed/PostCard';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { ReportDialog } from '@/components/common/ReportDialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { compactNumber, shortDate } from '@/lib/format';
import { toast } from 'sonner';

type FollowState = 'none' | 'pending' | 'accepted';
type ListKind = 'followers' | 'following';

function StatCell({ label, value, onClick }: { label: string; value: number; onClick?: () => void }) {
  const body = (
    <>
      <span className="block text-sm font-bold leading-tight text-foreground">{compactNumber(value)}</span>
      <span className="ed-meta block truncate">{label}</span>
    </>
  );

  if (!onClick) {
    return <div className="py-1.5">{body}</div>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg py-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {body}
    </button>
  );
}

function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <div className="grid grid-cols-3 gap-1 md:gap-2">
      {posts.map((post) => (
        <PostGridCard key={post.id} post={post} />
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { profile: me, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [target, setTarget] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [tab, setTab] = useState('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [liked, setLiked] = useState<Post[]>([]);
  const [likedLoading, setLikedLoading] = useState(false);
  const [saved, setSaved] = useState<Post[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);

  const [requests, setRequests] = useState<Profile[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestBusyId, setRequestBusyId] = useState<string | null>(null);

  const [listKind, setListKind] = useState<ListKind | null>(null);
  const [listItems, setListItems] = useState<Profile[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const [blocked, setBlocked] = useState(false);
  const [followState, setFollowState] = useState<FollowState>('none');
  const [storyGroup, setStoryGroup] = useState<StoryGroup | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isOwn = Boolean(me && target && me.id === target.id);

  /* ------------------------------ resolve target ----------------------------- */
  useEffect(() => {
    let active = true;

    if (username) {
      setLoading(true);
      fetchProfileByUsername(username)
        .then((found) => {
          if (!active) return;
          setTarget(found);
          setNotFound(!found);
        })
        .catch(() => {
          if (!active) return;
          setTarget(null);
          setNotFound(true);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (!authLoading) {
      setTarget(me);
      setNotFound(!me);
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [username, me, authLoading]);

  /* --------------------------------- posts --------------------------------- */
  useEffect(() => {
    if (!target) return;
    let active = true;
    setPostsLoading(true);
    fetchFeed({ tab: 'for-you', viewerId: me?.id ?? null, authorId: target.id, limit: 30 })
      .then((result) => {
        if (active) setPosts(result.items);
      })
      .catch(() => {
        if (active) setPosts([]);
      })
      .finally(() => {
        if (active) setPostsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [target?.id, me?.id]);

  /* --------------------------- owner follow requests ------------------------ */
  useEffect(() => {
    if (!isOwn || !me) {
      setRequests([]);
      return;
    }
    let active = true;
    setRequestsLoading(true);
    fetchFollowRequests(me.id)
      .then((rows) => {
        if (active) setRequests(rows);
      })
      .catch(() => {
        if (active) setRequests([]);
      })
      .finally(() => {
        if (active) setRequestsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOwn, me?.id]);

  /* ------------------------- block + follow relationship -------------------- */
  useEffect(() => {
    if (!me || !target) {
      setStoryGroup(null);
      return;
    }
    let cancelled = false;
    fetchStoryGroups(me.id)
      .then((groups) => {
        if (cancelled) return;
        setStoryGroup(groups.find((group) => group.author.id === target.id) ?? null);
      })
      .catch(() => {
        if (!cancelled) setStoryGroup(null);
      });
    return () => {
      cancelled = true;
    };
  }, [me?.id, target?.id]);

  useEffect(() => {
    if (!me || !target || isOwn) {
      setBlocked(false);
      setFollowState('none');
      return;
    }
    let active = true;
    Promise.all([isBlockedByMe(me.id, target.id), fetchFollowState(me.id, target.id)])
      .then(([isBlocked, state]) => {
        if (!active) return;
        setBlocked(isBlocked);
        setFollowState(state);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [me?.id, target?.id, isOwn]);

  /* ------------------------------ lazy tab data ----------------------------- */
  useEffect(() => {
    if (!isOwn || !me || tab !== 'liked' || liked.length > 0) return;
    let active = true;
    setLikedLoading(true);
    fetchLikedPosts(me.id, me.id)
      .then((rows) => {
        if (active) setLiked(rows);
      })
      .catch(() => {
        if (active) setLiked([]);
      })
      .finally(() => {
        if (active) setLikedLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOwn, me?.id, tab, liked.length]);

  useEffect(() => {
    if (!isOwn || !me || tab !== 'saved' || saved.length > 0) return;
    let active = true;
    setSavedLoading(true);
    fetchSavedPosts(me.id, me.id)
      .then((rows) => {
        if (active) setSaved(rows);
      })
      .catch(() => {
        if (active) setSaved([]);
      })
      .finally(() => {
        if (active) setSavedLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOwn, me?.id, tab, saved.length]);

  const openList = useCallback(
    async (kind: ListKind) => {
      if (!target) return;
      setListKind(kind);
      setListItems([]);
      setListLoading(true);
      try {
        const rows = kind === 'followers' ? await fetchFollowers(target.id) : await fetchFollowing(target.id);
        setListItems(rows);
      } catch {
        toast.error('Could not load accounts');
        setListItems([]);
      } finally {
        setListLoading(false);
      }
    },
    [target?.id],
  );

  const handleMessage = async () => {
    if (!me || !target) return;
    setActionBusy(true);
    try {
      const conversationId = await startConversation(target.id);
      navigate(`/messages/${conversationId}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `Follow @${target.username} before starting a conversation.`,
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleBlockToggle = async () => {
    if (!me || !target) return;
    setActionBusy(true);
    try {
      if (blocked) {
        await unblockUser(me.id, target.id);
        setBlocked(false);
        toast.success(`Unblocked @${target.username}`);
      } else {
        await blockUser(me.id, target.id);
        setBlocked(true);
        setFollowState('none');
        toast.success(`Blocked @${target.username}`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update block status');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequest = async (requester: Profile, accept: boolean) => {
    if (!me) return;
    setRequestBusyId(requester.id);
    try {
      await respondFollowRequest(requester.id, me.id, accept);
      setRequests((prev) => prev.filter((row) => row.id !== requester.id));
      toast.success(accept ? `Accepted @${requester.username}` : `Declined @${requester.username}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not respond to the request');
    } finally {
      setRequestBusyId(null);
    }
  };

  const locked = Boolean(target?.is_private && !isOwn && followState !== 'accepted');

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        {loading ? (
          <LoadingBlock label="Loading profile" />
        ) : notFound || !target ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={UserX}
              title="Profile not found"
              description="This account may have been removed or the username is incorrect."
              action={
                <Button asChild variant="secondary" size="sm">
                  <Link to="/">Back to home</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            {/* ------------------------------ header ------------------------------ */}
            <section className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start gap-4">
                {storyGroup ? (
                  <button
                    type="button"
                    onClick={() => setStoryOpen(true)}
                    aria-label={`View ${target.username}'s story`}
                    className="story-ring shrink-0 rounded-full p-[3px] transition-transform active:scale-95"
                  >
                    <span className="block rounded-full bg-card p-[2px]">
                      <UserAvatar src={target.avatar_url} name={target.username} size={74} />
                    </span>
                  </button>
                ) : (
                  <UserAvatar src={target.avatar_url} name={target.username} size={80} ring />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h1 className="truncate text-lg font-bold text-foreground">@{target.username}</h1>
                    <VerifiedBadge verified={target.is_verified} size={18} />
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {target.college?.name ?? 'MY CHUO member'}
                  </p>
                  <p className="ed-meta mt-1">Joined {shortDate(target.created_at)}</p>
                </div>
              </div>

              {target.bio ? (
                <p className="mt-3 whitespace-pre-line text-sm text-foreground text-pretty">{target.bio}</p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  {isOwn ? 'Add a short bio so classmates know who you are.' : 'No bio yet.'}
                </p>
              )}

              <div className="mt-4 grid grid-cols-4 gap-1 border-t border-border pt-3 text-center">
                <StatCell label="Posts" value={target.posts_count} />
                <StatCell label="Followers" value={target.followers_count} onClick={() => openList('followers')} />
                <StatCell label="Following" value={target.following_count} onClick={() => openList('following')} />
                <StatCell label="Likes" value={target.likes_received} />
              </div>

              {isOwn ? (
                <div className="mt-4 space-y-2">
                  <Button asChild size="sm" className="w-full gap-1.5">
                    <Link to="/?story=1">
                      <Plus className="h-4 w-4" /> Add story
                    </Link>
                  </Button>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/edit-profile">
                        <Pencil className="mr-1.5 h-4 w-4" /> Edit profile
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/settings">
                        <SettingsIcon className="mr-1.5 h-4 w-4" /> Settings
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="secondary">
                      <Link to="/verification">
                        <ShieldCheck className="mr-1.5 h-4 w-4" /> Verification
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2">
                  <FollowButton
                    target={target}
                    size="sm"
                    className="flex-1"
                    onChange={(state) => setFollowState(state)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={handleMessage}
                    disabled={actionBusy}
                  >
                    {actionBusy ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <MessageCircle className="mr-1.5 h-4 w-4" />
                    )}
                    Message
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" aria-label="More profile actions">
                        <MoreHorizontal className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={handleBlockToggle} disabled={actionBusy}>
                        {blocked ? (
                          <>
                            <ShieldOff className="mr-2 h-4 w-4" /> Unblock
                          </>
                        ) : (
                          <>
                            <Lock className="mr-2 h-4 w-4" /> Block
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setReportOpen(true)}>
                        <Flag className="mr-2 h-4 w-4" /> Report
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </section>

            {/* -------------------------- follow requests ------------------------- */}
            {isOwn ? (
              requestsLoading ? (
                <section className="rounded-xl border border-border bg-card">
                  <LoadingBlock label="Loading follow requests" />
                </section>
              ) : requests.length > 0 ? (
                <section className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-foreground">Follow requests</h2>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                      {requests.length}
                    </span>
                  </div>
                  <ul className="mt-3 divide-y divide-border">
                    {requests.map((requester) => (
                      <li key={requester.id} className="flex items-center gap-3 py-3">
                        <Link to={`/u/${requester.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                          <UserAvatar src={requester.avatar_url} name={requester.username} size={40} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1 truncate text-sm font-semibold text-foreground">
                              @{requester.username}
                              <VerifiedBadge verified={requester.is_verified} size={14} />
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {requester.college?.short_name ?? 'MY CHUO'}
                            </p>
                          </div>
                        </Link>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => handleRequest(requester, true)}
                            disabled={requestBusyId === requester.id}
                          >
                            {requestBusyId === requester.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                            <span className="ml-1">Accept</span>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Decline request from ${requester.username}`}
                            onClick={() => handleRequest(requester, false)}
                            disabled={requestBusyId === requester.id}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null
            ) : null}

            {/* ------------------------------- content ---------------------------- */}
            {locked ? (
              <section className="rounded-xl border border-border bg-card">
                <EmptyState
                  icon={Lock}
                  title="This account is private"
                  description={`Follow @${target.username} and wait for approval to see their posts.`}
                />
              </section>
            ) : (
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className={isOwn ? 'grid w-full grid-cols-3' : 'grid w-full grid-cols-1'}>
                  <TabsTrigger value="posts">Posts</TabsTrigger>
                  {isOwn ? <TabsTrigger value="liked">Liked</TabsTrigger> : null}
                  {isOwn ? <TabsTrigger value="saved">Saved</TabsTrigger> : null}
                </TabsList>

                <TabsContent value="posts" className="mt-3">
                  {postsLoading ? (
                    <LoadingBlock label="Loading posts" />
                  ) : posts.length === 0 ? (
                    <div className="rounded-xl border border-border bg-card">
                      <EmptyState
                        icon={FileText}
                        title="No posts yet"
                        description={
                          isOwn
                            ? 'Share your first update with your campus.'
                            : `@${target.username} has not posted anything yet.`
                        }
                        action={
                          isOwn ? (
                            <Button asChild size="sm">
                              <Link to="/create?intent=post">Create a post</Link>
                            </Button>
                          ) : undefined
                        }
                      />
                    </div>
                  ) : (
                    <PostGrid posts={posts} />
                  )}
                </TabsContent>

                {isOwn ? (
                  <TabsContent value="liked" className="mt-3">
                    {likedLoading ? (
                      <LoadingBlock label="Loading liked posts" />
                    ) : liked.length === 0 ? (
                      <div className="rounded-xl border border-border bg-card">
                        <EmptyState
                          icon={Heart}
                          title="No liked posts"
                          description="Posts you like will appear here."
                        />
                      </div>
                    ) : (
                      <PostGrid posts={liked} />
                    )}
                  </TabsContent>
                ) : null}

                {isOwn ? (
                  <TabsContent value="saved" className="mt-3">
                    {savedLoading ? (
                      <LoadingBlock label="Loading saved posts" />
                    ) : saved.length === 0 ? (
                      <div className="rounded-xl border border-border bg-card">
                        <EmptyState
                          icon={Bookmark}
                          title="Nothing saved yet"
                          description="Save posts to revisit them later."
                        />
                      </div>
                    ) : (
                      <PostGrid posts={saved} />
                    )}
                  </TabsContent>
                ) : null}
              </Tabs>
            )}
          </div>
        )}
      </div>

      {/* --------------------------- followers dialog --------------------------- */}
      <Dialog
        open={listKind !== null}
        onOpenChange={(open) => {
          if (!open) setListKind(null);
        }}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{listKind === 'followers' ? 'Followers' : 'Following'}</DialogTitle>
            <DialogDescription>
              {listKind === 'followers'
                ? `Accounts following @${target?.username ?? ''}`
                : `Accounts @${target?.username ?? ''} follows`}
            </DialogDescription>
          </DialogHeader>
          {listLoading ? (
            <LoadingBlock label="Loading accounts" />
          ) : listItems.length === 0 ? (
            <EmptyState
              icon={Users}
              title={listKind === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
              description={
                listKind === 'followers'
                  ? 'When classmates follow this account they will appear here.'
                  : 'Accounts this student follows will appear here.'
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {listItems.map((person) => (
                <li key={person.id} className="flex items-center gap-3 py-3">
                  <Link
                    to={`/u/${person.username}`}
                    onClick={() => setListKind(null)}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <UserAvatar src={person.avatar_url} name={person.username} size={40} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-sm font-semibold text-foreground">
                        @{person.username}
                        <VerifiedBadge verified={person.is_verified} size={14} />
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {person.college?.short_name ?? 'MY CHUO'}
                      </p>
                    </div>
                  </Link>
                  <FollowButton target={person} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      {storyGroup ? (
        <StoryViewer
          groups={[storyGroup]}
          startIndex={0}
          open={storyOpen}
          onOpenChange={setStoryOpen}
          onChanged={() => {
            if (!me || !target) return;
            fetchStoryGroups(me.id)
              .then((groups) => setStoryGroup(groups.find((g) => g.author.id === target.id) ?? null))
              .catch(() => setStoryGroup(null));
          }}
        />
      ) : null}

      {target && !isOwn ? (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          targetType="user"
          targetId={target.id}
          targetLabel={`@${target.username}`}
        />
      ) : null}
    </AppShell>
  );
}
