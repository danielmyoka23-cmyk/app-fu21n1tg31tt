import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getGlobalMuted, setGlobalMuted, subscribeGlobalMuted } from '@/lib/audioState';
import {
  claimPlayback,
  clearVideoVisibility,
  isFeedPlaybackSuspended,
  pauseOwner,
  pickActiveVideo,
  registerMedia,
  releasePlayback,
  reportVideoVisibility,
} from '@/lib/audioController';
import { recallPosition, rememberPosition } from '@/lib/videoPlayback';

export function pauseAllVideos() {
  pauseOwner('feed');
}

const VIEW_AFTER_SECONDS = 3;

export function VideoPlayer({
  src,
  poster,
  onView,
  groupId = src,
  className,
}: {
  src: string;
  poster?: string | null;
  onView?: () => void;
  groupId?: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const muted = useSyncExternalStore(subscribeGlobalMuted, getGlobalMuted, getGlobalMuted);
  const [playing, setPlaying] = useState(false);
  const viewFired = useRef(false);
  const watchTimer = useRef<number | null>(null);
  const restoredRef = useRef(false);

  useEffect(() => {
    const node = videoRef.current;
    if (node) node.muted = muted;
  }, [muted]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    return registerMedia(node, 'feed', groupId);
  }, [groupId]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    restoredRef.current = false;

    const restore = () => {
      if (restoredRef.current) return;
      restoredRef.current = true;
      const saved = recallPosition(groupId);
      if (saved > 0 && Number.isFinite(node.duration) && saved < node.duration - 0.5) {
        node.currentTime = saved;
      }
    };

    if (node.readyState >= 1) restore();
    else node.addEventListener('loadedmetadata', restore, { once: true });

    return () => {
      node.removeEventListener('loadedmetadata', restore);
      if (node.duration && node.currentTime < node.duration - 1) {
        rememberPosition(groupId, node.currentTime);
      }
    };
  }, [groupId]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;

    let frame = 0;

    const startPlayback = async () => {
      node.muted = getGlobalMuted();
      try {
        await node.play();
      } catch {
        if (!node.muted) {
          node.muted = true;
          setGlobalMuted(true);
          try {
            await node.play();
          } catch {
            /* autoplay fully blocked */
          }
        }
      }
    };

    const evaluate = () => {
      frame = 0;
      if (isFeedPlaybackSuspended() || pickActiveVideo() !== node) {
        if (!node.paused) node.pause();
        return;
      }
      claimPlayback(node, 'feed', groupId);
      void startPlayback();
    };

    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(evaluate);
    };

    const measure = () => {
      const rect = node.getBoundingClientRect();
      if (rect.height <= 0) {
        reportVideoVisibility(node, 0);
        return;
      }
      const visible = Math.max(
        0,
        Math.min(window.innerHeight, rect.bottom) - Math.max(0, rect.top),
      );
      reportVideoVisibility(node, Math.min(1, visible / rect.height));
    };

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                reportVideoVisibility(node, entry.isIntersecting ? entry.intersectionRatio : 0);
              }
              schedule();
            },
            { threshold: [0, 0.25, 0.5, 0.6, 0.75, 1] },
          );

    observer?.observe(node);

    const handleFullscreen = () => {
      measure();
      schedule();
    };
    document.addEventListener('fullscreenchange', handleFullscreen);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      document.removeEventListener('fullscreenchange', handleFullscreen);
      clearVideoVisibility(node);
      releasePlayback(node);
      node.pause();
    };
  }, [groupId]);

  useEffect(() => {
    return () => {
      if (watchTimer.current) window.clearTimeout(watchTimer.current);
    };
  }, []);

  const handlePlay = () => {
    setPlaying(true);
    if (viewFired.current || !onView) return;
    if (watchTimer.current) window.clearTimeout(watchTimer.current);
    watchTimer.current = window.setTimeout(() => {
      if (!viewFired.current) {
        viewFired.current = true;
        onView();
      }
    }, VIEW_AFTER_SECONDS * 1000);
  };

  const handlePause = () => {
    setPlaying(false);
    const node = videoRef.current;
    if (node && node.duration && node.currentTime < node.duration - 1) {
      rememberPosition(groupId, node.currentTime);
    }
    if (watchTimer.current) {
      window.clearTimeout(watchTimer.current);
      watchTimer.current = null;
    }
  };

  const toggleMute = () => {
    const next = !getGlobalMuted();
    setGlobalMuted(next);
    const node = videoRef.current;
    if (!node) return;
    node.muted = next;
    if (!next) void node.play().catch(() => undefined);
  };

  return (
    <div className={cn('relative w-full bg-black', className)}>
      <video
        ref={videoRef}
        src={src}
        poster={poster ?? undefined}
        controls
        playsInline
        muted={muted}
        preload={poster ? 'none' : 'metadata'}
        onPlay={(event) => {
          claimPlayback(event.currentTarget, 'feed', groupId);
          handlePlay();
        }}
        onPause={handlePause}
        onEnded={handlePause}
        className="block max-h-[80dvh] w-full bg-black object-contain"
      />

      {playing ? (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur transition-colors hover:bg-black/85"
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          aria-pressed={!muted}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          {muted ? 'Tap to unmute' : 'Sound on'}
        </button>
      ) : null}
    </div>
  );
}
