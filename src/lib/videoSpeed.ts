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

/**
 * Re-encodes a recorded clip at the requested playback speed by drawing the
 * source video onto a canvas while it plays at `speed`. Audio is routed through
 * an AudioContext so the result keeps its soundtrack. Falls back to the
 * original file whenever the device cannot complete the pass.
 */
export async function applyPlaybackSpeed(file: File, speed: number): Promise<File> {
  if (speed === 1 || typeof MediaRecorder === 'undefined') return file;

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = objectUrl;
  video.playsInline = true;
  video.muted = false;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not read the recording'));
    });

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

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

    let raf = 0;
    const paint = () => {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      raf = requestAnimationFrame(paint);
    };

    video.playbackRate = speed;
    recorder.start(500);
    paint();
    await video.play();

    await new Promise<void>((resolve) => {
      const guard = window.setTimeout(resolve, ((video.duration || 30) / speed) * 1000 + 8000);
      video.onended = () => {
        window.clearTimeout(guard);
        resolve();
      };
    });

    cancelAnimationFrame(raf);
    if (recorder.state !== 'inactive') recorder.stop();
    const output = await finished;
    stream.getTracks().forEach((track) => track.stop());
    if (audioContext) void audioContext.close();

    if (output.size === 0) return file;
    const extension = output.type.includes('mp4') ? 'mp4' : 'webm';
    const base = file.name.replace(/\.[^.]+$/, '');
    return new File([output], `${base}.${extension}`, { type: output.type || 'video/webm' });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
