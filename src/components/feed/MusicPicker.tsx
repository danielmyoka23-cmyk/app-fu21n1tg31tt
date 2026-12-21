import { useEffect, useRef, useState } from 'react';
import {
  Check,
  FolderOpen,
  Loader2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { uploadUserMusic } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import type { MusicTrack } from '@/types/types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export interface MusicSelection {
  track: MusicTrack;
  start: number;
  duration: number;
  volume: number;
  originalVolume?: number;
}

export const MIN_CLIP = 15;
export const MAX_CLIP = 30;
const DEVICE_ID = 'device-audio';

/** Audio-only MIME list so Android opens the music picker, never a document browser. */
const ACCEPTED_AUDIO = 'audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,audio/wav,audio/x-wav,audio/ogg';

function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function readDuration(url: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      resolve(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    audio.onerror = () => reject(new Error('Could not read this audio file'));
    audio.src = url;
  });
}

export function MusicPicker({
  open,
  onOpenChange,
  onSelect,
  context = 'post',
  mediaDuration,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (selection: MusicSelection) => void;
  context?: 'post' | 'story';
  mediaDuration?: number;
}) {
  const { profile } = useAuth();
  const [selected, setSelected] = useState<MusicTrack | null>(null);
  const [start, setStart] = useState(0);
  const [duration, setDuration] = useState(MIN_CLIP);
  const [volume, setVolume] = useState(1);
  const [originalVolume, setOriginalVolume] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [deviceFile, setDeviceFile] = useState<File | null>(null);
  const [deviceUrl, setDeviceUrl] = useState<string | null>(null);
  const [deviceBusy, setDeviceBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Open the phone's native audio picker as soon as the sheet appears.
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => fileRef.current?.click(), 120);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) {
      audioRef.current?.pause();
      setPlaying(false);
      setSelected(null);
      setPosition(0);
      setVolume(1);
      setOriginalVolume(1);
      setAdjustOpen(false);
      setDeviceFile(null);
      setDeviceUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    }
  }, [open]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume, selected?.id]);

  const trackLength = selected?.duration_seconds ?? 0;
  const maxStart = Math.max(0, trackLength - duration);
  const startPct = trackLength > 0 ? (start / trackLength) * 100 : 0;
  const durationPct = trackLength > 0 ? (duration / trackLength) * 100 : 0;
  const positionPct = trackLength > 0 ? (position / trackLength) * 100 : 0;

  const stop = () => {
    const audio = audioRef.current;
    if (audio) audio.pause();
    setPlaying(false);
  };

  const togglePreview = () => {
    const audio = audioRef.current;
    if (!audio || !selected) return;
    if (playing) {
      stop();
      return;
    }
    if (audio.currentTime >= trackLength - 0.2) audio.currentTime = 0;
    audio.volume = volume;
    void audio.play().catch(() => undefined);
    setPlaying(true);
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    setPosition(value);
    if (audio) audio.currentTime = value;
  };

  const pickDeviceFile = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name)) {
      toast.error('Choose an MP3, M4A, AAC or WAV audio file');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error('Audio files must be 25MB or smaller');
      return;
    }

    stop();
    setDeviceBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const seconds = await readDuration(url);
      if (seconds < 1) {
        URL.revokeObjectURL(url);
        toast.error('This audio file is too short');
        return;
      }
      const length = Math.round(seconds);
      setDeviceUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return url;
      });
      setDeviceFile(file);
      setSelected({
        id: DEVICE_ID,
        title: file.name.replace(/\.[^.]+$/, ''),
        artist: 'From your device',
        audio_url: url,
        duration_seconds: length,
        genre: 'From device',
        license: 'User-provided audio',
        is_active: true,
        created_at: new Date().toISOString(),
      });

      // Auto-configure: start at the top, fit the clip to the media, full volume.
      const target = mediaDuration && mediaDuration > 0 ? mediaDuration : MIN_CLIP;
      setStart(0);
      setDuration(Math.max(1, Math.min(Math.round(target), MAX_CLIP, length)));
      setVolume(1);
      setOriginalVolume(1);
      setPosition(0);
      setAdjustOpen(false);
    } catch {
      URL.revokeObjectURL(url);
      toast.error('Could not read this audio file');
    } finally {
      setDeviceBusy(false);
    }
  };

  const clearAudio = () => {
    stop();
    setSelected(null);
    setDeviceFile(null);
    setPosition(0);
    setDeviceUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    if (fileRef.current) fileRef.current.value = '';
  };

  const confirm = async () => {
    if (!selected) return;
    stop();

    if (!deviceFile || !profile) {
      toast.error('Choose a sound first');
      return;
    }

    setUploading(true);
    try {
      const track = await uploadUserMusic(profile.id, deviceFile, {
        title: selected.title,
        artist: 'From your device',
        durationSeconds: selected.duration_seconds,
      });
      onSelect({ track, start, duration, volume, originalVolume });
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload this audio');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] overflow-x-hidden overflow-y-auto p-5 [&>*]:min-w-0 md:max-w-md md:p-6">
        <DialogHeader className="min-w-0 pr-6">
          <DialogTitle>Add sound</DialogTitle>
          <DialogDescription>
            {context === 'story'
              ? 'Pick a sound for your story. We handle the timing for you.'
              : 'Pick a sound for your post. We handle the timing for you.'}
          </DialogDescription>
        </DialogHeader>

        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED_AUDIO}
          className="hidden"
          onChange={(event) => {
            void pickDeviceFile(event.target.files?.[0] ?? null);
            event.target.value = '';
          }}
        />

        {!selected ? (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={deviceBusy}
            className="flex w-full max-w-full min-w-0 flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted px-4 py-8 text-center transition-colors hover:bg-secondary"
          >
            {deviceBusy ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <FolderOpen className="h-6 w-6 text-muted-foreground" />
            )}
            <span className="text-sm font-medium text-foreground">Choose a sound</span>
            <span className="text-xs text-muted-foreground">MP3, M4A, AAC or WAV · up to 25MB</span>
          </button>
        ) : (
          <div className="min-w-0 space-y-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Music2 className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-foreground">
                  {selected.title}
                </p>
                <p className="truncate text-xs text-muted-foreground">{selected.artist}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="Replace sound"
                  onClick={() => fileRef.current?.click()}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  aria-label="Remove sound"
                  onClick={clearAudio}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-3">
              <Button
                type="button"
                size="icon"
                className="h-11 w-11 shrink-0 rounded-full"
                aria-label={playing ? 'Pause preview' : 'Play preview'}
                onClick={togglePreview}
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className="absolute inset-y-0 bg-primary/30"
                    style={{ left: `${startPct}%`, width: `${Math.max(2, durationPct)}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-primary"
                    style={{ width: `${positionPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, trackLength)}
                  step={0.1}
                  value={position}
                  aria-label="Preview position"
                  onChange={(event) => seek(Number(event.target.value))}
                  className="block w-full max-w-full accent-primary"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{formatTime(position)}</span>
                  <span>{formatTime(trackLength)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAdjustOpen((prev) => !prev)}
              className="flex max-w-full items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {adjustOpen ? 'Hide adjustments' : 'Adjust'}
            </button>

            {adjustOpen ? (
              <div className="space-y-3 rounded-xl border border-border bg-muted p-3">
                <div className="space-y-1">
                  <label htmlFor="music-start" className="text-xs font-medium text-foreground">
                    Starts at {formatTime(start)}
                  </label>
                  <input
                    id="music-start"
                    type="range"
                    min={0}
                    max={Math.max(0, maxStart)}
                    step={1}
                    value={start}
                    onChange={(event) => {
                      setStart(Number(event.target.value));
                      stop();
                    }}
                    className="block w-full max-w-full accent-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="music-volume" className="text-xs font-medium text-foreground">
                    Music volume {Math.round(volume * 100)}%
                  </label>
                  <input
                    id="music-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(volume * 100)}
                    onChange={(event) => setVolume(Number(event.target.value) / 100)}
                    className="block w-full max-w-full accent-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="music-original" className="text-xs font-medium text-foreground">
                    Original audio {Math.round(originalVolume * 100)}%
                  </label>
                  <input
                    id="music-original"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(originalVolume * 100)}
                    onChange={(event) => setOriginalVolume(Number(event.target.value) / 100)}
                    className="block w-full max-w-full accent-primary"
                  />
                </div>
              </div>
            ) : null}
          </div>
        )}

        <audio
          ref={audioRef}
          src={selected?.audio_url}
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setPosition(0);
          }}
          preload="none"
        />

        <div className="flex flex-col gap-2">
          <Button
            type="button"
            onClick={() => void confirm()}
            disabled={!selected || uploading}
            className={cn('h-11 w-full min-w-0 gap-2 text-sm font-semibold')}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {uploading ? 'Adding sound…' : 'Use this sound'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
