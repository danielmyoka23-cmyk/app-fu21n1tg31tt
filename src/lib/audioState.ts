type Listener = (muted: boolean) => void;

let muted = true;
const listeners = new Set<Listener>();

export function getGlobalMuted(): boolean {
  return muted;
}

export function setGlobalMuted(next: boolean): void {
  if (muted === next) return;
  muted = next;
  for (const listener of listeners) listener(muted);
}

export function subscribeGlobalMuted(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let activeAudio: HTMLAudioElement | null = null;

export function claimAudio(element: HTMLAudioElement): void {
  if (activeAudio && activeAudio !== element) activeAudio.pause();
  activeAudio = element;
}

export function releaseAudio(element: HTMLAudioElement): void {
  if (activeAudio === element) activeAudio = null;
}

export function pauseAllAudio(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
}
