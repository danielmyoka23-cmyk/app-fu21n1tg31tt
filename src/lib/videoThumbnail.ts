const MAX_WIDTH = 720;
const ANALYSIS_SIZE = 48;
const DARK_THRESHOLD = 26;
const BRIGHT_THRESHOLD = 244;
const CANDIDATE_SECONDS = [1, 1.5, 2, 2.5, 3, 0.6, 4];

export const THUMBNAIL_VERSION = 2;

type FrameStats = { mean: number; variance: number };

function loadVideo(source: File | string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    const objectUrl = typeof source === 'string' ? null : URL.createObjectURL(source);
    const cleanup = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Could not read this video'));
    };
    video.onloadedmetadata = () => {
      cleanup();
      resolve(video);
    };

    video.src = objectUrl ?? (source as string);
    video.load();
  });
}

function seek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      video.removeEventListener('seeked', done);
      video.removeEventListener('error', fail);
      window.setTimeout(resolve, 60);
    };
    const fail = () => {
      video.removeEventListener('seeked', done);
      video.removeEventListener('error', fail);
      reject(new Error('Could not seek this video'));
    };
    video.addEventListener('seeked', done);
    video.addEventListener('error', fail);
    video.currentTime = time;
  });
}

function analyse(video: HTMLVideoElement): FrameStats | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = ANALYSIS_SIZE;
    canvas.height = ANALYSIS_SIZE;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(video, 0, 0, ANALYSIS_SIZE, ANALYSIS_SIZE);
    const { data } = context.getImageData(0, 0, ANALYSIS_SIZE, ANALYSIS_SIZE);

    let sum = 0;
    let sumSquares = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const luminance = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      sum += luminance;
      sumSquares += luminance * luminance;
      count += 1;
    }
    if (!count) return null;
    const mean = sum / count;
    return { mean, variance: Math.max(0, sumSquares / count - mean * mean) };
  } catch {
    return null;
  }
}

function scoreFrame(stats: FrameStats): number {
  if (stats.mean < DARK_THRESHOLD) return -1000 + stats.mean;
  if (stats.mean > BRIGHT_THRESHOLD) return -500 + stats.variance / 100;
  const exposure = 1 - Math.abs(stats.mean - 128) / 128;
  return exposure * 100 + Math.min(stats.variance, 3000) / 30;
}

function candidateTimes(duration: number): number[] {
  const limit = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const times = CANDIDATE_SECONDS.map((value) =>
    limit > 0 ? Math.min(value, Math.max(0, limit - 0.1)) : value,
  );
  return Array.from(new Set(times.map((value) => Math.round(value * 10) / 10))).sort(
    (a, b) => a - b,
  );
}

export async function generateVideoThumbnail(source: File | string): Promise<Blob> {
  const video = await loadVideo(source);
  const times = candidateTimes(video.duration);

  let best: { time: number; score: number } | null = null;
  let fallback: { time: number; score: number } | null = null;

  for (const time of times) {
    try {
      await seek(video, time);
    } catch {
      continue;
    }
    const stats = analyse(video);
    if (!stats) {
      if (!fallback) fallback = { time, score: 0 };
      continue;
    }
    const value = scoreFrame(stats);
    if (!fallback || value > fallback.score) fallback = { time, score: value };
    if (value > 0 && (!best || value > best.score)) best = { time, score: value };
  }

  const chosen = best ?? fallback;
  if (!chosen) throw new Error('Could not read a frame from this video');

  await seek(video, chosen.time);

  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) throw new Error('Video has no visible frame');

  const scale = Math.min(1, MAX_WIDTH / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.85);
  });

  if (!blob) throw new Error('Could not encode the thumbnail');
  return blob;
}

export function thumbnailFile(blob: Blob, name: string): File {
  return new File([blob], name, { type: 'image/jpeg' });
}
