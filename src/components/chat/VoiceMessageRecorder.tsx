import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Pause, Play, Send, Square, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  MAX_VOICE_MS,
  describeMicError,
  extensionForMime,
  formatDuration,
  isRecordingSupported,
  liveBarHeight,
  normalizeWaveform,
  pickRecorderMime,
} from '@/lib/voice';

export interface RecordedVoice {
  file: File;
  durationMs: number;
  waveform: number[];
}

type Phase = 'starting' | 'recording' | 'preview' | 'error';

const LIVE_BARS = 32;
const TAP_THRESHOLD_MS = 350;
const MIN_DURATION_MS = 600;

export function VoiceMessageRecorder({
  onSend,
  onClose,
}: {
  onSend: (recorded: RecordedVoice) => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('starting');
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [bars, setBars] = useState<number[]>([]);
  const [recorded, setRecorded] = useState<RecordedVoice | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewProgress, setPreviewProgress] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const samplesRef = useRef<number[]>([]);
  const startedAtRef = useRef(0);
  const mountedAtRef = useRef(Date.now());
  const lastPaintRef = useRef(0);
  const stopRequestedRef = useRef(false);
  const autoStopRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement>(null);

  const teardown = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (autoStopRef.current !== null) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const ctx = ctxRef.current;
    ctxRef.current = null;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => undefined);
  }, []);

  const finish = useCallback(() => {
    const durationMs = Math.min(MAX_VOICE_MS, Date.now() - startedAtRef.current);
    const mime = recorderRef.current?.mimeType || 'audio/webm';
    const blob = new Blob(chunksRef.current, { type: mime });
    chunksRef.current = [];
    teardown();

    if (blob.size === 0 || durationMs < MIN_DURATION_MS) {
      setPhase('error');
      setError('That recording was too short. Hold the microphone a little longer.');
      return;
    }

    const base = mime.split(';')[0];
    const file = new File([blob], `voice-${Date.now()}.${extensionForMime(base)}`, { type: base });
    setRecorded({ file, durationMs, waveform: normalizeWaveform(samplesRef.current) });
    setElapsedMs(durationMs);
    setPhase('preview');
  }, [teardown]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder) {
      // Released before getUserMedia resolved — start() honours this flag.
      stopRequestedRef.current = true;
      return;
    }
    if (recorder.state !== 'inactive') recorder.stop();
    else finish();
  }, [finish]);

  const start = useCallback(async () => {
    if (!isRecordingSupported()) {
      setPhase('error');
      setError('Voice recording is not supported in this browser.');
      return;
    }
    const picked = pickRecorderMime();
    if (!picked) {
      setPhase('error');
      setError('This browser cannot record audio in a supported format.');
      return;
    }

    setPhase('starting');
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;

      // Sample the live analyser instead of decoding the finished file: decoding
      // a long clip is what pushes low-memory Android devices into a reload.
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        const ctx = new AudioCtor();
        ctxRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const buffer = new Uint8Array(analyser.fftSize);

        const paint = () => {
          analyser.getByteTimeDomainData(buffer);
          let sum = 0;
          for (let i = 0; i < buffer.length; i += 1) {
            const value = (buffer[i] - 128) / 128;
            sum += value * value;
          }
          samplesRef.current.push(Math.sqrt(sum / buffer.length));

          const now = performance.now();
          if (now - lastPaintRef.current > 90) {
            lastPaintRef.current = now;
            const recent = samplesRef.current.slice(-LIVE_BARS).map(liveBarHeight);
            const pad = new Array(Math.max(0, LIVE_BARS - recent.length)).fill(10);
            setBars([...pad, ...recent]);
          }
          rafRef.current = requestAnimationFrame(paint);
        };
        rafRef.current = requestAnimationFrame(paint);
      }

      const recorder = new MediaRecorder(stream, { mimeType: picked.mime });
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => finish();
      recorder.start(250);

      startedAtRef.current = Date.now();
      setPhase('recording');
      autoStopRef.current = window.setTimeout(() => stop(), MAX_VOICE_MS);

      if (stopRequestedRef.current) stop();
    } catch (err) {
      teardown();
      setPhase('error');
      setError(describeMicError(err));
    }
  }, [finish, stop, teardown]);

  useEffect(() => {
    void start();
    return () => teardown();
  }, [start, teardown]);

  // A quick tap keeps recording hands-free; a longer hold stops on release.
  useEffect(() => {
    const onPointerUp = () => {
      if (Date.now() - mountedAtRef.current < TAP_THRESHOLD_MS) return;
      stopRequestedRef.current = true;
      stop();
    };
    window.addEventListener('pointerup', onPointerUp, { once: true });
    return () => window.removeEventListener('pointerup', onPointerUp);
  }, [stop]);

  useEffect(() => {
    if (phase !== 'recording') return;
    const id = window.setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 200);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (!recorded) return;
    const url = URL.createObjectURL(recorded.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [recorded]);

  const discard = () => {
    teardown();
    onClose();
  };

  const togglePreview = async () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        setPreviewPlaying(false);
      }
    } else {
      audio.pause();
    }
  };

  if (phase === 'error') {
    return (
      <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-2 py-2.5">
        <div className="flex min-w-0 flex-1 items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/5 px-3 py-2">
          <Mic className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <p className="text-xs leading-relaxed text-foreground">{error}</p>
        </div>
        <Button variant="outline" onClick={onClose} className="shrink-0">
          Close
        </Button>
      </div>
    );
  }

  if (phase === 'preview' && recorded) {
    return (
      <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-2 py-2.5">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete recording"
          onClick={discard}
          className="h-11 w-11 shrink-0 rounded-full text-muted-foreground hover:bg-muted"
        >
          <Trash2 className="h-5 w-5" />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2 shadow-sm">
          <button
            type="button"
            onClick={() => void togglePreview()}
            aria-label={previewPlaying ? 'Pause recording' : 'Play recording'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            {previewPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
          </button>
          <div className="flex h-7 min-w-0 flex-1 items-center gap-[2px] overflow-hidden">
            {recorded.waveform.map((height, index) => (
              <span
                key={index}
                className={cn(
                  'w-[3px] shrink-0 rounded-full bg-primary',
                  index / recorded.waveform.length > previewProgress && 'opacity-40',
                )}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
            {formatDuration(recorded.durationMs)}
          </span>
        </div>

        <Button
          size="icon"
          aria-label="Send voice message"
          onClick={() => onSend(recorded)}
          className="h-11 w-11 shrink-0 rounded-full shadow-sm"
        >
          <Send className="h-4 w-4" />
        </Button>

        {previewUrl ? (
          <audio
            ref={previewAudioRef}
            src={previewUrl}
            preload="metadata"
            playsInline
            onPlay={() => setPreviewPlaying(true)}
            onPause={() => setPreviewPlaying(false)}
            onEnded={() => {
              setPreviewPlaying(false);
              setPreviewProgress(0);
            }}
            onTimeUpdate={(event) => {
              const audio = event.currentTarget;
              const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
              setPreviewProgress(duration ? audio.currentTime / duration : 0);
            }}
            className="hidden"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-2 py-2.5">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Cancel recording"
        onClick={discard}
        className="h-11 w-11 shrink-0 rounded-full text-muted-foreground hover:bg-muted"
      >
        <X className="h-5 w-5" />
      </Button>

      <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2 shadow-sm">
        {phase === 'starting' ? (
          <>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground">Preparing microphone…</span>
          </>
        ) : (
          <>
            <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-destructive" />
            <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
              {formatDuration(elapsedMs)}
            </span>
            <div className="flex h-7 min-w-0 flex-1 items-center gap-[2px] overflow-hidden">
              {bars.map((height, index) => (
                <span
                  key={index}
                  className="w-[3px] shrink-0 rounded-full bg-primary/70"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <Button
        size="icon"
        aria-label="Stop recording"
        onClick={stop}
        disabled={phase === 'starting'}
        className="h-11 w-11 shrink-0 rounded-full shadow-sm"
      >
        <Square className="h-4 w-4 fill-current" />
      </Button>
    </div>
  );
}
