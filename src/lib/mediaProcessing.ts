import { drawStudioFrame } from '@/components/create/filters';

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

export interface RenderOptions {
  speed: number;
  trimStart: number;
  trimEnd: number | null;
  filterCss: string;
  effectId: string;
  mirror: boolean;
  originalVolume: number;
}

export const DEFAULT_RENDER_OPTIONS: RenderOptions = {
  speed: 1,
  trimStart: 0,
  trimEnd: null,
  filterCss: 'none',
  effectId: 'none',
  mirror: false,
  originalVolume: 1,
};

function extensionFor(type: string): string {
  return type.includes('mp4') ? 'mp4' : 'webm';
}

export function probeDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = url;
    const done = (value: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) ? video.duration : 0);
    video.onerror = () => done(0);
    window.setTimeout(() => done(0), 4000);
  });
}

/**
 * Renders one or more clips into a single video file, applying trim, speed,
 * filter, effect and mirroring in one pass. Returns the first clip unchanged
 * when no processing is required, and falls back to the first clip if the
 * device cannot complete the pass.
 */
export async function renderVideo(clips: File[], options: RenderOptions): Promise<File> {
  if (clips.length === 0) throw new Error('No clips to render');
  const speed = options.speed > 0 ? options.speed : 1;
  const needsWork =
    clips.length > 1 ||
    speed !== 1 ||
    options.trimStart > 0 ||
    options.trimEnd !== null ||
    options.filterCss !== 'none' ||
    options.effectId !== 'none' ||
    options.mirror ||
    options.originalVolume !== 1;

  if (!needsWork) return clips[0];
  if (typeof MediaRecorder === 'undefined') return clips[0];

  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return clips[0];

  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';

  const stream = canvas.captureStream(30);
  let audioContext: AudioContext | null = null;
  try {
    audioContext = new AudioContext();
    const source = audioContext.createMediaElementSource(video);
    const destination = audioContext.createMediaStreamDestination();
    source.connect(destination);
    destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  } catch {
    audioContext = null;
  }

  const mime = pickMime();
  const recorder = new MediaRecorder(
    stream,
    mime ? { mimeType: mime, videoBitsPerSecond: 4_000_000 } : { videoBitsPerSecond: 4_000_000 },
  );
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  const finished = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mime || 'video/webm' }));
  });

  let frame = 0;
  const paint = () => {
    drawStudioFrame(ctx, video, {
      filterCss: options.filterCss,
      effectId: options.effectId,
      mirror: options.mirror,
      width: canvas.width,
      height: canvas.height,
    });
    frame = requestAnimationFrame(paint);
  };

  try {
    recorder.start(500);
    for (const clip of clips) {
      const url = URL.createObjectURL(clip);
      video.src = url;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Could not read a clip'));
      });

      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const start = Math.min(options.trimStart, Math.max(0, duration - 0.1));
      const end = options.trimEnd !== null ? Math.min(options.trimEnd, duration) : duration;

      video.currentTime = start;
      video.playbackRate = speed;
      video.volume = Math.min(1, Math.max(0, options.originalVolume));
      paint();
      try {
        await video.play();
      } catch {
        video.muted = true;
        await video.play().catch(() => undefined);
      }

      await new Promise<void>((resolve) => {
        const guard = window.setTimeout(resolve, ((end - start) / speed) * 1000 + 6000);
        const check = () => {
          if (video.ended || video.currentTime >= end) {
            window.clearTimeout(guard);
            resolve();
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      });

      cancelAnimationFrame(frame);
      video.pause();
      URL.revokeObjectURL(url);
    }

    if (recorder.state !== 'inactive') recorder.stop();
    const output = await finished;
    if (output.size === 0) return clips[0];
    const extension = extensionFor(output.type);
    const base = clips[0].name.replace(/\.[^.]+$/, '');
    return new File([output], `${base}.${extension}`, { type: output.type || 'video/webm' });
  } catch {
    return clips[0];
  } finally {
    cancelAnimationFrame(frame);
    stream.getTracks().forEach((track) => track.stop());
    if (audioContext) void audioContext.close();
  }
}

/** Bakes a filter into a still image and returns a new JPEG file. */
export async function renderImage(file: File, filterCss: string): Promise<File> {
  if (filterCss === 'none') return file;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Could not read the image'));
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth || 1080;
    canvas.height = image.naturalHeight || 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.filter = filterCss;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((value) => resolve(value), 'image/jpeg', 0.92);
    });
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
