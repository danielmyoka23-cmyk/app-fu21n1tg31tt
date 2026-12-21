import { useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Clapperboard, ImagePlus, Loader2, Music2, Plus, Trash2, Video, X } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { StoryViewer } from '@/components/feed/StoryViewer';
import { MusicPicker, type MusicSelection } from '@/components/feed/MusicPicker';
import { MusicPlayer } from '@/components/feed/MusicPlayer';
import { EmptyState } from '@/components/common/EmptyState';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { useAuth } from '@/contexts/AuthContext';
import { createStory, deleteStory, fetchStoryGroups, uploadMedia } from '@/services/api';
import type { StoryGroup } from '@/types/types';
import { hoursLeft } from '@/lib/format';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function StoriesPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [music, setMusic] = useState<MusicSelection | null>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmStory, setConfirmStory] = useState<{ id: string; mediaUrl: string } | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      setGroups(await fetchStoryGroups(profile.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load stories');
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const pickFile = (next: File | null) => {
    if (!next) return;
    if (!next.type.startsWith('image/') && !next.type.startsWith('video/')) {
      toast.error('Choose an image or a video for your story');
      return;
    }
    if (next.size > 50 * 1024 * 1024) {
      toast.error('Stories must be 50MB or smaller');
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
  };

  const clearDraft = () => {
    setFile(null);
    setPreview(null);
    setCaption('');
    setMusic(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handlePublish = async () => {
    if (!profile) return;
    if (!file) {
      toast.error('Choose a photo or video first');
      return;
    }
    setBusy(true);
    try {
      const mediaUrl = await uploadMedia('stories', profile.id, file);
      await createStory({
        authorId: profile.id,
        mediaUrl,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        caption: caption.trim(),
        musicTrackId: music?.track.id ?? null,
        musicStartSeconds: music?.start ?? 0,
        musicDurationSeconds: music?.duration ?? 15,
        musicVolume: music?.volume ?? 1,
      });
      toast.success('Story shared for the next 24 hours');
      clearDraft();
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not publish your story');
    } finally {
      setBusy(false);
    }
  };

  const performDelete = async () => {
    if (!confirmStory) return;
    const { id, mediaUrl } = confirmStory;
    setDeletingId(id);
    try {
      await deleteStory(id, mediaUrl);
      toast.success('Story deleted');
      setConfirmStory(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the story');
    } finally {
      setDeletingId(null);
    }
  };

  const cards = groups.flatMap((group, groupIndex) =>
    group.stories.map((story) => ({ group, groupIndex, story })),
  );

  return (
    <AppShell>
      <PageHeader title="Stories" subtitle="24-hour moments from your campus" icon={Clapperboard} />

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        <button
          type="button"
          onClick={() => navigate('/create?intent=story')}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
        >
          <Clapperboard className="h-4 w-4" />
          Open camera studio
        </button>
        <section className="ed-card overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <p className="ed-meta">Create story</p>
            <h2 className="mt-1 font-serif text-lg font-bold text-foreground">Share a moment</h2>
          </div>
          <div className="space-y-3 p-4">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                pickFile(event.target.files?.[0] ?? null);
                event.target.value = '';
              }}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(event) => {
                pickFile(event.target.files?.[0] ?? null);
                event.target.value = '';
              }}
            />

            {preview ? (
              <div className="relative overflow-hidden rounded-xl border border-border bg-muted">
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute right-2 top-2 z-10"
                  onClick={clearDraft}
                  aria-label="Remove story media"
                >
                  <X className="h-4 w-4" />
                </Button>
                {file?.type.startsWith('video/') ? (
                  <video src={preview} controls playsInline className="max-h-72 w-full" />
                ) : (
                  <img decoding="async" src={preview} alt="Story preview" className="max-h-72 w-full object-cover" />
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-muted px-4 py-6 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-card text-primary">
                  <ImagePlus className="h-5 w-5" />
                </span>
                <p className="mt-2 text-sm font-medium text-foreground">Add to your story</p>
                <p className="text-xs text-muted-foreground">Visible for 24 hours · up to 50MB</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button type="button" variant="secondary" className="gap-1.5" onClick={() => imageInputRef.current?.click()}>
                    <ImagePlus className="h-4 w-4" />
                    Photo
                  </Button>
                  <Button type="button" variant="secondary" className="gap-1.5" onClick={() => videoInputRef.current?.click()}>
                    <Video className="h-4 w-4" />
                    Video
                  </Button>
                </div>
              </div>
            )}

            <Input
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Add a caption (optional)"
              maxLength={200}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={music ? 'default' : 'secondary'}
                className="gap-1.5"
                onClick={() => setMusicOpen(true)}
              >
                <Music2 className="h-4 w-4" />
                {music ? 'Music added' : 'Add music'}
              </Button>
              {music ? (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <MusicPlayer
                    track={music.track}
                    start={music.start}
                    duration={music.duration}
                    volume={music.volume}
                    className="min-w-0 flex-1"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Remove music"
                    onClick={() => setMusic(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">Your story is visible to students on MY CHUO.</p>
              <Button onClick={handlePublish} disabled={busy || !file} className="shrink-0 gap-2">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {busy ? 'Sharing' : 'Share story'}
              </Button>
            </div>
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-2 flex items-end justify-between gap-2">
            <h2 className="font-serif text-base font-bold text-foreground">Active stories</h2>
            <span className="ed-meta">{cards.length} live</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="aspect-[9/14] animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : cards.length === 0 ? (
            <EmptyState
              icon={Clapperboard}
              title="No active stories"
              description="Stories from students across Tanzania will appear here. Be the first to share a moment from your campus."
              action={<Button onClick={() => imageInputRef.current?.click()}>Create a story</Button>}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {cards.map(({ group, groupIndex, story }) => {
                const isOwn = group.author.id === profile?.id;
                return (
                  <div
                    key={story.id}
                    className="group relative overflow-hidden rounded-xl border border-border bg-card"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setViewerIndex(groupIndex);
                        setViewerOpen(true);
                      }}
                      className="block w-full text-left"
                    >
                      <div className="relative aspect-[9/14] w-full overflow-hidden bg-muted">
                        {story.media_type === 'video' ? (
                          <video
                            src={story.media_url}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img decoding="async"
                            src={story.media_url}
                            alt={`Story by ${group.author.username}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}

                        <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 bg-gradient-to-b from-black/70 to-transparent p-2">
                          <UserAvatar
                            src={group.author.avatar_url}
                            name={group.author.username}
                            size={26}
                          />
                          <span className="min-w-0 truncate text-xs font-semibold text-white">
                            @{group.author.username}
                          </span>
                          <VerifiedBadge verified={group.author.is_verified} size={13} />
                        </div>

                        <div className="absolute inset-x-0 bottom-0 space-y-0.5 bg-gradient-to-t from-black/80 to-transparent p-2">
                          <p className="text-[11px] font-medium text-white">
                            {hoursLeft(story.expires_at)}h left
                          </p>
                          {story.caption ? (
                            <p className="line-clamp-2 text-[11px] text-white/80">{story.caption}</p>
                          ) : null}
                        </div>
                      </div>
                    </button>

                    {isOwn ? (
                      <Button
                        variant="secondary"
                        size="icon"
                        className={cn(
                          'absolute right-2 top-2 z-20 h-9 w-9 shadow-md',
                          deletingId === story.id && 'opacity-70',
                        )}
                        onClick={() => setConfirmStory({ id: story.id, mediaUrl: story.media_url })}
                        disabled={deletingId === story.id}
                        aria-label="Delete story"
                      >
                        {deletingId === story.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <StoryViewer
        groups={groups}
        startIndex={viewerIndex}
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        onChanged={load}
      />

      <MusicPicker
        open={musicOpen}
        onOpenChange={setMusicOpen}
        onSelect={(selection) => setMusic(selection)}
        context="story"
      />

      <AlertDialog open={Boolean(confirmStory)} onOpenChange={(next) => !next && setConfirmStory(null)}>
        <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this story?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the story and its media for everyone. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={performDelete}>Delete story</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
