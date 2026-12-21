type MediaElement = HTMLAudioElement | HTMLVideoElement;

export type AudioOwner = 'feed' | 'story' | 'other';

interface Entry {
  element: MediaElement;
  owner: AudioOwner;
  group: string;
}

const entries = new Set<Entry>();

/** The single media element currently allowed to produce sound. */
let activeElement: MediaElement | null = null;

/** Feed autoplay is suspended while an overlay (stories, composer) owns the screen. */
let suspendCount = 0;
let resumeGuard = false;
let guardScrollY = 0;

interface Candidate {
  element: HTMLVideoElement;
  ratio: number;
  order: number;
}

const candidates = new Map<HTMLVideoElement, Candidate>();
let orderSeq = 0;

function find(element: MediaElement): Entry | undefined {
  for (const entry of entries) {
    if (entry.element === element) return entry;
  }
  return undefined;
}

export function registerMedia(
  element: MediaElement,
  owner: AudioOwner,
  group: string,
): () => void {
  const entry: Entry = { element, owner, group };
  entries.add(entry);
  return () => {
    entries.delete(entry);
    element.pause();
    if (activeElement === element) activeElement = null;
  };
}

/**
 * Make `element` the only media element allowed to play. Every other registered
 * element outside the same group is paused immediately, so a video can never
 * keep producing sound behind the one the user is actually watching.
 */
export function claimPlayback(element: MediaElement, owner: AudioOwner, group: string): void {
  for (const entry of entries) {
    if (entry.element === element) continue;
    if (entry.group === group) continue;
    if (!entry.element.paused) entry.element.pause();
  }
  const existing = find(element);
  if (existing) {
    existing.owner = owner;
    existing.group = group;
  } else {
    entries.add({ element, owner, group });
  }
  activeElement = element;
}

export const claimMedia = claimPlayback;

export function releasePlayback(element: MediaElement): void {
  if (activeElement === element) activeElement = null;
}

export function pauseOwner(owner: AudioOwner): void {
  for (const entry of entries) {
    if (entry.owner === owner) entry.element.pause();
  }
}

export function pauseAllMedia(): void {
  for (const entry of entries) entry.element.pause();
  activeElement = null;
  resumeGuard = false;
}

export function pauseOtherVideos(element: HTMLVideoElement): void {
  for (const entry of entries) {
    if (entry.element === element) continue;
    if (entry.element instanceof HTMLVideoElement && !entry.element.paused) {
      entry.element.pause();
    }
  }
}

export function isMediaPlaying(element: MediaElement): boolean {
  return !element.paused;
}

/* ------------------------------------------------------------------ *
 * Feed suspension
 * ------------------------------------------------------------------ */

export function suspendFeedPlayback(): void {
  suspendCount += 1;
  resumeGuard = false;
  pauseOwner('feed');
}

export function resumeFeedPlayback(): void {
  suspendCount = Math.max(0, suspendCount - 1);
  if (suspendCount > 0) return;
  resumeGuard = true;
  guardScrollY = typeof window === 'undefined' ? 0 : window.scrollY;
}

/**
 * Feed autoplay is blocked while an overlay owns the screen, and stays blocked
 * after it closes until the user actually scrolls. A layout shift caused by the
 * overlay unmounting must never restart a video the user left behind.
 */
export function isFeedPlaybackSuspended(): boolean {
  if (suspendCount > 0) return true;
  if (!resumeGuard) return false;
  if (typeof window === 'undefined') return false;
  if (window.scrollY !== guardScrollY) {
    resumeGuard = false;
    return false;
  }
  return true;
}

/* ------------------------------------------------------------------ *
 * Video visibility arbitration
 * ------------------------------------------------------------------ */

export function reportVideoVisibility(element: HTMLVideoElement, ratio: number): void {
  if (ratio < 0.6) {
    candidates.delete(element);
    return;
  }
  const existing = candidates.get(element);
  candidates.set(element, { element, ratio, order: existing?.order ?? orderSeq++ });
}

export function clearVideoVisibility(element: HTMLVideoElement): void {
  candidates.delete(element);
}

/**
 * The video the user is actually looking at. A full-screen element always wins;
 * otherwise the most visible video wins, and ties keep the current owner so a
 * layout shift cannot hand playback to a background video.
 */
export function pickActiveVideo(): HTMLVideoElement | null {
  const list = [...candidates.values()];
  if (list.length === 0) return null;

  const fullscreen = document.fullscreenElement;
  if (fullscreen) {
    for (const candidate of list) {
      if (candidate.element === fullscreen || candidate.element.contains(fullscreen)) {
        return candidate.element;
      }
    }
  }

  list.sort((a, b) => {
    if (Math.abs(a.ratio - b.ratio) > 0.01) return b.ratio - a.ratio;
    const aActive = a.element === activeElement ? 1 : 0;
    const bActive = b.element === activeElement ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    return a.order - b.order;
  });
  return list[0].element;
}
