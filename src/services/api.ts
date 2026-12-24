import { supabase } from '@/db/supabase';
import type {
  ActivityBreakdown,
  ActivityLog,
  AdminStats,
  Announcement,
  College,
  CollegeDistribution,
  Comment,
  Conversation,
  Message,
  PageResult,
  PlatformSettings,
  Post,
  Profile,
  Report,
  ReportStatus,
  Story,
  StoryGroup,
  TimeseriesPoint,
  VerificationRequest,
  AppNotification,
  MusicTrack,
  Advertisement,
  AdPlacement,
  VideoViewer,
  Competition,
  CompetitionCategory,
  CompetitionEntry,
  CompetitionEntryReport,
  CompetitionLeaderboardRow,
  CompetitionStatus,
  ChatAttachmentType,
} from '@/types/types';

const AUTHOR_FIELDS =
  'id, username, avatar_url, is_verified, college_id, is_private, bio, followers_count, following_count, posts_count, likes_received, created_at, college:colleges(name, short_name)';

const POST_COLUMNS = [
  'id',
  'author_id:display_author_id',
  'content',
  'media_url',
  'media_type',
  'thumbnail_url',
  'thumbnail_version',
  'like_count',
  'comment_count',
  'share_count',
  'view_count',
  'is_removed',
  'removed_reason',
  'is_anonymous',
  'music_track_id',
  'music_start_seconds',
  'music_duration_seconds',
  'music_volume',
  'created_at',
  'updated_at',
].join(',');

const POST_MUSIC = 'music:music_tracks(id, title, artist, audio_url, duration_seconds, genre, license)';

// Public reads resolve the author through display_author_id, which is null for
// anonymous posts. The real author_id never leaves the database on this path.
const POST_SELECT = `${POST_COLUMNS}, author:profiles!posts_display_author_id_fkey(${AUTHOR_FIELDS}), ${POST_MUSIC}`;

// Owner-only reads keep the real author so moderation can attribute a post.
const ADMIN_POST_SELECT = `*, author:profiles!posts_author_id_fkey(${AUTHOR_FIELDS}), ${POST_MUSIC}`;

const STORY_SELECT = `*, author:profiles!stories_author_id_fkey(${AUTHOR_FIELDS}), music:music_tracks(id, title, artist, audio_url, duration_seconds, genre, license)`;

const toHex = (value: string) =>
  Array.from(new TextEncoder().encode(value), (b) => b.toString(16).padStart(2, '0')).join('');

const MEDIA_WORKER_URL = 'https://media-upload.mychuo.workers.dev';

export async function uploadMedia(bucket: string, userId: string, file: File): Promise<string> {
  const dot = file.name.lastIndexOf('.');
  const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
  const ext = dot > 0 ? file.name.slice(dot) : '';
  const safeName = `${toHex(stem)}${ext}`;
  const path = `${bucket}/${userId}/${Date.now()}-${safeName}`;

  const res = await fetch(`${MEDIA_WORKER_URL}/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);

  return `${MEDIA_WORKER_URL}/${path}`;
}

/* ------------------------------- colleges ------------------------------- */

export async function fetchActiveColleges(): Promise<College[]> {
  const { data, error } = await supabase
    .from('colleges')
    .select('*')
    .eq('is_active', true)
    .order('name', { ascending: true })
    .limit(500);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function fetchAllColleges(): Promise<College[]> {
  const { data, error } = await supabase
    .from('colleges')
    .select('*')
    .order('name', { ascending: true })
    .limit(500);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

/* ------------------------------- profiles ------------------------------- */

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`*, college:colleges(name, short_name)`)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchProfileByUsername(username: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`*, college:colleges(name, short_name)`)
    .ilike('username', username)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  userId: string,
  patch: Partial<Pick<Profile, 'username' | 'bio' | 'avatar_url' | 'is_private' | 'notify_likes' | 'notify_comments' | 'notify_follows' | 'notify_messages' | 'notify_announcements'>>,
): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

export async function searchProfiles(term: string, limit = 8): Promise<Profile[]> {
  const clean = term.trim();
  if (!clean) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select(`*, college:colleges(name, short_name)`)
    .ilike('username', `%${clean}%`)
    .order('followers_count', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function fetchPopularAccounts(limit = 8): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`*, college:colleges(name, short_name)`)
    .eq('account_status', 'active')
    .order('followers_count', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function fetchFollowers(userId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('follows')
    .select(`follower:profiles!follows_follower_id_fkey(${AUTHOR_FIELDS})`)
    .eq('following_id', userId)
    .eq('status', 'accepted')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map((row: any) => row.follower).filter(Boolean);
}

export async function fetchFollowing(userId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('follows')
    .select(`following:profiles!follows_following_id_fkey(${AUTHOR_FIELDS})`)
    .eq('follower_id', userId)
    .eq('status', 'accepted')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map((row: any) => row.following).filter(Boolean);
}

/* -------------------------------- follows -------------------------------- */

export async function fetchFollowState(
  followerId: string,
  followingId: string,
): Promise<'none' | 'pending' | 'accepted'> {
  const { data, error } = await supabase
    .from('follows')
    .select('status')
    .eq('follower_id', followerId)
    .eq('following_id', followingId)
    .maybeSingle();
  if (error) throw error;
  return (data?.status as 'pending' | 'accepted') ?? 'none';
}

export async function followUser(followerId: string, target: Profile): Promise<'pending' | 'accepted'> {
  const status = target.is_private ? 'pending' : 'accepted';
  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: followerId, following_id: target.id, status });
  if (error) throw error;
  return status;
}

export async function unfollowUser(followerId: string, followingId: string): Promise<void> {
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId);
  if (error) throw error;
}

export async function fetchFollowRequests(userId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('follows')
    .select(`follower:profiles!follows_follower_id_fkey(${AUTHOR_FIELDS})`)
    .eq('following_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map((row: any) => row.follower).filter(Boolean);
}

export async function respondFollowRequest(
  followerId: string,
  followingId: string,
  accept: boolean,
): Promise<void> {
  if (accept) {
    const { error } = await supabase
      .from('follows')
      .update({ status: 'accepted' })
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    if (error) throw error;
  }
}

/* -------------------------------- blocks -------------------------------- */

export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  const { error } = await supabase
    .from('blocks')
    .insert({ blocker_id: blockerId, blocked_id: blockedId });
  if (error) throw error;
  await supabase.from('follows').delete().eq('follower_id', blockerId).eq('following_id', blockedId);
  await supabase.from('follows').delete().eq('follower_id', blockedId).eq('following_id', blockerId);
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId);
  if (error) throw error;
}

export async function fetchBlockedUsers(userId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('blocks')
    .select(`blocked:profiles!blocks_blocked_id_fkey(${AUTHOR_FIELDS})`)
    .eq('blocker_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map((row: any) => row.blocked).filter(Boolean);
}

export async function isBlockedByMe(userId: string, otherId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('blocks')
    .select('id')
    .eq('blocker_id', userId)
    .eq('blocked_id', otherId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

/* --------------------------------- posts --------------------------------- */

async function decoratePosts(posts: Post[], viewerId: string | null): Promise<Post[]> {
  if (posts.length === 0) return posts;
  if (!viewerId) return posts.map((p) => ({ ...p, liked: false, saved: false, is_mine: false }));
  const ids = posts.map((p) => p.id);
  const anonymousIds = posts.filter((p) => p.is_anonymous).map((p) => p.id);
  const [likesRes, savesRes, mineRes] = await Promise.all([
    supabase.from('post_likes').select('post_id').eq('user_id', viewerId).in('post_id', ids),
    supabase.from('saves').select('post_id').eq('user_id', viewerId).in('post_id', ids),
    // An anonymous post carries no author reference, so ownership has to be
    // resolved against the real author_id, which only the author can match.
    anonymousIds.length > 0
      ? supabase.from('posts').select('id').eq('author_id', viewerId).in('id', anonymousIds)
      : Promise.resolve({ data: [] as { id: string }[] }),
  ]);
  const liked = new Set((likesRes.data ?? []).map((r: any) => r.post_id));
  const saved = new Set((savesRes.data ?? []).map((r: any) => r.post_id));
  const mine = new Set((mineRes.data ?? []).map((r: any) => r.id));
  return posts.map((p) => ({
    ...p,
    liked: liked.has(p.id),
    saved: saved.has(p.id),
    is_mine: p.is_anonymous ? mine.has(p.id) : p.author_id === viewerId,
  }));
}

export interface FeedOptions {
  tab: 'for-you' | 'following';
  viewerId: string | null;
  cursor?: string | null;
  limit?: number;
  authorId?: string;
  hashtag?: string;
  search?: string;
}

export async function fetchFeed(options: FeedOptions): Promise<PageResult<Post>> {
  const { tab, viewerId, cursor, limit = 10, authorId, hashtag, search } = options;

  let query = supabase.from('posts').select(POST_SELECT).eq('is_removed', false);

  if (authorId) query = query.eq('author_id', authorId);
  if (hashtag) query = query.ilike('content', `%#${hashtag}%`);
  if (search) query = query.ilike('content', `%${search}%`);

  if (tab === 'following' && viewerId && !authorId) {
    const { data: followingRows } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', viewerId)
      .eq('status', 'accepted')
      .limit(500);
    const ids = (followingRows ?? []).map((r: any) => r.following_id);
    if (ids.length === 0) return { items: [], nextCursor: null };
    query = query.in('author_id', ids);
  }

  if (cursor) query = query.lt('created_at', cursor);

  const { data, error } = await query.order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;

  const items = Array.isArray(data) ? (data as unknown as Post[]) : [];
  const decorated = await decoratePosts(items, viewerId);
  return {
    items: decorated,
    nextCursor: items.length === limit ? items[items.length - 1].created_at : null,
  };
}

export async function fetchPost(postId: string, viewerId: string | null): Promise<Post | null> {
  const { data, error } = await supabase.from('posts').select(POST_SELECT).eq('id', postId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [decorated] = await decoratePosts([data as unknown as Post], viewerId);
  return decorated;
}

export async function fetchLikedPosts(userId: string, viewerId: string | null): Promise<Post[]> {
  const { data, error } = await supabase
    .from('post_likes')
    .select(`post:posts!post_likes_post_id_fkey(${POST_SELECT})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  const posts = (Array.isArray(data) ? data : [])
    .map((row: any) => row.post)
    .filter((p: Post | null) => p && !p.is_removed);
  return decoratePosts(posts as Post[], viewerId);
}

export async function fetchSavedPosts(userId: string, viewerId: string | null): Promise<Post[]> {
  const { data, error } = await supabase
    .from('saves')
    .select(`post:posts!saves_post_id_fkey(${POST_SELECT})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  const posts = (Array.isArray(data) ? data : [])
    .map((row: any) => row.post)
    .filter((p: Post | null) => p && !p.is_removed);
  return decoratePosts(posts as Post[], viewerId);
}

export async function createPost(input: {
  authorId: string;
  content: string;
  mediaUrl?: string | null;
  mediaType: 'image' | 'video' | 'text';
  thumbnailUrl?: string | null;
  thumbnailVersion?: number;
  musicTrackId?: string | null;
  musicStartSeconds?: number;
  musicDurationSeconds?: number;
  musicVolume?: number;
  isAnonymous?: boolean;
}): Promise<void> {
  const { error } = await supabase.from('posts').insert({
    author_id: input.authorId,
    content: input.content,
    is_anonymous: input.isAnonymous ?? false,
    media_url: input.mediaUrl ?? null,
    media_type: input.mediaType,
    thumbnail_url: input.thumbnailUrl ?? null,
    thumbnail_version: input.thumbnailUrl ? (input.thumbnailVersion ?? 2) : 0,
    music_track_id: input.musicTrackId ?? null,
    music_start_seconds: input.musicStartSeconds ?? 0,
    music_duration_seconds: input.musicDurationSeconds ?? 15,
    music_volume: input.musicVolume ?? 1,
  });
  if (error) throw error;
}

export async function updatePostThumbnail(
  postId: string,
  thumbnailUrl: string,
  version = 2,
): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .update({ thumbnail_url: thumbnailUrl, thumbnail_version: version })
    .eq('id', postId);
  if (error) throw error;
}

export async function updatePost(
  postId: string,
  patch: { content?: string; media_url?: string | null; media_type?: 'image' | 'video' | 'text' },
): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', postId);
  if (error) throw error;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

export async function toggleLike(postId: string, userId: string, liked: boolean): Promise<void> {
  if (liked) {
    const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
    if (error) throw error;
  }
}

export async function toggleSave(postId: string, userId: string, saved: boolean): Promise<void> {
  if (saved) {
    const { error } = await supabase.from('saves').delete().eq('post_id', postId).eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('saves').insert({ post_id: postId, user_id: userId });
    if (error) throw error;
  }
}

export async function registerShare(postId: string): Promise<void> {
  await supabase.rpc('increment_share', { p_post_id: postId });
}

/* -------------------------------- comments ------------------------------- */

export async function fetchComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('comments')
    .select(`*, author:profiles!comments_author_id_fkey(${AUTHOR_FIELDS})`)
    .eq('post_id', postId)
    .eq('is_removed', false)
    .order('created_at', { ascending: true })
    .limit(300);
  if (error) throw error;
  const rows = (Array.isArray(data) ? data : []) as Comment[];
  const roots = rows.filter((c) => !c.parent_id);
  return roots.map((root) => ({
    ...root,
    replies: rows.filter((c) => c.parent_id === root.id),
  }));
}

export async function addComment(input: {
  postId: string;
  authorId: string;
  content: string;
  parentId?: string | null;
}): Promise<void> {
  const { error } = await supabase.from('comments').insert({
    post_id: input.postId,
    author_id: input.authorId,
    content: input.content,
    parent_id: input.parentId ?? null,
  });
  if (error) throw error;
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase.from('comments').delete().eq('id', commentId);
  if (error) throw error;
}

/* -------------------------------- stories -------------------------------- */

export async function fetchStoryGroups(viewerId: string): Promise<StoryGroup[]> {
  const { data, error } = await supabase
    .from('stories')
    .select(STORY_SELECT)
    .eq('is_removed', false)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;

  const stories = (Array.isArray(data) ? data : []) as Story[];
  if (stories.length === 0) return [];

  const { data: views } = await supabase
    .from('story_views')
    .select('story_id')
    .eq('viewer_id', viewerId)
    .in('story_id', stories.map((s) => s.id));
  const viewed = new Set((views ?? []).map((v: any) => v.story_id));

  const groups = new Map<string, StoryGroup>();
  for (const story of stories) {
    if (!story.author) continue;
    const existing = groups.get(story.author_id);
    const withView = { ...story, viewed: viewed.has(story.id) };
    if (existing) {
      existing.stories.push(withView);
    } else {
      groups.set(story.author_id, { author: story.author, stories: [withView], allViewed: false });
    }
  }

  const list = Array.from(groups.values());
  list.forEach((g) => {
    g.allViewed = g.stories.every((s) => s.viewed);
  });
  return list.sort((a, b) => {
    if (a.author.id === viewerId) return -1;
    if (b.author.id === viewerId) return 1;
    return Number(a.allViewed) - Number(b.allViewed);
  });
}

export async function createStory(input: {
  authorId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption?: string;
  musicTrackId?: string | null;
  musicStartSeconds?: number;
  musicDurationSeconds?: number;
  musicVolume?: number;
}): Promise<void> {
  const { error } = await supabase.from('stories').insert({
    author_id: input.authorId,
    media_url: input.mediaUrl,
    media_type: input.mediaType,
    caption: input.caption ?? '',
    music_track_id: input.musicTrackId ?? null,
    music_start_seconds: input.musicStartSeconds ?? 0,
    music_duration_seconds: input.musicDurationSeconds ?? 15,
    music_volume: input.musicVolume ?? 1,
  });
  if (error) throw error;
}

export async function deleteStory(storyId: string, mediaUrl?: string | null): Promise<void> {
  const { error } = await supabase.from('stories').delete().eq('id', storyId);
  if (error) throw error;
  if (!mediaUrl) return;

  const marker = '/object/public/';
  const index = mediaUrl.indexOf(marker);
  if (index === -1) return;
  const rest = mediaUrl.slice(index + marker.length);
  const slash = rest.indexOf('/');
  if (slash === -1) return;
  const bucket = rest.slice(0, slash);
  const path = decodeURIComponent(rest.slice(slash + 1).split('?')[0]);
  if (!bucket || !path) return;
  await supabase.storage.from(bucket).remove([path]);
}

export async function markStoryViewed(storyId: string, viewerId: string): Promise<void> {
  await supabase.from('story_views').upsert({ story_id: storyId, viewer_id: viewerId }, { onConflict: 'story_id,viewer_id' });
}

export async function fetchStoryViewers(storyId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('story_views')
    .select(`viewer:profiles!story_views_viewer_id_fkey(${AUTHOR_FIELDS})`)
    .eq('story_id', storyId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (Array.isArray(data) ? data : []).map((row: any) => row.viewer).filter(Boolean);
}

export async function reactToStory(storyId: string, userId: string, emoji: string): Promise<void> {
  const { error } = await supabase
    .from('story_reactions')
    .upsert({ story_id: storyId, user_id: userId, emoji }, { onConflict: 'story_id,user_id' });
  if (error) throw error;
}

/* ------------------------------- messaging ------------------------------- */

export async function fetchConversations(userId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
    .order('last_message_at', { ascending: false })
    .limit(100);
  if (error) throw error;

  const rows = ((Array.isArray(data) ? data : []) as Conversation[]).filter((c) =>
    c.user1_id === userId ? !c.user1_deleted_at : !c.user2_deleted_at,
  );
  if (rows.length === 0) return [];

  const partnerIds = rows.map((c) => (c.user1_id === userId ? c.user2_id : c.user1_id));
  const { data: partners } = await supabase
    .from('profiles')
    .select(`*, college:colleges(name, short_name)`)
    .in('id', partnerIds);
  const partnerMap = new Map((partners ?? []).map((p: any) => [p.id, p as Profile]));

  const { data: lastMessages } = await supabase
    .from('messages')
    .select('conversation_id, content, created_at, sender_id, seen_at')
    .in('conversation_id', rows.map((c) => c.id))
    .order('created_at', { ascending: false })
    .limit(400);

  const lastMap = new Map<string, any>();
  const unreadMap = new Map<string, number>();
  for (const m of lastMessages ?? []) {
    if (!lastMap.has(m.conversation_id)) lastMap.set(m.conversation_id, m);
    if (m.sender_id !== userId && !m.seen_at) {
      unreadMap.set(m.conversation_id, (unreadMap.get(m.conversation_id) ?? 0) + 1);
    }
  }

  return rows.map((c) => {
    const partnerId = c.user1_id === userId ? c.user2_id : c.user1_id;
    return {
      ...c,
      partner: partnerMap.get(partnerId) ?? null,
      last_message: lastMap.get(c.id)?.content ?? null,
      unread_count: unreadMap.get(c.id) ?? 0,
    };
  });
}

export async function fetchConversation(conversationId: string): Promise<Conversation | null> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', conversationId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchMessages(conversationId: string, limit = 100): Promise<Message[]> {
  const [messageResult, hiddenResult] = await Promise.all([
    supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase.from('message_deletions').select('message_id').eq('conversation_id', conversationId),
  ]);
  if (messageResult.error) throw messageResult.error;

  const hidden = new Set(
    (Array.isArray(hiddenResult.data) ? hiddenResult.data : []).map(
      (row) => row.message_id as string,
    ),
  );

  return (Array.isArray(messageResult.data) ? messageResult.data : [])
    .filter((row) => !hidden.has(row.id))
    .reverse();
}

export async function deleteMessages(ids: string[], forEveryone = false): Promise<number> {
  if (ids.length === 0) return 0;
  const { data, error } = await supabase.rpc('delete_messages', {
    p_ids: ids,
    p_for_everyone: forEveryone,
  });
  if (error) throw error;
  return typeof data === 'number' ? data : 0;
}

export async function forwardMessages(ids: string[], conversationIds: string[]): Promise<number> {
  if (ids.length === 0 || conversationIds.length === 0) return 0;
  const { data, error } = await supabase.rpc('forward_messages', {
    p_ids: ids,
    p_conversations: conversationIds,
  });
  if (error) throw error;
  return typeof data === 'number' ? data : 0;
}

export interface ChatAttachmentInput {
  path: string;
  type: ChatAttachmentType;
  name: string;
  size: number;
  mime: string;
  durationMs?: number | null;
  waveform?: number[] | null;
}

export async function uploadChatAttachment(
  conversationId: string,
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
  meta?: { durationMs?: number; waveform?: number[] },
): Promise<ChatAttachmentInput> {
  const dot = file.name.lastIndexOf('.');
  const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
  const ext = dot > 0 ? file.name.slice(dot) : '';
  const path = `${conversationId}/${userId}/${Date.now()}-${toHex(stem)}${ext}`;

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const baseUrl = import.meta.env.VITE_SUPABASE_URL as string;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

  if (token) {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${baseUrl}/storage/v1/object/chat-attachments/${path}`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('apikey', anonKey);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`Upload failed (${xhr.status})`));
      };
      xhr.onerror = () => reject(new Error('Upload failed'));
      xhr.send(file);
    });
  } else {
    const { error } = await supabase.storage.from('chat-attachments').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;
  }

  onProgress?.(100);

  return {
    path,
    type: file.type.startsWith('image/')
      ? 'image'
      : file.type.startsWith('video/')
        ? 'video'
        : file.type.startsWith('audio/')
          ? 'audio'
          : 'document',
    name: file.name,
    size: file.size,
    mime: file.type || 'application/octet-stream',
    durationMs: meta?.durationMs ?? null,
    waveform: meta?.waveform ?? null,
  };
}

export async function getChatAttachmentUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('chat-attachments')
    .createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  content: string,
  replyToId?: string | null,
  attachment?: ChatAttachmentInput | null,
): Promise<void> {
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    content,
    reply_to_id: replyToId ?? null,
    attachment_url: attachment?.path ?? null,
    attachment_type: attachment?.type ?? null,
    attachment_name: attachment?.name ?? null,
    attachment_size: attachment?.size ?? null,
    attachment_mime: attachment?.mime ?? null,
    attachment_duration_ms: attachment?.durationMs ?? null,
    attachment_waveform: attachment?.waveform ?? null,
  });
  if (error) throw error;
}

export async function deleteConversation(conversationId: string, forEveryone = false): Promise<void> {
  const { error } = await supabase.rpc('delete_conversation', {
    p_conversation: conversationId,
    p_for_everyone: forEveryone,
  });
  if (error) throw error;
}

export async function startConversation(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('get_or_create_conversation', { p_other: otherUserId });
  if (error) throw error;
  return data as string;
}

export async function markConversationSeen(conversationId: string): Promise<void> {
  await supabase.rpc('mark_conversation_seen', { p_conversation: conversationId });
}

export async function setTyping(conversationId: string, userId: string): Promise<void> {
  await supabase
    .from('typing_indicators')
    .upsert({ conversation_id: conversationId, user_id: userId, updated_at: new Date().toISOString() }, { onConflict: 'conversation_id,user_id' });
}

export async function clearTyping(conversationId: string, userId: string): Promise<void> {
  await supabase
    .from('typing_indicators')
    .delete()
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
}

export async function touchPresence(): Promise<void> {
  await supabase.rpc('touch_presence');
}

/* ----------------------------- notifications ----------------------------- */

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select(`*, actor:profiles!notifications_actor_id_fkey(${AUTHOR_FIELDS})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  const rows = Array.isArray(data) ? data : [];
  // Collapse duplicates for the same event, keeping the newest row.
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = `${row.type}:${row.actor_id ?? ''}:${row.entity_id ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function markChatNotificationsRead(userId: string, actorId: string): Promise<void> {
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('actor_id', actorId)
    .eq('type', 'message')
    .eq('is_read', false);
}

export async function markNotificationRead(id: string): Promise<void> {
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
}

/* ------------------------------ verification ----------------------------- */

export async function fetchMyVerification(userId: string): Promise<VerificationRequest | null> {
  const { data, error } = await supabase
    .from('verification_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function submitVerification(input: {
  userId: string;
  fullName: string;
  studentId: string;
  reason: string;
  documentUrl?: string | null;
}): Promise<void> {
  const { error } = await supabase.from('verification_requests').insert({
    user_id: input.userId,
    full_name: input.fullName,
    student_id: input.studentId,
    reason: input.reason,
    document_url: input.documentUrl ?? null,
  });
  if (error) throw error;
  await supabase.from('profiles').update({ verification_state: 'pending' }).eq('id', input.userId);
}

/* -------------------------------- reports -------------------------------- */

export async function submitReport(input: {
  reporterId: string;
  targetType: 'user' | 'post' | 'story' | 'comment' | 'message';
  targetId: string;
  targetLabel: string;
  reason: string;
  details?: string;
}): Promise<void> {
  const { error } = await supabase.from('reports').insert({
    reporter_id: input.reporterId,
    target_type: input.targetType,
    target_id: input.targetId,
    target_label: input.targetLabel,
    reason: input.reason,
    details: input.details ?? '',
  });
  if (error) throw error;
}

/* ----------------------------- announcements ----------------------------- */

export async function fetchAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select(`*, college:colleges(name)`)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

/* -------------------------------- settings ------------------------------- */

export async function fetchPlatformSettings(): Promise<PlatformSettings | null> {
  const { data, error } = await supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  return data;
}

/* --------------------------------- admin --------------------------------- */

export async function adminStats(): Promise<AdminStats | null> {
  const { data, error } = await supabase.rpc('admin_stats');
  if (error) throw error;
  return data as AdminStats;
}

export async function adminTimeseries(days: number): Promise<TimeseriesPoint[]> {
  const { data, error } = await supabase.rpc('admin_timeseries', { p_days: days });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminCollegeDistribution(): Promise<CollegeDistribution[]> {
  const { data, error } = await supabase.rpc('admin_college_distribution');
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminActivityBreakdown(): Promise<ActivityBreakdown | null> {
  const { data, error } = await supabase.rpc('admin_activity_breakdown');
  if (error) throw error;
  return data as ActivityBreakdown;
}

export interface AdminUserQuery {
  search?: string;
  collegeId?: string;
  verified?: 'all' | 'verified' | 'unverified';
  status?: 'all' | 'active' | 'suspended' | 'blocked';
  page: number;
  pageSize: number;
  sort?: 'newest' | 'oldest' | 'username';
}

export async function adminFetchUsers(query: AdminUserQuery): Promise<{ items: Profile[]; total: number }> {
  const from = (query.page - 1) * query.pageSize;
  const to = from + query.pageSize - 1;

  let builder = supabase
    .from('profiles')
    .select(`*, college:colleges(name, short_name)`, { count: 'exact' })
    .eq('role', 'user');

  if (query.search?.trim()) {
    const term = query.search.trim();
    builder = builder.or(`username.ilike.%${term}%,email.ilike.%${term}%`);
  }
  if (query.collegeId && query.collegeId !== 'all') builder = builder.eq('college_id', query.collegeId);
  if (query.verified === 'verified') builder = builder.eq('is_verified', true);
  if (query.verified === 'unverified') builder = builder.eq('is_verified', false);
  if (query.status && query.status !== 'all') builder = builder.eq('account_status', query.status);

  const sort = query.sort ?? 'newest';
  builder =
    sort === 'username'
      ? builder.order('username', { ascending: true })
      : builder.order('created_at', { ascending: sort === 'oldest' });

  const { data, error, count } = await builder.range(from, to);
  if (error) throw error;
  return { items: Array.isArray(data) ? data : [], total: count ?? 0 };
}

export async function adminUpdateUser(
  userId: string,
  patch: Partial<Pick<Profile, 'username' | 'email' | 'bio' | 'college_id' | 'is_verified' | 'is_private'>>,
): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

export async function adminSetUserStatus(
  userId: string,
  status: 'active' | 'suspended' | 'blocked',
  reason: string,
): Promise<void> {
  const { error } = await supabase.rpc('set_user_status', {
    p_user_id: userId,
    p_status: status,
    p_reason: reason,
  });
  if (error) throw error;
}

export async function adminDeleteUser(userId: string, username: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke('admin-delete-user', {
    body: { user_id: userId, username },
  });
  if (error) {
    const message = await error.context?.text?.();
    throw new Error(message || error.message);
  }
  if (data?.error) throw new Error(data.error);
}

export async function adminCreateCollege(input: {
  name: string;
  short_name?: string;
  region?: string;
}): Promise<void> {
  const { error } = await supabase.from('colleges').insert({
    name: input.name.trim(),
    short_name: input.short_name?.trim() || null,
    region: input.region?.trim() || null,
  });
  if (error) throw error;
}

export async function adminUpdateCollege(
  id: string,
  patch: Partial<Pick<College, 'name' | 'short_name' | 'region' | 'is_active'>>,
): Promise<void> {
  const { error } = await supabase.from('colleges').update(patch).eq('id', id);
  if (error) throw error;
}

export async function adminDeleteCollege(id: string): Promise<void> {
  const { error } = await supabase.from('colleges').delete().eq('id', id);
  if (error) throw error;
}

export async function adminCollegeStudentCounts(): Promise<Record<string, number>> {
  const { data, error } = await supabase.from('profiles').select('college_id').limit(5000);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    const key = (row as any).college_id;
    if (!key) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export async function adminFetchPosts(params: {
  search?: string;
  mediaType?: 'all' | 'image' | 'video' | 'text';
  page: number;
  pageSize: number;
}): Promise<{ items: Post[]; total: number }> {
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  let builder = supabase.from('posts').select(ADMIN_POST_SELECT, { count: 'exact' });
  if (params.search?.trim()) builder = builder.ilike('content', `%${params.search.trim()}%`);
  if (params.mediaType && params.mediaType !== 'all') builder = builder.eq('media_type', params.mediaType);
  const { data, error, count } = await builder
    .order('created_at', { ascending: false })
    .range(from, to);
  if (error) throw error;
  return { items: Array.isArray(data) ? (data as Post[]) : [], total: count ?? 0 };
}

export async function adminRemovePost(postId: string, reason: string): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .update({ is_removed: true, removed_reason: reason })
    .eq('id', postId);
  if (error) throw error;
}

export async function adminRestorePost(postId: string): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .update({ is_removed: false, removed_reason: null })
    .eq('id', postId);
  if (error) throw error;
}

export async function adminFetchStories(): Promise<Story[]> {
  const { data, error } = await supabase
    .from('stories')
    .select(STORY_SELECT)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminRemoveStory(storyId: string): Promise<void> {
  const { error } = await supabase.from('stories').update({ is_removed: true }).eq('id', storyId);
  if (error) throw error;
}

export async function adminFetchComments(search?: string): Promise<Comment[]> {
  let builder = supabase
    .from('comments')
    .select(`*, author:profiles!comments_author_id_fkey(${AUTHOR_FIELDS})`)
    .order('created_at', { ascending: false })
    .limit(100);
  if (search?.trim()) builder = builder.ilike('content', `%${search.trim()}%`);
  const { data, error } = await builder;
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminRemoveComment(commentId: string): Promise<void> {
  const { error } = await supabase.from('comments').update({ is_removed: true }).eq('id', commentId);
  if (error) throw error;
}

export async function adminFetchVerifications(): Promise<VerificationRequest[]> {
  const { data, error } = await supabase
    .from('verification_requests')
    .select(`*, user:profiles!verification_requests_user_id_fkey(${AUTHOR_FIELDS})`)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminReviewVerification(
  requestId: string,
  approve: boolean,
  reason: string,
): Promise<void> {
  const { error } = await supabase.rpc('review_verification', {
    p_request_id: requestId,
    p_approve: approve,
    p_reason: reason,
  });
  if (error) throw error;
}

export async function adminFetchReports(): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports')
    .select(`*, reporter:profiles!reports_reporter_id_fkey(${AUTHOR_FIELDS})`)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminUpdateReport(
  reportId: string,
  status: ReportStatus,
  note: string,
): Promise<void> {
  const { error } = await supabase
    .from('reports')
    .update({
      status,
      resolution_note: note || null,
      resolved_at: status === 'resolved' || status === 'rejected' ? new Date().toISOString() : null,
    })
    .eq('id', reportId);
  if (error) throw error;
}

export async function adminFetchAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select(`*, college:colleges(name)`)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminPublishAnnouncement(input: {
  title: string;
  content: string;
  collegeId: string | null;
  status: 'draft' | 'published';
}): Promise<void> {
  const { error } = await supabase.rpc('publish_announcement', {
    p_title: input.title,
    p_content: input.content,
    p_college_id: input.collegeId,
    p_status: input.status,
  });
  if (error) throw error;
}

export async function adminUpdateAnnouncement(
  id: string,
  patch: Partial<Pick<Announcement, 'title' | 'content' | 'target_college_id' | 'status'>>,
): Promise<void> {
  const { error } = await supabase.from('announcements').update(patch).eq('id', id);
  if (error) throw error;
}

export async function adminDeleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) throw error;
}

export async function adminFetchLogs(): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminLog(
  action: string,
  targetType: string,
  targetId: string,
  details: string,
): Promise<void> {
  await supabase.rpc('log_activity', {
    p_action: action,
    p_target_type: targetType,
    p_target_id: targetId,
    p_details: details,
  });
}

export async function adminUpdateSettings(patch: Partial<PlatformSettings>): Promise<void> {
  const { error } = await supabase
    .from('platform_settings')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', 1);
  if (error) throw error;
}

export async function adminMessagingStats(): Promise<{
  conversations: number;
  messages: number;
  activeToday: number;
  avgPerConversation: number;
}> {
  const [convRes, msgRes, todayRes] = await Promise.all([
    supabase.from('conversations').select('id', { count: 'exact', head: true }),
    supabase.from('messages').select('id', { count: 'exact', head: true }),
    supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .gt('created_at', new Date(Date.now() - 86_400_000).toISOString()),
  ]);
  const conversations = convRes.count ?? 0;
  const messages = msgRes.count ?? 0;
  return {
    conversations,
    messages,
    activeToday: todayRes.count ?? 0,
    avgPerConversation: conversations > 0 ? Math.round((messages / conversations) * 10) / 10 : 0,
  };
}

export async function adminFetchConversations(): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .order('last_message_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  const rows = (Array.isArray(data) ? data : []) as Conversation[];
  if (rows.length === 0) return [];

  const ids = Array.from(new Set(rows.flatMap((c) => [c.user1_id, c.user2_id])));
  const { data: people } = await supabase.from('profiles').select('id, username, avatar_url, is_verified').in('id', ids);
  const map = new Map((people ?? []).map((p: any) => [p.id, p as Profile]));

  return rows.map((c) => ({
    ...c,
    partner: map.get(c.user2_id) ?? null,
    last_message: map.get(c.user1_id)?.username ?? null,
  }));
}

export async function adminFetchConversationMessages(conversationId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

/* ----------------------------- music catalogue ----------------------------- */

export async function fetchMusicTracks(search = '', genre = ''): Promise<MusicTrack[]> {
  let query = supabase
    .from('music_tracks')
    .select('*')
    .eq('is_active', true)
    .eq('is_user_upload', false)
    .order('title');
  const term = search.trim();
  if (term) {
    query = query.or(`title.ilike.%${term}%,artist.ilike.%${term}%`);
  }
  if (genre.trim()) {
    query = query.eq('genre', genre.trim());
  }
  const { data, error } = await query.limit(50);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function fetchMusicGenres(): Promise<string[]> {
  const { data, error } = await supabase
    .from('music_tracks')
    .select('genre')
    .eq('is_active', true)
    .eq('is_user_upload', false);
  if (error) throw error;
  const rows = Array.isArray(data) ? data : [];
  return Array.from(new Set(rows.map((row) => row.genre).filter(Boolean))).sort();
}

export async function uploadUserMusic(
  userId: string,
  file: File,
  meta: { title: string; artist: string; durationSeconds: number },
): Promise<MusicTrack> {
  const audioUrl = await uploadMedia('music', userId, file);
  const { data, error } = await supabase
    .from('music_tracks')
    .insert({
      title: meta.title,
      artist: meta.artist,
      audio_url: audioUrl,
      duration_seconds: Math.max(1, Math.round(meta.durationSeconds)),
      genre: 'From device',
      license: 'User-provided audio',
      is_active: true,
      is_user_upload: true,
      owner_id: userId,
      file_size: file.size,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as MusicTrack;
}

/* ------------------------------ video views ------------------------------- */

export async function recordVideoView(postId: string): Promise<void> {
  const { error } = await supabase.rpc('record_video_view', { p_post_id: postId });
  if (error) throw error;
}

export async function fetchVideoViewers(
  postId: string,
  limit = 30,
  offset = 0,
): Promise<VideoViewer[]> {
  const { data, error } = await supabase.rpc('fetch_video_viewers', {
    p_post_id: postId,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;
  return Array.isArray(data) ? (data as VideoViewer[]) : [];
}

/* ----------------------------- advertisements ----------------------------- */

export async function fetchActiveAds(placement: AdPlacement): Promise<Advertisement[]> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('advertisements')
    .select('*')
    .eq('placement', placement)
    .eq('status', 'active')
    .lte('start_date', now)
    .gte('end_date', now)
    .order('created_at', { ascending: false })
    .limit(5);
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function recordAdImpression(adId: string): Promise<void> {
  await supabase.rpc('record_ad_impression', { p_ad_id: adId });
}

export async function recordAdClick(adId: string): Promise<void> {
  await supabase.rpc('record_ad_click', { p_ad_id: adId });
}

export async function adminFetchAds(): Promise<Advertisement[]> {
  const { data, error } = await supabase
    .from('advertisements')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

export async function adminSaveAd(input: {
  id?: string;
  title: string;
  sponsor_name: string;
  description: string;
  media_url: string | null;
  media_type: 'image' | 'video';
  link_url: string | null;
  placement: AdPlacement;
  start_date: string;
  end_date: string;
  status: 'draft' | 'scheduled' | 'active' | 'paused' | 'expired';
}): Promise<void> {
  const payload = {
    title: input.title,
    sponsor_name: input.sponsor_name,
    description: input.description,
    media_url: input.media_url,
    media_type: input.media_type,
    link_url: input.link_url,
    placement: input.placement,
    start_date: input.start_date,
    end_date: input.end_date,
    status: input.status,
    updated_at: new Date().toISOString(),
  };

  if (input.id) {
    const { error } = await supabase.from('advertisements').update(payload).eq('id', input.id);
    if (error) throw error;
    return;
  }

  const { error } = await supabase.from('advertisements').insert(payload);
  if (error) throw error;
}

export async function adminDeleteAd(id: string): Promise<void> {
  const { error } = await supabase.from('advertisements').delete().eq('id', id);
  if (error) throw error;
}

/* ----------------------------- notification prefs ----------------------------- */

export async function updateNotificationPrefs(
  userId: string,
  prefs: Partial<
    Pick<
      Profile,
      'notify_likes' | 'notify_comments' | 'notify_follows' | 'notify_messages' | 'notify_announcements'
    >
  >,
): Promise<void> {
  const { error } = await supabase.from('profiles').update(prefs).eq('id', userId);
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* UN Competition                                                      */
/* ------------------------------------------------------------------ */

const COMPETITION_SELECT = '*, category:competition_categories(*), competition_entries(count)';
const COMPETITION_ENTRY_SELECT = `*, author:profiles!competition_entries_user_id_fkey(${AUTHOR_FIELDS})`;

type CompetitionRow = Competition & { competition_entries?: { count: number }[] };

function mapCompetition(row: CompetitionRow): Competition {
  const { competition_entries, ...rest } = row;
  return { ...rest, entry_count: competition_entries?.[0]?.count ?? 0 };
}

export async function fetchCompetitionCategories(): Promise<CompetitionCategory[]> {
  const { data, error } = await supabase
    .from('competition_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as CompetitionCategory[];
}

export async function fetchCompetitions(): Promise<Competition[]> {
  const { data, error } = await supabase
    .from('competitions')
    .select(COMPETITION_SELECT)
    .neq('status', 'draft')
    .order('start_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as CompetitionRow[]).map(mapCompetition);
}

export async function fetchCompetition(id: string): Promise<Competition | null> {
  const { data, error } = await supabase
    .from('competitions')
    .select(COMPETITION_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapCompetition(data as CompetitionRow) : null;
}

export async function fetchCompetitionEntries(
  competitionId: string,
  viewerId: string | null,
): Promise<CompetitionEntry[]> {
  const { data, error } = await supabase
    .from('competition_entries')
    .select(COMPETITION_ENTRY_SELECT)
    .eq('competition_id', competitionId)
    .eq('status', 'approved')
    .eq('is_removed', false)
    .order('like_count', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as CompetitionEntry[];
  if (!viewerId || rows.length === 0) return rows;

  const { data: likes } = await supabase
    .from('competition_entry_likes')
    .select('entry_id')
    .eq('user_id', viewerId)
    .in(
      'entry_id',
      rows.map((row) => row.id),
    );
  const liked = new Set((likes ?? []).map((row) => row.entry_id as string));
  return rows.map((row) => ({ ...row, liked: liked.has(row.id) }));
}

export async function fetchCompetitionEntry(
  entryId: string,
  viewerId: string | null,
): Promise<CompetitionEntry | null> {
  const { data, error } = await supabase
    .from('competition_entries')
    .select(`${COMPETITION_ENTRY_SELECT}, competition:competitions(id, title, status, start_at, end_at)`)
    .eq('id', entryId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const entry = data as CompetitionEntry;
  if (!viewerId) return entry;
  const { data: like } = await supabase
    .from('competition_entry_likes')
    .select('id')
    .eq('entry_id', entryId)
    .eq('user_id', viewerId)
    .maybeSingle();
  return { ...entry, liked: Boolean(like) };
}

export async function fetchMyCompetitionEntries(userId: string): Promise<CompetitionEntry[]> {
  const { data, error } = await supabase
    .from('competition_entries')
    .select('*, competition:competitions(id, title, status, start_at, end_at)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CompetitionEntry[];
}

export async function submitCompetitionEntry(input: {
  competitionId: string;
  userId: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  thumbnailUrl?: string | null;
  caption: string;
  description: string;
}): Promise<CompetitionEntry> {
  const { data, error } = await supabase
    .from('competition_entries')
    .insert({
      competition_id: input.competitionId,
      user_id: input.userId,
      media_type: input.mediaType,
      media_url: input.mediaUrl,
      thumbnail_url: input.thumbnailUrl ?? null,
      caption: input.caption,
      description: input.description,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as CompetitionEntry;
}

export async function toggleCompetitionEntryLike(
  entryId: string,
): Promise<{ liked: boolean; likeCount: number }> {
  const { data, error } = await supabase.rpc('toggle_competition_entry_like', {
    p_entry_id: entryId,
  });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as
    | { liked: boolean; like_count: number }
    | null;
  return { liked: Boolean(row?.liked), likeCount: Number(row?.like_count ?? 0) };
}

export async function fetchCompetitionLeaderboard(
  competitionId: string,
): Promise<CompetitionLeaderboardRow[]> {
  const { data, error } = await supabase.rpc('competition_leaderboard', {
    p_competition_id: competitionId,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as CompetitionLeaderboardRow[];
}

export async function reportCompetitionEntry(input: {
  entryId: string;
  reporterId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const { error } = await supabase.from('competition_entry_reports').insert({
    entry_id: input.entryId,
    reporter_id: input.reporterId,
    reason: input.reason,
    details: input.details,
  });
  if (error) throw new Error(error.message);
}

export async function adminFetchCompetitions(): Promise<Competition[]> {
  const { data, error } = await supabase
    .from('competitions')
    .select(COMPETITION_SELECT)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as CompetitionRow[]).map(mapCompetition);
}

export async function adminSaveCompetition(input: {
  id?: string;
  title: string;
  description: string;
  rules: string;
  coverImageUrl: string | null;
  categoryId: string | null;
  startAt: string;
  endAt: string;
  status: CompetitionStatus;
  isFeatured: boolean;
  allowMultipleEntries: boolean;
  participationOpen: boolean;
}): Promise<void> {
  const payload = {
    title: input.title,
    description: input.description,
    rules: input.rules,
    cover_image_url: input.coverImageUrl,
    category_id: input.categoryId,
    start_at: input.startAt,
    end_at: input.endAt,
    status: input.status,
    is_featured: input.isFeatured,
    allow_multiple_entries: input.allowMultipleEntries,
    participation_open: input.participationOpen,
  };
  const { error } = input.id
    ? await supabase.from('competitions').update(payload).eq('id', input.id)
    : await supabase.from('competitions').insert(payload);
  if (error) throw new Error(error.message);
}

export async function adminDeleteCompetition(id: string): Promise<void> {
  const { error } = await supabase.from('competitions').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminFetchCompetitionEntries(
  competitionId?: string,
): Promise<CompetitionEntry[]> {
  let query = supabase
    .from('competition_entries')
    .select(`${COMPETITION_ENTRY_SELECT}, competition:competitions(id, title, status, start_at, end_at)`)
    .order('created_at', { ascending: false });
  if (competitionId) query = query.eq('competition_id', competitionId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as CompetitionEntry[];
}

export async function adminReviewCompetitionEntry(
  entryId: string,
  status: 'approved' | 'rejected',
  reason: string | null,
): Promise<void> {
  const { error } = await supabase
    .from('competition_entries')
    .update({ status, rejection_reason: reason })
    .eq('id', entryId);
  if (error) throw new Error(error.message);
}

export async function adminRemoveCompetitionEntry(entryId: string): Promise<void> {
  const { error } = await supabase
    .from('competition_entries')
    .update({ is_removed: true })
    .eq('id', entryId);
  if (error) throw new Error(error.message);
}

export async function adminPublishCompetitionWinners(
  competitionId: string,
  entryIds: string[],
): Promise<void> {
  const { error } = await supabase
    .from('competitions')
    .update({ winner_entry_ids: entryIds, winners_published: true, status: 'closed' })
    .eq('id', competitionId);
  if (error) throw new Error(error.message);
}

export async function adminSaveCompetitionCategory(input: {
  id?: string;
  name: string;
  isActive: boolean;
}): Promise<void> {
  const slug = input.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const payload = { name: input.name.trim(), slug, is_active: input.isActive };
  const { error } = input.id
    ? await supabase.from('competition_categories').update(payload).eq('id', input.id)
    : await supabase.from('competition_categories').insert(payload);
  if (error) throw new Error(error.message);
}

export async function adminFetchCompetitionReports(): Promise<CompetitionEntryReport[]> {
  const { data, error } = await supabase
    .from('competition_entry_reports')
    .select(
      `*, reporter:profiles!competition_entry_reports_reporter_id_fkey(id, username, avatar_url), entry:competition_entries(id, caption, media_url, media_type, competition_id)`,
    )
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CompetitionEntryReport[];
}

export async function adminResolveCompetitionReport(
  id: string,
  status: 'under_review' | 'resolved' | 'rejected',
): Promise<void> {
  const { error } = await supabase
    .from('competition_entry_reports')
    .update({ status })
    .eq('id', id);
  if (error) throw new Error(error.message);
}
