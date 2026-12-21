import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play } from 'lucide-react';
import { toast } from 'sonner';
import { getChatAttachmentUrl } from '@/services/api';
import type { Message } from '@/types/types';
import { cn } from '@/lib/utils';
import { fallbackWaveform, formatDuration } from '@/lib/voice';

const SPEEDS = [1, 1.5, 2] as const;

// Only one voice note may play at a time across the whole thread.
let activeAudio: HTMLAudioElement | null = null;

export function VoiceMessageBubble({ message, own }: { message: Message; own: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const bars =
    Array.isArray(message.attachment_waveform) && message.attachment_waveform.length > 0
      ? message.attachment_waveform
      : fallbackWaveform(message.id);

  const totalMs = message.attachment_duration_ms ?? 0;
  const speed = SPEEDS[speedIndex];

  useEffect(() => {
    if (!message.attachment_url) return;
    let active = true;
    setUrl(null);
    setFailed(false);
    getChatAttachmentUrl(message.attachment_url)
      .then((signed) => {
        if (active) setUrl(signed);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [message.attachment_url]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = speed;
  }, [speed, url]);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio && activeAudio === audio) activeAudio = null;
    };
  }, []);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      if (activeAudio && activeAudio !== audio) activeAudio.pause();
      activeAudio = audio;
      try {
        await audio.play();
      } catch {
        toast.error('This voice message could not play');
      }
    } else {
      audio.pause();
    }
  };

  const cycleSpeed = () => {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next];
  };

  const playedRatio = Math.min(1, Math.max(0, progress));

  return (
    <div className="flex min-w-[210px] items-center gap-2.5">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={!url}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-opacity',
          own ? 'bg-primary-foreground/25' : 'bg-primary/15',
          !url && 'opacity-60',
        )}
      >
        {!url && !failed ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : playing ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="h-4 w-4 fill-current" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex h-7 items-center gap-[2px]">
          {bars.map((height, index) => (
            <span
              key={index}
              className={cn(
                'w-[3px] shrink-0 rounded-full bg-current',
                index / bars.length > playedRatio && 'opacity-40',
              )}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[10px] tabular-nums opacity-80">
          <span>{failed ? 'Unavailable' : formatDuration(elapsedMs)}</span>
          <span>{formatDuration(totalMs)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={cycleSpeed}
        aria-label={`Playback speed ${speed}x`}
        className={cn(
          'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors',
          own ? 'bg-primary-foreground/25' : 'bg-primary/15',
        )}
      >
        {speed}x
      </button>

      {url ? (
        <audio
          ref={audioRef}
          src={url}
          preload="metadata"
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
            setElapsedMs(0);
          }}
          onTimeUpdate={(event) => {
            const audio = event.currentTarget;
            const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
            setProgress(duration ? audio.currentTime / duration : 0);
            setElapsedMs(audio.currentTime * 1000);
          }}
          onLoadedMetadata={(event) => {
            event.currentTarget.playbackRate = speed;
          }}
          onError={() => setFailed(true)}
          className="hidden"
        />
      ) : null}
    </div>
  );
}
