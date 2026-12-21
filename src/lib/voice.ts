export const MAX_VOICE_MS = 120_000;
export const WAVEFORM_BARS = 40;

const MIME_CANDIDATES = [
  { mime: 'audio/webm;codecs=opus', ext: 'webm' },
  { mime: 'audio/webm', ext: 'webm' },
  { mime: 'audio/mp4', ext: 'm4a' },
  { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
];

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function pickRecorderMime(): { mime: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate.mime)) return candidate;
  }
  return null;
}

export function extensionForMime(mime: string): string {
  const base = mime.split(';')[0];
  if (base === 'audio/mp4') return 'm4a';
  if (base === 'audio/ogg') return 'ogg';
  if (base === 'audio/mpeg') return 'mp3';
  return 'webm';
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Scale a raw RMS sample into a bar height that reads well at 28-40px tall. */
export function liveBarHeight(rms: number): number {
  return Math.max(10, Math.min(100, Math.round(rms * 320)));
}

/**
 * Downsample collected RMS samples into a fixed number of bars and normalise so
 * quiet recordings still show a readable shape. Stored with the message so the
 * player never has to decode audio just to draw the waveform.
 */
export function normalizeWaveform(samples: number[], bars = WAVEFORM_BARS): number[] {
  if (samples.length === 0) return new Array(bars).fill(18);
  const out: number[] = [];
  const step = samples.length / bars;
  for (let i = 0; i < bars; i += 1) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let peak = 0;
    for (let j = start; j < end && j < samples.length; j += 1) {
      if (samples[j] > peak) peak = samples[j];
    }
    out.push(peak);
  }
  const max = Math.max(...out, 0.0001);
  return out.map((value) => Math.max(12, Math.round((value / max) * 100)));
}

/** Stable pseudo-waveform for messages saved before waveforms were recorded. */
export function fallbackWaveform(seed: string, bars = WAVEFORM_BARS): number[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const out: number[] = [];
  for (let i = 0; i < bars; i += 1) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    out.push(25 + (hash % 60));
  }
  return out;
}

export function describeMicError(error: unknown): string {
  const name = (error as { name?: string } | null)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Microphone access is blocked. Allow it in your browser settings, then try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was found on this device.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone is being used by another app. Close it and try again.';
  }
  if (name === 'OverconstrainedError') {
    return 'This microphone cannot be used for recording.';
  }
  return 'Voice recording could not start. Please try again.';
}
