import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Gauge,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music2,
  Sparkles,
  SwitchCamera,
  Timer,
  Trash2,
  Upload,
  Video as VideoIcon,
  Wand2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { MusicPicker, type MusicSelection } from '@/components/feed/MusicPicker';
import { MediaGallery, type GalleryItem } from '@/components/create/MediaGallery';
import { StudioEditor } from '@/components/create/StudioEditor';
import {
  drawStudioFrame,
  resolveFilterCss,
  STUDIO_EFFECTS,
  STUDIO_FILTERS,
} from '@/components/create/filters';
import { probeDuration } from '@/lib/mediaProcessing';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Mode = 'multi' | 'video' | 'photo';
type Facing = 'user' | 'environment';
type Panel = 'filter' | 'effect' | 'speed' | 'timer' | null;
type Screen = 'camera' | 'gallery' | 'editor';

const SPEEDS = [0.5, 1, 2, 3];
const TIMERS = [0, 3, 10];
const MAX_SECONDS = 60;
const MAX_SHORT_SIDE = 1080;

const MODES: { key: Mode; label: string; icon: typeof VideoIcon }[] = [
  { key: 'multi', label: 'Multi', icon: Layers },
  { key: 'video', label: 'Video', icon: VideoIcon },
  { key: 'photo', label: 'Photo', icon: ImageIcon },
];

const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

function pickMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  return MIME_CANDIDATES.find((candidate) => MediaRecorder.isTypeSupported(candidate)) ?? '';
}

function bitrateFor(height: number): number {
  if (height >= 1600) return 8_000_000;
  if (height >= 1000) return 5_000_000;
  return 3_000_000;
}

function RailButton({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: typeof VideoIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex w-14 flex-col items-center gap-1.5 transition-transform duration-150 active:scale-90 disabled:opacity-40 disabled:active:scale-100"
    >
      <span
        className={cn(
          'flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors',
          active && 'bg-primary/90 ring-primary',
        )}
      >
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </span>
      <span
        className={cn(
          'text-[10px] font-medium leading-none',
          active ? 'text-primary' : 'text-white/85',
        )}
      >
        {label}
      </span>
    </button>
  );
}

export function CreationStudio({
  intent,
  mediaHint,
  onClose,
}: {
  intent: 'post' | 'story';
  mediaHint?: 'photo' | 'video' | null;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const tickRef = useRef<number | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const optionsRef = useRef({ filterCss: 'none', effectId: 'none', mirror: false });

  const [screen, setScreen] = useState<Screen>(mediaHint ? 'gallery' : 'camera');
  const [editorOrigin, setEditorOrigin] = useState<Screen>('camera');
  const [facing, setFacing] = useState<Facing>('environment');
  const [mode, setMode] = useState<Mode>('video');
  const [filterId, setFilterId] = useState('original');
  const [effectId, setEffectId] = useState('none');
  const [beauty, setBeauty] = useState(false);
  const [flash, setFlash] = useState(false);
  const [torchSupported, setTorchSupported] = useState<boolean | null>(null);
  const [speed, setSpeed] = useState(1);
  const [timer, setTimer] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [recording, setRecording] = useState(false);
  const [clips, setClips] = useState<GalleryItem[]>([]);
  const [sessionMedia, setSessionMedia] = useState<GalleryItem[]>([]);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [combine, setCombine] = useState(false);
  const [music, setMusic] = useState<MusicSelection | null>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [frameSize, setFrameSize] = useState({ width: 720, height: 1280 });

  const filterCss = useMemo(() => resolveFilterCss(filterId, beauty), [beauty, filterId]);

  useEffect(() => {
    optionsRef.current = { filterCss, effectId, mirror: facing === 'user' };
  }, [effectId, facing, filterCss]);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setFlash(false);
    setTorchSupported(null);
  }, []);

  const startStream = useCallback(
    async (nextFacing: Facing) => {
      stopStream();
      setStatus('loading');
      setErrorMessage('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage('This browser cannot open the camera. Use Upload to pick media instead.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: {
            facingMode: { ideal: nextFacing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30, max: 30 },
          },
        });
        streamRef.current = stream;

        const track = stream.getVideoTracks()[0];
        try {
          const capabilities = track.getCapabilities?.() as
            | (MediaTrackCapabilities & {
                zoom?: { min: number; max: number };
                focusMode?: string[];
              })
            | undefined;
          if (capabilities?.zoom && typeof capabilities.zoom.min === 'number') {
            await track.applyConstraints({
              advanced: [{ zoom: capabilities.zoom.min } as unknown as MediaTrackConstraintSet],
            });
          }
          if (capabilities?.focusMode?.includes('continuous')) {
            await track.applyConstraints({
              advanced: [{ focusMode: 'continuous' } as unknown as MediaTrackConstraintSet],
            });
          }
        } catch {
          /* device does not expose zoom or focus controls */
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.muted = true;
          await video.play().catch(() => undefined);
        }

        const settings = track.getSettings();
        const sourceWidth = settings.width ?? video?.videoWidth ?? 1280;
        const sourceHeight = settings.height ?? video?.videoHeight ?? 720;
        const shrink = Math.min(1, MAX_SHORT_SIDE / Math.min(sourceWidth, sourceHeight));
        setFrameSize({
          width: Math.round(sourceWidth * shrink),
          height: Math.round(sourceHeight * shrink),
        });
        setStatus('ready');
      } catch (error) {
        const name = error instanceof DOMException ? error.name : '';
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setStatus('denied');
          setErrorMessage(
            'Camera and microphone access is blocked. Allow access in your browser or phone settings, then try again.',
          );
        } else {
          setStatus('error');
          setErrorMessage(
            error instanceof Error ? error.message : 'Could not start the camera on this device.',
          );
        }
      }
    },
    [stopStream],
  );

  useEffect(() => {
    if (screen !== 'camera') return;
    void startStream(facing);
    return () => {
      stopStream();
    };
  }, [facing, screen, startStream, stopStream]);

  useEffect(() => {
    if (screen === 'camera') return;
    stopStream();
  }, [screen, stopStream]);

  useEffect(() => {
    if (status !== 'ready') {
      setTorchSupported(null);
      return;
    }
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const capabilities = track.getCapabilities?.() as
      | (MediaTrackCapabilities & { torch?: boolean })
      | undefined;
    setTorchSupported(Boolean(capabilities?.torch));
  }, [status, facing]);

  const toggleFlash = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) {
      toast.error('Camera is not ready yet.');
      return;
    }
    const capabilities = track.getCapabilities?.() as
      | (MediaTrackCapabilities & { torch?: boolean })
      | undefined;
    if (!capabilities?.torch) {
      setTorchSupported(false);
      toast.error('Flashlight is not supported on this device or browser.');
      return;
    }
    const next = !flash;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
      });
      setFlash(next);
      setTorchSupported(true);
    } catch {
      setFlash(false);
      setTorchSupported(false);
      toast.error('Could not switch the flashlight on this device.');
    }
  };

  useEffect(() => {
    if (screen !== 'camera' || status !== 'ready') return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let last = 0;
    const loop = (time: number) => {
      if (time - last >= 33) {
        last = time;
        drawStudioFrame(ctx, video, {
          ...optionsRef.current,
          width: canvas.width,
          height: canvas.height,
        });
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [screen, status]);

  const stopTick = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const startTick = useCallback(() => {
    stopTick();
    tickRef.current = window.setInterval(() => setElapsed((prev) => prev + 1), 1000);
  }, [stopTick]);

  const addClip = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    const id = `clip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    void probeDuration(file).then((duration) => {
      setClips((prev) => [...prev, { id, file, url, kind: 'video', duration }]);
    });
  }, []);

  const stopClip = useCallback(() => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    setRecording(false);
    stopTick();
  }, [stopTick]);

  const startClip = useCallback(() => {
    const stream = streamRef.current;
    const canvas = canvasRef.current;
    if (!stream || !canvas) return;

    const canvasStream = canvas.captureStream(30);
    stream.getAudioTracks().forEach((track) => canvasStream.addTrack(track));

    const mime = pickMime();
    const bitrate = bitrateFor(canvas.height);
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(
        canvasStream,
        mime ? { mimeType: mime, videoBitsPerSecond: bitrate } : { videoBitsPerSecond: bitrate },
      );
    } catch {
      canvasStream.getTracks().forEach((track) => track.stop());
      toast.error('Recording is not supported on this device');
      return;
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      canvasStream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      if (blob.size === 0) return;
      const extension = blob.type.includes('mp4') ? 'mp4' : 'webm';
      addClip(new File([blob], `clip-${Date.now()}.${extension}`, { type: blob.type || 'video/webm' }));
    };

    recorder.start(500);
    recorderRef.current = recorder;
    setRecording(true);
    setElapsed(0);
    startTick();
  }, [addClip, startTick]);

  useEffect(() => {
    if (recording && elapsed >= MAX_SECONDS) stopClip();
  }, [elapsed, recording, stopClip]);

  const capturePhoto = useCallback(async () => {
    const stream = streamRef.current;
    const canvas = canvasRef.current;
    if (!stream || !canvas) return;

    let bitmap: ImageBitmap | null = null;
    try {
      const Capture = (
        window as unknown as {
          ImageCapture?: new (track: MediaStreamTrack) => { takePhoto: () => Promise<Blob> };
        }
      ).ImageCapture;
      if (Capture) {
        const capture = new Capture(stream.getVideoTracks()[0]);
        const blob = await capture.takePhoto();
        bitmap = await createImageBitmap(blob);
      }
    } catch {
      bitmap = null;
    }

    const width = bitmap?.width ?? canvas.width;
    const height = bitmap?.height ?? canvas.height;
    const output = document.createElement('canvas');
    output.width = width;
    output.height = height;
    const ctx = output.getContext('2d');
    if (!ctx) {
      bitmap?.close();
      return;
    }
    ctx.filter = filterCss;
    if (facing === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    if (bitmap) ctx.drawImage(bitmap, 0, 0, width, height);
    else ctx.drawImage(canvas, 0, 0, width, height);
    bitmap?.close();

    output.toBlob(
      (blob) => {
        if (!blob) {
          toast.error('Could not capture the photo');
          return;
        }
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const item: GalleryItem = {
          id: `photo-${Date.now()}`,
          file,
          url: URL.createObjectURL(blob),
          kind: 'image',
        };
        setEditorOrigin('camera');
        setCombine(false);
        setItems([item]);
        setScreen('editor');
      },
      'image/jpeg',
      0.95,
    );
  }, [facing, filterCss]);

  const runCountdown = useCallback(async () => {
    for (let remaining = timer; remaining > 0; remaining -= 1) {
      setCountdown(remaining);
      await new Promise((resolve) => window.setTimeout(resolve, 1000));
    }
    setCountdown(null);
    startClip();
  }, [startClip, timer]);

  const handleRecord = () => {
    if (mode === 'photo') {
      void capturePhoto();
      return;
    }
    if (recording) {
      stopClip();
      return;
    }
    if (timer > 0) {
      void runCountdown();
      return;
    }
    startClip();
  };

  useEffect(() => {
    if (recording || mode !== 'video' || clips.length === 0) return;
    setEditorOrigin('camera');
    setCombine(false);
    setItems([clips[clips.length - 1]]);
    setScreen('editor');
  }, [clips, mode, recording]);

  const openMultiEditor = () => {
    if (clips.length === 0) return;
    setEditorOrigin('camera');
    setCombine(true);
    setItems(clips);
    setScreen('editor');
  };

  const handlePicked = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const picked: GalleryItem[] = [];
    for (const file of Array.from(files)) {
      const kind: 'image' | 'video' = file.type.startsWith('video') ? 'video' : 'image';
      picked.push({
        id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        url: URL.createObjectURL(file),
        kind,
      });
    }
    setSessionMedia((prev) => [...picked, ...prev]);
    const videos = picked.filter((item) => item.kind === 'video');
    if (videos.length > 0) {
      void Promise.all(
        videos.map(async (item) => ({ id: item.id, duration: await probeDuration(item.file) })),
      ).then((results) => {
        setSessionMedia((prev) =>
          prev.map((item) => {
            const match = results.find((result) => result.id === item.id);
            return match ? { ...item, duration: match.duration } : item;
          }),
        );
      });
    }
  };

  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio) return;
    if (music && screen === 'camera') {
      audio.src = music.track.audio_url;
      audio.currentTime = music.start;
      audio.volume = music.volume;
      audio.loop = true;
      void audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [music, screen]);

  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      stopTick();
      stopStream();
    },
    [stopStream, stopTick],
  );

  const switchMode = (next: Mode) => {
    if (recording) stopClip();
    setMode(next);
    setPanel(null);
  };

  if (screen === 'editor' && items.length > 0) {
    return (
      <StudioEditor
        items={items}
        combine={combine}
        intent={intent}
        initialMusic={music}
        onBack={() => {
          setScreen(editorOrigin);
          setItems([]);
          setClips([]);
        }}
        onPublished={onClose}
        onItemsChange={setItems}
      />
    );
  }

  if (screen === 'gallery') {
    return (
      <>
        <MediaGallery
          items={sessionMedia}
          initialTab={mediaHint === 'video' ? 'videos' : mediaHint === 'photo' ? 'photos' : 'all'}
          onOpenNative={(kind) =>
            kind === 'photo' ? photoInput.current?.click() : videoInput.current?.click()
          }
          onCancel={() => setScreen('camera')}
          onNext={(selected) => {
            setEditorOrigin('gallery');
            setCombine(false);
            setItems(selected);
            setScreen('editor');
          }}
        />
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            handlePicked(event.target.files);
            event.target.value = '';
          }}
        />
        <input
          ref={videoInput}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={(event) => {
            handlePicked(event.target.files);
            event.target.value = '';
          }}
        />
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-black text-white">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl"
      />
      <canvas
        ref={canvasRef}
        width={frameSize.width}
        height={frameSize.height}
        className="absolute inset-0 h-full w-full object-contain"
      />
      <audio ref={musicAudioRef} className="hidden" />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/80" />

      {status !== 'ready' ? (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-8 text-center">
          {status === 'loading' ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-white/70" />
              <p className="mt-3 text-sm text-white/70">Starting camera…</p>
            </>
          ) : (
            <>
              <p className="text-base font-semibold">
                {status === 'denied' ? 'Camera access needed' : 'Camera unavailable'}
              </p>
              <p className="mt-2 max-w-sm text-sm text-white/70">{errorMessage}</p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => void startStream(facing)}
                  className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('gallery')}
                  className="rounded-full border border-white/30 px-6 py-2.5 text-sm font-semibold"
                >
                  Upload from device
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      <div className="relative z-10 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <button
          type="button"
          aria-label="Close camera"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 ring-1 ring-white/15 backdrop-blur-sm transition-transform active:scale-90"
        >
          <X className="h-5 w-5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => setMusicOpen(true)}
          className="flex max-w-[58%] items-center gap-2 rounded-full bg-black/35 px-4 py-2 text-sm font-semibold ring-1 ring-white/15 backdrop-blur-sm transition-transform active:scale-95"
        >
          <Music2 className="h-4 w-4 shrink-0" strokeWidth={1.9} />
          <span className="truncate">{music ? music.track.title : 'Sounds'}</span>
        </button>
        <button
          type="button"
          aria-label={flash ? 'Turn flash off' : 'Turn flash on'}
          aria-pressed={flash}
          onClick={() => void toggleFlash()}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full ring-1 backdrop-blur-sm transition-transform active:scale-90',
            flash
              ? 'bg-compete-gold text-compete-navy ring-compete-gold/60'
              : 'bg-black/35 text-white ring-white/15',
            torchSupported === false && 'opacity-60',
          )}
        >
          {flash ? <Zap className="h-5 w-5" strokeWidth={1.9} /> : <ZapOff className="h-5 w-5" strokeWidth={1.9} />}
        </button>
      </div>

      <div className="absolute left-3 top-[42%] z-10 flex -translate-y-1/2 flex-col gap-5">
        <RailButton
          icon={Gauge}
          label={`${speed}x`}
          active={panel === 'speed'}
          onClick={() => setPanel(panel === 'speed' ? null : 'speed')}
        />
        <RailButton
          icon={Wand2}
          label="Filters"
          active={panel === 'filter'}
          onClick={() => setPanel(panel === 'filter' ? null : 'filter')}
        />
        <RailButton
          icon={Sparkles}
          label="Beauty"
          active={beauty}
          onClick={() => setBeauty((prev) => !prev)}
        />
      </div>

      <div className="absolute right-3 top-[42%] z-10 flex -translate-y-1/2 flex-col gap-5">
        <RailButton
          icon={Timer}
          label={timer === 0 ? 'Timer' : `${timer}s`}
          active={panel === 'timer'}
          onClick={() => setPanel(panel === 'timer' ? null : 'timer')}
        />
        <RailButton
          icon={Layers}
          label="Effects"
          active={panel === 'effect'}
          onClick={() => setPanel(panel === 'effect' ? null : 'effect')}
        />
        <RailButton
          icon={SwitchCamera}
          label="Flip"
          disabled={recording}
          onClick={() => setFacing((prev) => (prev === 'user' ? 'environment' : 'user'))}
        />
      </div>

      <div className="relative z-10 mt-auto pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {recording ? (
          <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            <span>
              {String(Math.floor(elapsed / 60)).padStart(2, '0')}:
              {String(elapsed % 60).padStart(2, '0')}
            </span>
          </div>
        ) : null}

        {panel ? (
          <div className="mb-3 px-4">
            <div className="flex gap-2 overflow-x-auto rounded-2xl bg-black/45 p-2 ring-1 ring-white/10 backdrop-blur-md">
              {panel === 'filter'
                ? STUDIO_FILTERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilterId(item.id)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                        filterId === item.id ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/85',
                      )}
                    >
                      {item.label}
                    </button>
                  ))
                : null}
              {panel === 'effect'
                ? STUDIO_EFFECTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEffectId(item.id)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                        effectId === item.id ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/85',
                      )}
                    >
                      {item.label}
                    </button>
                  ))
                : null}
              {panel === 'speed'
                ? SPEEDS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSpeed(item)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                        speed === item ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/85',
                      )}
                    >
                      {item}x
                    </button>
                  ))
                : null}
              {panel === 'timer'
                ? TIMERS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTimer(item)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                        timer === item ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/85',
                      )}
                    >
                      {item === 0 ? 'Off' : `${item}s`}
                    </button>
                  ))
                : null}
            </div>
          </div>
        ) : null}

        {mode === 'multi' && clips.length > 0 ? (
          <div className="mb-3 flex items-center gap-2 overflow-x-auto px-4">
            {clips.map((clip) => (
              <div key={clip.id} className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/20">
                <video src={clip.url} muted playsInline className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label="Delete clip"
                  onClick={() => setClips((prev) => prev.filter((item) => item.id !== clip.id))}
                  className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/70"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mb-4 flex items-center justify-center gap-7">
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => switchMode(item.key)}
              className={cn(
                'flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide transition-colors',
                mode === item.key ? 'text-white' : 'text-white/45',
              )}
            >
              <item.icon className="h-3.5 w-3.5" strokeWidth={2} />
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-7">
          <button
            type="button"
            aria-label="Open gallery to upload"
            onClick={() => setScreen('gallery')}
            className="flex w-16 flex-col items-center gap-1.5 transition-transform duration-150 active:scale-90"
          >
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/25 backdrop-blur-sm">
              <ImageIcon className="h-5 w-5" strokeWidth={1.9} />
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                <Upload className="h-2.5 w-2.5 text-primary-foreground" strokeWidth={2.6} />
              </span>
            </span>
            <span className="text-[10px] font-medium leading-none text-white/85">Upload</span>
          </button>

          <button
            type="button"
            aria-label={
              mode === 'photo' ? 'Take photo' : recording ? 'Stop recording' : 'Start recording'
            }
            onClick={handleRecord}
            disabled={status !== 'ready'}
            className="flex h-[76px] w-[76px] items-center justify-center rounded-full ring-[3px] ring-white/90 transition-transform duration-150 active:scale-95 disabled:opacity-40"
          >
            <span
              className={cn(
                'transition-all duration-200',
                mode === 'photo'
                  ? 'h-[62px] w-[62px] rounded-full bg-white'
                  : recording
                    ? 'h-7 w-7 rounded-lg bg-red-500'
                    : 'h-[62px] w-[62px] rounded-full bg-red-500',
              )}
            />
          </button>

          <div className="flex w-16 justify-center">
            {mode === 'multi' && clips.length > 0 && !recording ? (
              <button
                type="button"
                aria-label="Finish multi-clip recording"
                onClick={openMultiEditor}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground transition-transform duration-150 active:scale-90"
              >
                <Check className="h-5 w-5" strokeWidth={2.2} />
              </button>
            ) : (
              <span className="h-12 w-12" />
            )}
          </div>
        </div>
      </div>

      {countdown !== null ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40">
          <span className="text-7xl font-bold">{countdown}</span>
        </div>
      ) : null}

      <MusicPicker
        open={musicOpen}
        onOpenChange={setMusicOpen}
        onSelect={(selection) => {
          setMusic(selection);
          setMusicOpen(false);
        }}
        context={intent === 'story' ? 'story' : 'post'}
      />
    </div>
  );
}
