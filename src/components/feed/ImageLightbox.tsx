import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxImage {
  url: string;
  alt?: string;
}

/**
 * Full-screen image viewer with pinch-zoom, double-tap zoom, swipe between
 * images and swipe-down to dismiss. Gestures are separated by intent: two
 * fingers always pinch, one finger pans only while zoomed, and a single finger
 * at 1x is reserved for horizontal paging and vertical dismissal.
 */
export function ImageLightbox({
  images,
  startIndex,
  open,
  onOpenChange,
}: {
  images: LightboxImage[];
  startIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pinchStart = useRef<{ distance: number; scale: number } | null>(null);
  const panStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);

  const reset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!open) return;
    setIndex(Math.min(Math.max(startIndex, 0), Math.max(images.length - 1, 0)));
    reset();
  }, [open, startIndex, images.length, reset]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
      if (event.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, images.length - 1));
      if (event.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, images.length, onOpenChange]);

  if (!open || images.length === 0) return null;

  const current = images[index];

  const spread = (touches: React.TouchList) =>
    Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

  const onTouchStart = (event: React.TouchEvent) => {
    if (event.touches.length === 2) {
      pinchStart.current = { distance: spread(event.touches), scale };
      panStart.current = null;
      swipeStart.current = null;
      return;
    }
    if (event.touches.length === 1) {
      const touch = event.touches[0];
      if (scale > 1) {
        panStart.current = { x: touch.clientX, y: touch.clientY, ox: offset.x, oy: offset.y };
      } else {
        swipeStart.current = { x: touch.clientX, y: touch.clientY };
      }
    }
  };

  const onTouchMove = (event: React.TouchEvent) => {
    if (event.touches.length === 2 && pinchStart.current) {
      const next = (spread(event.touches) / pinchStart.current.distance) * pinchStart.current.scale;
      setScale(Math.min(Math.max(next, 1), 4));
      return;
    }
    if (event.touches.length === 1 && panStart.current) {
      const touch = event.touches[0];
      setOffset({
        x: panStart.current.ox + (touch.clientX - panStart.current.x),
        y: panStart.current.oy + (touch.clientY - panStart.current.y),
      });
    }
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    if (event.touches.length === 0) {
      pinchStart.current = null;
      panStart.current = null;
    }
    if (!swipeStart.current || event.changedTouches.length !== 1) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeStart.current.x;
    const dy = touch.clientY - swipeStart.current.y;
    swipeStart.current = null;

    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      setIndex((i) => (dx < 0 ? Math.min(i + 1, images.length - 1) : Math.max(i - 1, 0)));
      reset();
      return;
    }
    if (Math.abs(dy) > 90 && Math.abs(dy) > Math.abs(dx)) {
      onOpenChange(false);
      return;
    }

    const now = Date.now();
    if (now - lastTap.current < 300) {
      setScale((prev) => (prev > 1 ? 1 : 2.5));
      setOffset({ x: 0, y: 0 });
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      className="fixed inset-0 z-[60] flex flex-col bg-black"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className="flex items-center justify-between px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <span className="text-xs font-medium text-white/70">
          {images.length > 1 ? `${index + 1} / ${images.length}` : ''}
        </span>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close image viewer"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <img
          src={current.url}
          alt={current.alt ?? 'Post image'}
          draggable={false}
          decoding="async"
          className="max-h-full max-w-full select-none object-contain transition-transform duration-150"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
        />
        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => {
                setIndex((i) => Math.max(i - 1, 0));
                reset();
              }}
              disabled={index === 0}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30 md:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIndex((i) => Math.min(i + 1, images.length - 1));
                reset();
              }}
              disabled={index === images.length - 1}
              aria-label="Next image"
              className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30 md:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>

      <p className="px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2 text-center text-[11px] text-white/50">
        Double-tap to zoom · Pinch to zoom · Swipe to browse
      </p>
    </div>
  );
}
