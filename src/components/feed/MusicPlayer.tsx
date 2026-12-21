import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Music2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { MusicTrack } from '@/types/types';
import { cn } from '@/lib/utils';
import { getGlobalMuted, setGlobalMuted, subscribeGlobalMuted } from '@/lib/audioState';
import {
  claimPlayback,
  isFeedPlaybackSuspended,
  pickActiveVideo,
  registerMedia,
} from '@/lib/audioController';

export function MusicPlayer({
  track,
  start,
  duration,
  volume = 1,
  groupId = track.id,
  className,
}: {
  track: MusicTrack;
  start: number;
  duration: number;
  volume?: number;
  groupId?: string;
  className?: string;
}) {
  const muted = useSyncExternalStore(subscribeGlobalMuted, getGlobalMuted, getGlobalMuted);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.muted = muted;
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = Math.min(1, Math.max(0, volume));
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    return registerMedia(audio, 'feed', groupId);
  }, [groupId]);

  useEffect(() => {
    const node = containerRef.current;
    const audio = audioRef.current;
    if (!node || !audio || typeof IntersectionObserver === 'undefined') return;

    const begin = async () => {
      if (isFeedPlaybackSuspended()) return;
      const activeVideo = pickActiveVideo();
      if (activeVideo && !activeVideo.paused) return;
      claimPlayback(audio, 'feed', groupId);
      audio.currentTime = start;
      audio.volume = Math.min(1, Math.max(0, volume));
      audio.muted = getGlobalMuted();
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            void begin();
          } else {
            audio.pause();
            setPlaying(false);
          }
        }
      },
      { threshold: [0, 0.5, 1] },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      audio.pause();
    };
  }, [start, volume, track.audio_url, groupId]);

  const stop = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlaying(false);
    setProgress(0);
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      stop();
      return;
    }
    claimPlayback(audio, 'feed', groupId);
    audio.currentTime = start;
    audio.volume = Math.min(1, Math.max(0, volume));
    audio.muted = getGlobalMuted();
    void audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  const toggleMute = () => {
    const next = !getGlobalMuted();
    setGlobalMuted(next);
    const audio = audioRef.current;
    if (audio) audio.muted = next;
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex items-center gap-2 rounded-full border border-border bg-muted px-2 py-1.5',
        className,
      )}
    >
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-foreground">{track.title}</p>
        <p className="truncate text-[10px] text-muted-foreground">{track.artist}</p>
      </div>

      <div className="hidden h-1 w-16 shrink-0 overflow-hidden rounded-full bg-border sm:block">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-200"
          style={{ width: `${Math.min(100, progress * 100)}%` }}
        />
      </div>

      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Unmute music' : 'Mute music'}
        aria-pressed={!muted}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
      >
        {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>

      <Music2 className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:block" aria-hidden />

      <audio
        ref={audioRef}
        src={track.audio_url}
        preload="none"
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          const elapsed = audio.currentTime - start;
          setProgress(duration > 0 ? elapsed / duration : 0);
          if (audio.currentTime >= start + duration) stop();
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
      />
    </div>
  );
}
