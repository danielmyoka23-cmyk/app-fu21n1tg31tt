import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { THUMBNAIL_VERSION, generateVideoThumbnail, thumbnailFile } from '@/lib/videoThumbnail';
import { updatePostThumbnail, uploadMedia } from '@/services/api';

const attempted = new Set<string>();

export function VideoThumb({
  src,
  thumbnailUrl,
  thumbnailVersion = 0,
  postId,
  ownerId,
  alt,
  className,
}: {
  src: string;
  thumbnailUrl?: string | null;
  thumbnailVersion?: number;
  postId?: string;
  ownerId?: string;
  alt: string;
  className?: string;
}) {
  const [thumb, setThumb] = useState<string | null>(thumbnailUrl ?? null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const needsRegeneration = !thumbnailUrl || (thumbnailVersion ?? 0) < THUMBNAIL_VERSION;

  useEffect(() => {
    setThumb(thumbnailUrl ?? null);
  }, [thumbnailUrl]);

  useEffect(() => {
    if (!needsRegeneration || !postId || !ownerId) return;
    const key = `${postId}:${THUMBNAIL_VERSION}`;
    if (attempted.has(key)) return;

    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        attempted.add(key);
        void (async () => {
          try {
            const blob = await generateVideoThumbnail(src);
            const url = await uploadMedia(
              'posts',
              ownerId,
              thumbnailFile(blob, `${postId}-thumb.jpg`),
            );
            await updatePostThumbnail(postId, url, THUMBNAIL_VERSION);
            if (!cancelled) setThumb(url);
          } catch {
            /* keep the existing cover or the live first-frame preview */
          }
        })();
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [needsRegeneration, postId, ownerId, src]);

  return (
    <div
      ref={containerRef}
      className={cn('relative h-full w-full overflow-hidden bg-muted', className)}
    >
      {thumb ? (
        <img decoding="async" src={thumb} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <video
          src={`${src}#t=1.5`}
          preload="metadata"
          muted
          playsInline
          aria-label={alt}
          className="h-full w-full object-cover"
        />
      )}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 backdrop-blur-sm">
          <Play className="h-4 w-4 fill-white text-white" aria-hidden />
        </span>
      </span>
    </div>
  );
}
