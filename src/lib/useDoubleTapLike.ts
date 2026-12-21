import { useCallback, useRef, useState } from 'react';
import { readLikeSound } from '@/lib/chatAppearance';

export interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

let audioContext: AudioContext | null = null;

export function playLikeSound() {
  if (!readLikeSound()) return;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audioContext ??= new Ctor();
    const ctx = audioContext;
    if (ctx.state === 'suspended') void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // Audio is best-effort; a failure must never block the like.
  }
}

const DOUBLE_TAP_MS = 300;

export function useDoubleTapLike({
  liked,
  onLike,
}: {
  liked: boolean;
  onLike: () => void;
}) {
  const [bursts, setBursts] = useState<HeartBurst[]>([]);
  const lastTap = useRef(0);
  const lastTapPos = useRef({ x: 0, y: 0 });
  const seq = useRef(0);
  const singleTapTimer = useRef<number | null>(null);
  const likedRef = useRef(liked);
  likedRef.current = liked;

  const trigger = useCallback(
    (x: number, y: number) => {
      const id = ++seq.current;
      setBursts((prev) => [...prev, { id, x, y }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((burst) => burst.id !== id));
      }, 800);

      // One double-tap can only ever produce one like.
      if (likedRef.current) return;
      likedRef.current = true;
      onLike();
    },
    [onLike],
  );

  const lockVideoSeeking = useCallback((container: HTMLElement) => {
    const video = container.querySelector('video') ?? (container.tagName === 'VIDEO' ? (container as HTMLVideoElement) : null);
    if (!video) return;

    const lockedTime = video.currentTime;
    let lockActive = true;

    const handleSeeking = () => {
      if (!lockActive) return;
      if (Math.abs(video.currentTime - lockedTime) > 0.05) {
        video.currentTime = lockedTime;
      }
    };

    video.addEventListener('seeking', handleSeeking, { passive: false });
    window.setTimeout(() => {
      lockActive = false;
      video.removeEventListener('seeking', handleSeeking);
    }, 450);
  }, []);

  const onPointerUp = useCallback(
    (
      event: React.PointerEvent<HTMLElement>,
      options?: { onSingleTap?: () => void },
    ) => {
      const singleTap = options?.onSingleTap;
      const target = event.target as HTMLElement | null;
      const control = target?.closest('button, a, input, textarea, select, [role="button"]');
      // A tap on a nested control is never a like gesture. The gesture surface
      // itself may carry role="button", so it is exempt from that rule.
      if (control && control !== event.currentTarget) return;

      const now = Date.now();
      const dist = Math.hypot(
        event.clientX - lastTapPos.current.x,
        event.clientY - lastTapPos.current.y,
      );

      if (now - lastTap.current < DOUBLE_TAP_MS && dist < 40) {
        lastTap.current = 0;
        if (singleTapTimer.current) {
          window.clearTimeout(singleTapTimer.current);
          singleTapTimer.current = null;
        }
        event.preventDefault();
        lockVideoSeeking(event.currentTarget);
        const rect = event.currentTarget.getBoundingClientRect();
        trigger(event.clientX - rect.left, event.clientY - rect.top);
      } else {
        lastTap.current = now;
        lastTapPos.current = { x: event.clientX, y: event.clientY };
        if (singleTap) {
          if (singleTapTimer.current) window.clearTimeout(singleTapTimer.current);
          singleTapTimer.current = window.setTimeout(() => {
            singleTapTimer.current = null;
            singleTap();
          }, DOUBLE_TAP_MS);
        }
      }
    },
    [trigger, lockVideoSeeking],
  );

  return { bursts, onPointerUp };
}
