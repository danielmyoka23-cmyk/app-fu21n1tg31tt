import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Compass, ImagePlus, Loader2, Music2, PenSquare, Plus, Users, Video, X } from 'lucide-react';import { AppShell } from '@/components/layout/AppShell';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MusicPicker, type MusicSelection } from '@/components/feed/MusicPicker';
import { pauseAllVideos } from '@/components/feed/VideoPlayer';
import { resumeFeedPlayback, suspendFeedPlayback } from '@/lib/audioController';
import { pauseAllAudio } from '@/lib/audioState';
import { CommentsSheet } from '@/components/feed/CommentsSheet';
import { PostCard } from '@/components/feed/PostCard';
import { SponsoredCard } from '@/components/feed/SponsoredCard';
import { StoriesTray } from '@/components/feed/StoriesTray';
import { StoryViewer } from '@/components/feed/StoryViewer';
import { EmptyState } from '@/components/common/EmptyState';
import { SkeletonCard } from '@/components/common/Loading';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { createStory, fetchActiveAds, fetchFeed, fetchPost, fetchStoryGroups, uploadMedia } from '@/services/api';
import type { Advertisement, Post, StoryGroup } from '@/types/types';
import { toast } from 'sonner';

type FeedTab = 'for-you' | 'following';

export default function HomePage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [tab, setTab] = useState<FeedTab>('for-you');
  const [posts, setPosts] = useState<Post[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;
    fetchActiveAds('home_feed')
      .then((rows) => {
        if (active) setAds(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      pauseAllVideos();
      pauseAllAudio();
    };
  }, []);

  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const [commentsPost, setCommentsPost] = useState<Post | null>(null);

  const [storyOpen, setStoryOpen] = useState(false);
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyPreview, setStoryPreview] = useState<string | null>(null);
  const [storyCaption, setStoryCaption] = useState('');
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyMusic, setStoryMusic] = useState<MusicSelection | null>(null);
  const [storyMusicOpen, setStoryMusicOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // Story creation is launched from the profile page; this picks up that intent
  // and reuses the existing composer instead of duplicating it.
  useEffect(() => {
    if (searchParams.get('story') !== '1') return;
    setStoryOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('story');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const storyImageInput = useRef<HTMLInputElement>(null);
  const storyVideoInput = useRef<HTMLInputElement>(null);

  // The composer owns the screen while open, so feed audio must not keep playing.
  useEffect(() => {
    if (!storyOpen) return;
    suspendFeedPlayback();
    return () => resumeFeedPlayback();
  }, [storyOpen]);

  const loadFeed = useCallback(
    async (nextTab: FeedTab, mode: 'replace' | 'more', nextCursor: string | null) => {
      if (!profile) return;
      if (mode === 'replace') setLoading(true);
      else setLoadingMore(true);
      try {
        const page = await fetchFeed({
          tab: nextTab,
          viewerId: profile.id,
          cursor: mode === 'more' ? nextCursor : null,
          limit: 10,
        });
        setPosts((prev) => (mode === 'more' ? [...prev, ...page.items] : page.items));
        setCursor(page.nextCursor);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not load the feed');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [profile?.id],
  );

  const loadStories = useCallback(async () => {
    if (!profile) return;
    setGroupsLoading(true);
    try {
      setGroups(await fetchStoryGroups(profile.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load stories');
    } finally {
      setGroupsLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    if (!profile) return;
    setPosts([]);
    setCursor(null);
    loadFeed(tab, 'replace', null);
  }, [tab, profile?.id, loadFeed]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  useEffect(() => {
    if (!profile || tab !== 'for-you') return;
    const channel = supabase
      .channel('home-feed-posts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async (payload) => {
        const row = payload.new as { id?: string } | null;
        if (!row?.id) return;
        try {
          const fresh = await fetchPost(row.id, profile.id);
          if (!fresh || fresh.is_removed) return;
          setPosts((prev) => (prev.some((item) => item.id === fresh.id) ? prev : [fresh, ...prev]));
        } catch {
          /* realtime refresh is best-effort */
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, tab]);

  const handlePostChanged = (next: Post) => {
    setPosts((prev) =>
      next.is_removed ? prev.filter((item) => item.id !== next.id) : prev.map((item) => (item.id === next.id ? next : item)),
    );
    setCommentsPost((prev) => {
      if (!prev || prev.id !== next.id) return prev;
      return next.is_removed ? null : next;
    });
  };

  const handleCommentCount = (count: number) => {
    if (!commentsPost) return;
    const id = commentsPost.id;
    setPosts((prev) => prev.map((item) => (item.id === id ? { ...item, comment_count: count } : item)));
    setCommentsPost((prev) => (prev ? { ...prev, comment_count: count } : prev));
  };

  const pickStoryFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      toast.error('Choose an image or a video for your story');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Stories must be 50MB or smaller');
      return;
    }
    setStoryFile(file);
    setStoryPreview(URL.createObjectURL(file));
  };

  const closeStoryDialog = () => {
    setStoryOpen(false);
    setStoryFile(null);
    setStoryPreview(null);
    setStoryCaption('');
    setStoryMusic(null);
  };

  const publishStory = async () => {
    if (!profile) return;
    if (!storyFile) {
      toast.error('Choose a photo or video first');
      return;
    }
    setStoryBusy(true);
    try {
      const mediaUrl = await uploadMedia('stories', profile.id, storyFile);
      await createStory({
        authorId: profile.id,
        mediaUrl,
        mediaType: storyFile.type.startsWith('video/') ? 'video' : 'image',
        caption: storyCaption.trim(),
        musicTrackId: storyMusic?.track.id ?? null,
        musicStartSeconds: storyMusic?.start ?? 0,
        musicDurationSeconds: storyMusic?.duration ?? 15,
        musicVolume: storyMusic?.volume ?? 1,
      });
      toast.success('Story shared for the next 24 hours');
      closeStoryDialog();
      await loadStories();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not publish your story');
    } finally {
      setStoryBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="sticky top-[calc(3.5rem_+_env(safe-area-inset-top))] z-20 md:top-0">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-2.5">
          <span className="hidden shrink-0 font-serif text-base font-bold tracking-tight text-foreground md:block">
            MY CHUO
          </span>
          <Tabs value={tab} onValueChange={(value) => setTab(value as FeedTab)} className="min-w-0 flex-1">
            <TabsList className="flex h-auto w-full items-center justify-start gap-6 bg-transparent p-0">
              <TabsTrigger value="for-you" className="relative h-11 shrink-0 rounded-none border-0 bg-transparent px-0 text-sm font-semibold text-muted-foreground shadow-none transition-colors [text-shadow:0_1px_2px_rgb(0_0_0_/_0.25)] after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-transparent hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:after:bg-foreground">
                For You
              </TabsTrigger>
              <TabsTrigger value="following" className="relative h-11 shrink-0 rounded-none border-0 bg-transparent px-0 text-sm font-semibold text-muted-foreground shadow-none transition-colors [text-shadow:0_1px_2px_rgb(0_0_0_/_0.25)] after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-transparent hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none data-[state=active]:after:bg-foreground">
                Following
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Button
            variant="ghost"
            size="icon"
            className="hidden shrink-0 md:inline-flex"
            onClick={() => navigate('/create?intent=post')}
            aria-label="Create a post"
          >
            <PenSquare className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {groupsLoading ? (
        <div className="border-b border-border bg-card px-3 py-1.5">
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
            {[0, 1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-[68px] w-[68px] shrink-0 animate-pulse rounded-full bg-muted"
              />
            ))}
          </div>
        </div>
      ) : (
        <StoriesTray
          groups={groups}
          onOpen={(index) => {
            setViewerIndex(index);
            setViewerOpen(true);
          }}
        />
      )}

      <div className="mx-auto w-full max-w-2xl px-2 py-3">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <SkeletonCard key={item} />
            ))}
          </div>
        ) : posts.length === 0 ? (
          tab === 'following' ? (
            <EmptyState
              icon={Users}
              title="Your following feed is empty"
              description="Follow classmates, student creators and campus pages to see their posts here."
              action={
                <Button asChild>
                  <Link to="/search">Find students to follow</Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Compass}
              title="The campus feed is quiet"
              description="Be the first to share something with students across Tanzania."
              action={<Button onClick={() => navigate('/create?intent=post')}>Create a post</Button>}
            />
          )
        ) : (
          <div className="space-y-3">
            {posts.map((post, index) => (
              <div key={post.id} className="space-y-3">
                <PostCard
                  post={post}
                  viewerPosts={posts}
                  onChanged={handlePostChanged}
                  onOpenComments={(next) => setCommentsPost(next)}
                />
                {ads.length > 0 && (index === 1 || (index > 1 && (index - 1) % 6 === 0)) ? (
                  <SponsoredCard ad={ads[Math.floor((index - 1) / 6) % ads.length]} />
                ) : null}
              </div>
            ))}
            {cursor ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => loadFeed(tab, 'more', cursor)}
                disabled={loadingMore}
              >
                {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Load more posts'}
              </Button>
            ) : (
              <p className="ed-meta py-4 text-center">You are all caught up</p>
            )}
          </div>
        )}
      </div>

      <Button
        className="fixed bottom-6 right-6 z-30 hidden gap-2 shadow-lg md:inline-flex"
        onClick={() => navigate('/create?intent=post')}
      >
        <Plus className="h-4 w-4" /> Create post
      </Button>

      <CommentsSheet
        post={commentsPost}
        open={Boolean(commentsPost)}
        onOpenChange={(open) => {
          if (!open) setCommentsPost(null);
        }}
        onCountChange={handleCommentCount}
      />

      <StoryViewer
        groups={groups}
        startIndex={viewerIndex}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        onChanged={loadStories}
      />

      <Dialog
        open={storyOpen}
        onOpenChange={(open) => {
          if (!open) closeStoryDialog();
          else setStoryOpen(true);
        }}
      >
        <DialogContent className="flex max-h-[90dvh] w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] flex-col gap-3 overflow-hidden p-4 md:max-w-md md:p-6">
          <DialogHeader className="shrink-0 pr-8">
            <DialogTitle>Add to your story</DialogTitle>
            <DialogDescription>Stories disappear from your campus after 24 hours.</DialogDescription>
          </DialogHeader>

          <input
            ref={storyImageInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              pickStoryFile(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />
          <input
            ref={storyVideoInput}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(event) => {
              pickStoryFile(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
            {storyPreview ? (
              <div className="w-full overflow-hidden rounded-lg border border-border bg-muted">
                <div className="relative flex max-h-[42vh] min-h-[160px] w-full items-center justify-center bg-black">
                  {storyFile?.type.startsWith('video/') ? (
                    <video
                      src={storyPreview}
                      controls
                      playsInline
                      className="max-h-[42vh] w-full object-contain"
                    />
                  ) : (
                    <img decoding="async"
                      src={storyPreview}
                      alt="Story preview"
                      className="max-h-[42vh] w-full object-contain"
                    />
                  )}
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute right-2 top-2 z-10"
                    onClick={() => {
                      setStoryFile(null);
                      setStoryPreview(null);
                    }}
                    aria-label="Remove story media"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border bg-muted px-4 py-6 text-center">
                <ImagePlus className="mx-auto h-6 w-6 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium text-foreground">Add to your story</p>
                <p className="text-xs text-muted-foreground">Images and videos up to 50MB</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button type="button" variant="secondary" className="gap-1.5" onClick={() => storyImageInput.current?.click()}>
                    <ImagePlus className="h-4 w-4" />
                    Photo
                  </Button>
                  <Button type="button" variant="secondary" className="gap-1.5" onClick={() => storyVideoInput.current?.click()}>
                    <Video className="h-4 w-4" />
                    Video
                  </Button>
                </div>
              </div>
            )}

            <Textarea
              value={storyCaption}
              onChange={(event) => setStoryCaption(event.target.value)}
              placeholder="Add a caption (optional)"
              rows={2}
              maxLength={200}
              className="w-full"
            />

            {storyPreview ? (
              storyMusic ? (
                <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-muted px-3 py-2">
                  <Music2 className="h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {storyMusic.track.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {storyMusic.track.artist} · {storyMusic.start}s–
                      {storyMusic.start + storyMusic.duration}s
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setStoryMusicOpen(true)}>
                      Change
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove story music"
                      onClick={() => setStoryMusic(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => setStoryMusicOpen(true)}
                >
                  <Music2 className="h-4 w-4" />
                  Add Music
                </Button>
              )
            ) : null}
          </div>

          <DialogFooter className="shrink-0 gap-2">
            <Button variant="outline" className="w-full sm:w-auto" onClick={closeStoryDialog}>
              Cancel
            </Button>
            <Button
              className="w-full sm:w-auto"
              onClick={publishStory}
              disabled={storyBusy || !storyFile}
            >
              {storyBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Share story'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MusicPicker
        open={storyMusicOpen}
        onOpenChange={setStoryMusicOpen}
        onSelect={setStoryMusic}
        context="story"
      />
    </AppShell>
  );
}
