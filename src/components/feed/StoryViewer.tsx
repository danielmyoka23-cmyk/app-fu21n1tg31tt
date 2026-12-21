import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Music2,
  Play,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { useAuth } from '@/contexts/AuthContext';
import {
  claimPlayback,
  pauseOwner,
  registerMedia,
  releasePlayback,
  resumeFeedPlayback,
  suspendFeedPlayback,
} from '@/lib/audioController';
import {
  deleteStory,
  fetchStoryViewers,
  markStoryViewed,
  reactToStory,
  sendMessage,
  startConversation,
} from '@/services/api';
import type { Profile, StoryGroup } from '@/types/types';
import { storyAge } from '@/lib/format';
import { toast } from 'sonner';

const REACTIONS = ['❤️', '🔥', '👏', '😂', '😮'];

export function StoryViewer({
  groups,
  startIndex,
  open,
  onOpenChange,
  onChanged,
}: {
  groups: StoryGroup[];
  startIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged?: () => void;
}) {
  const { profile } = useAuth();
  const [groupIndex, setGroupIndex] = useState(startIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [viewers, setViewers] = useState<Profile[] | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [videoBlocked, setVideoBlocked] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const advanceRef = useRef<(direction: 1 | -1) => void>(() => undefined);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isMine = group?.author.id === profile?.id;

  useEffect(() => {
    if (open) {
      setGroupIndex(startIndex);
      setStoryIndex(0);
      setProgress(0);
      setViewers(null);
      setReply('');
      setSoundBlocked(false);
      setVideoBlocked(false);
    }
  }, [open, startIndex]);

  // Stories own the screen while open: feed playback is suspended and every
  // story media element is stopped when the viewer closes or unmounts.
  useEffect(() => {
    if (!open) return;
    suspendFeedPlayback();
    return () => {
      pauseOwner('story');
      resumeFeedPlayback();
    };
  }, [open]);

  useEffect(() => {
    setSoundBlocked(false);
    setVideoBlocked(false);
  }, [story?.id]);

  useEffect(() => {
    if (!open || !story || !profile) return;
    markStoryViewed(story.id, profile.id).catch(() => undefined);
  }, [open, story?.id, profile?.id]);

  useEffect(() => {
    if (!open || !story) return;
    setProgress(0);
    if (story.media_type === 'video') return;

    const total = 5000;
    let elapsed = 0;
    let last = Date.now();
    let paused = document.hidden;

    const timer = window.setInterval(() => {
      const now = Date.now();
      if (!paused) elapsed += now - last;
      last = now;
      const pct = Math.min(100, (elapsed / total) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        advanceRef.current(1);
      }
    }, 60);

    const handleVisibility = () => {
      paused = document.hidden;
      last = Date.now();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [open, story?.id, story?.media_type]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!open || !story?.music) {
      audio.pause();
      setSoundBlocked(false);
      return;
    }

    const start = story.music_start_seconds ?? 0;
    const duration = story.music_duration_seconds ?? 15;
    const stopAt = start + duration;
    const group = `story:${story.id}`;
    let cancelled = false;
    let unlocked = false;

    const unregister = registerMedia(audio, 'story', group);
    audio.volume = Math.min(1, Math.max(0, story.music_volume ?? 1));

    // One persistent element is reused for every story. Remounting it per story
    // forced a brand-new media session each time, which is why the first story
    // of a session could stay silent while later ones worked.
    if (audio.getAttribute('src') !== story.music.audio_url) {
      audio.src = story.music.audio_url;
      audio.load();
    }

    const begin = () => {
      if (cancelled) return;
      claimPlayback(audio, 'story', group);
      const attempt = audio.play();
      if (!attempt) return;
      attempt
        .then(() => {
          if (cancelled) return;
          unlocked = true;
          setSoundBlocked(false);
          document.removeEventListener('pointerdown', retry, true);
        })
        .catch(() => {
          if (!cancelled) setSoundBlocked(true);
        });
    };

    const seek = () => {
      try {
        if (Math.abs(audio.currentTime - start) > 0.25) audio.currentTime = start;
      } catch {
        /* metadata not ready yet */
      }
    };

    // play() is issued immediately instead of waiting for loadedmetadata, so the
    // call stays inside the gesture that opened the story. The seek is applied
    // as soon as metadata arrives.
    function retry() {
      if (cancelled || unlocked) return;
      seek();
      begin();
    }

    seek();
    begin();

    document.addEventListener('pointerdown', retry, true);
    audio.addEventListener('loadedmetadata', seek);

    const handleTime = () => {
      if (audio.currentTime >= stopAt) audio.pause();
    };
    audio.addEventListener('timeupdate', handleTime);

    return () => {
      cancelled = true;
      document.removeEventListener('pointerdown', retry, true);
      audio.removeEventListener('loadedmetadata', seek);
      audio.removeEventListener('timeupdate', handleTime);
      audio.pause();
      releasePlayback(audio);
      unregister();
    };
  }, [open, story?.id, story?.music?.id, story?.music_start_seconds, story?.music_duration_seconds, story?.music_volume]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node || !story || story.media_type !== 'video') return;
    const musicVolume = story.music ? Math.min(1, Math.max(0, story.music_volume ?? 1)) : 0;
    node.volume = story.music ? Math.max(0, 1 - musicVolume) : 1;
  }, [story?.id, story?.media_type, story?.music_volume, story?.music]);

  useEffect(() => {
    const node = videoRef.current;
    if (!open || !story || story.media_type !== 'video' || !node) return;
    let cancelled = false;
    const group = `story:${story.id}`;
    const unregister = registerMedia(node, 'story', group);

    const start = async () => {
      if (cancelled) return;
      claimPlayback(node, 'story', group);
      try {
        await node.play();
        if (!cancelled) setVideoBlocked(false);
      } catch {
        if (!cancelled) setVideoBlocked(true);
      }
    };

    void start();

    const handleVisibility = () => {
      if (document.hidden) {
        node.pause();
        return;
      }
      void start();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      node.pause();
      releasePlayback(node);
      unregister();
    };
  }, [open, story?.id, story?.media_type]);

  const enableStorySound = () => {
    const audio = audioRef.current;
    if (!audio || !story) return;
    setMuted(false);
    audio.muted = false;
    claimPlayback(audio, 'story', `story:${story.id}`);
    void audio
      .play()
      .then(() => setSoundBlocked(false))
      .catch(() => setSoundBlocked(true));
  };

  useEffect(() => {
    const handleVisibility = () => {
      const audio = audioRef.current;
      if (!audio || !open || !story?.music) return;
      if (document.hidden) {
        audio.pause();
        return;
      }
      const start = story.music_start_seconds ?? 0;
      const stopAt = start + (story.music_duration_seconds ?? 15);
      if (audio.currentTime >= stopAt) audio.currentTime = start;
      claimPlayback(audio, 'story', `story:${story.id}`);
      void audio.play().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [open, story?.music, story?.music_start_seconds, story?.music_duration_seconds]);

  const advance = (direction: 1 | -1) => {
    if (!group) return;
    const nextStory = storyIndex + direction;
    if (nextStory >= 0 && nextStory < group.stories.length) {
      setStoryIndex(nextStory);
      setProgress(0);
      return;
    }
    const nextGroup = groupIndex + direction;
    if (nextGroup >= 0 && nextGroup < groups.length) {
      setGroupIndex(nextGroup);
      setStoryIndex(0);
      setProgress(0);
      return;
    }
    onOpenChange(false);
  };

  useEffect(() => {
    advanceRef.current = advance;
  });

  const handleReact = async (emoji: string) => {
    if (!profile || !story) return;
    try {
      await reactToStory(story.id, profile.id, emoji);
      toast.success(`Reacted ${emoji}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not react');
    }
  };

  const handleReply = async () => {
    if (!profile || !group || !reply.trim()) return;
    setBusy(true);
    try {
      const conversationId = await startConversation(group.author.id);
      await sendMessage(conversationId, profile.id, `Re: your story — ${reply.trim()}`);
      setReply('');
      toast.success('Reply sent');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not send the reply');
    } finally {
      setBusy(false);
    }
  };

  const performDelete = async () => {
    if (!story) return;
    try {
      await deleteStory(story.id, story.media_url);
      toast.success('Story deleted');
      setConfirmDelete(false);
      onChanged?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the story');
    }
  };

  const loadViewers = async () => {
    if (!story) return;
    try {
      setViewers(await fetchStoryViewers(story.id));
    } catch {
      setViewers([]);
    }
  };

  const bars = useMemo(() => group?.stories ?? [], [group?.author.id, group?.stories.length]);

  if (!group || !story) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[100vw] border-0 bg-black p-0 md:max-w-md [&>button]:hidden">
        <DialogTitle className="sr-only">Story by {group.author.username}</DialogTitle>
        <div className="relative flex h-[85dvh] flex-col overflow-hidden rounded-lg bg-black">
          <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-2 pt-2">
            {bars.map((item, index) => (
              <span key={item.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  className="block h-full bg-white transition-[width] duration-100"
                  style={{
                    width:
                      index < storyIndex ? '100%' : index === storyIndex ? `${progress}%` : '0%',
                  }}
                />
              </span>
            ))}
          </div>

          <div className="absolute inset-x-0 top-4 z-20 flex items-center gap-2 px-3 pt-2">
            <UserAvatar src={group.author.avatar_url} name={group.author.username} size={32} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="truncate text-xs font-semibold text-white">@{group.author.username}</span>
                <VerifiedBadge verified={group.author.is_verified} size={12} />
              </div>
              <span className="text-[10px] text-white/70">{storyAge(story.created_at)}</span>
            </div>
            {isMine ? (
              <Button
                variant="ghost"
                size="icon"
                className="bg-black/40 text-white hover:bg-black/60"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete story"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              className="text-white"
              onClick={() => onOpenChange(false)}
              aria-label="Close story"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex flex-1 items-center justify-center">
            {story.media_type === 'video' ? (
              <video
                key={story.id}
                ref={videoRef}
                src={story.media_url}
                playsInline
                controls
                onEnded={() => advanceRef.current(1)}
                onPlay={(event) => {
                  claimPlayback(event.currentTarget, 'story', `story:${story.id}`);
                  setVideoBlocked(false);
                }}
                className="max-h-full w-full object-contain"
              />
            ) : (
              <img decoding="async" src={story.media_url} alt="Story" className="max-h-full w-full object-contain" />
            )}
          </div>

          {story.music ? (
            <div className="absolute inset-x-0 top-16 z-30 flex justify-center px-4">
              <div className="flex max-w-full items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 backdrop-blur">
                <Music2 className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden />
                <span className="min-w-0 truncate text-xs font-medium text-white">
                  {story.music.title} · {story.music.artist}
                </span>
                <button
                  type="button"
                  onClick={() => setMuted((current) => !current)}
                  aria-label={muted ? 'Unmute story music' : 'Mute story music'}
                  className="shrink-0 text-white/80 transition-colors hover:text-white"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            aria-label="Previous story"
            onClick={() => advance(-1)}
            className="absolute left-0 top-16 bottom-24 w-1/4"
          />
          <button
            type="button"
            aria-label="Next story"
            onClick={() => advance(1)}
            className="absolute right-0 top-16 bottom-24 w-1/4"
          />

          {story.caption ? (
            <p className="absolute inset-x-0 bottom-28 px-4 text-center text-sm text-white">{story.caption}</p>
          ) : null}

          <div className="absolute inset-x-0 bottom-0 z-20 space-y-2 bg-gradient-to-t from-black/80 to-transparent p-3">
            <div className="flex items-center justify-center gap-2">
              {REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleReact(emoji)}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-lg transition-transform hover:scale-110"
                  aria-label={`React ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            {isMine ? (
              <Button
                variant="ghost"
                size="sm"
                className="w-full gap-2 border border-white/40 text-white hover:bg-white/10"
                onClick={loadViewers}
              >
                <Eye className="h-4 w-4" />
                {viewers ? `${viewers.length} viewers` : 'View story viewers'}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Reply to story"
                  className="h-9 flex-1 border-white/30 bg-white/10 text-white placeholder:text-white/60"
                />
                <Button size="icon" onClick={handleReply} disabled={busy || !reply.trim()} aria-label="Send reply">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            )}
            {viewers ? (
              <div className="max-h-28 overflow-y-auto rounded-md bg-black/60 p-2">
                {viewers.length === 0 ? (
                  <p className="text-center text-xs text-white/70">No viewers yet</p>
                ) : (
                  viewers.map((viewer) => (
                    <div key={viewer.id} className="flex items-center gap-2 py-1">
                      <UserAvatar src={viewer.avatar_url} name={viewer.username} size={22} />
                      <span className="truncate text-xs text-white">@{viewer.username}</span>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between px-1">
            <ChevronLeft className="h-5 w-5 text-white/40" />
            <ChevronRight className="h-5 w-5 text-white/40" />
          </div>

          {soundBlocked && story.music ? (
            <div className="absolute inset-x-0 top-28 z-30 flex justify-center px-4">
              <button
                type="button"
                onClick={enableStorySound}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-foreground shadow-lg"
              >
                <VolumeX className="h-4 w-4" />
                Tap to play sound
              </button>
            </div>
          ) : null}

          {videoBlocked && story.media_type === 'video' ? (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40">
              <button
                type="button"
                onClick={() => {
                  const node = videoRef.current;
                  if (!node) return;
                  claimPlayback(node, 'story', `story:${story.id}`);
                  void node
                    .play()
                    .then(() => setVideoBlocked(false))
                    .catch(() => setVideoBlocked(true));
                }}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-foreground shadow-lg"
              >
                <Play className="h-4 w-4" />
                Tap to play
              </button>
            </div>
          ) : null}

          <audio ref={audioRef} preload="auto" />
        </div>
      </DialogContent>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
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
    </Dialog>
  );
}
