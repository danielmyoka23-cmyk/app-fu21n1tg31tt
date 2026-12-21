import { useEffect, useRef } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import type { Advertisement } from '@/types/types';
import { recordAdClick, recordAdImpression } from '@/services/api';
import { claimPlayback, registerMedia } from '@/lib/audioController';

export function SponsoredCard({ ad }: { ad: Advertisement }) {
  const ref = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tracked = useRef(false);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    return registerMedia(node, 'feed', `ad:${ad.id}`);
  }, [ad.id]);

  useEffect(() => {
    const node = ref.current;
    if (!node || tracked.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      tracked.current = true;
      void recordAdImpression(ad.id);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !tracked.current) {
            tracked.current = true;
            void recordAdImpression(ad.id);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ad.id]);

  const handleClick = () => {
    void recordAdClick(ad.id);
    if (ad.link_url) window.open(ad.link_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <article
      ref={ref}
      className="overflow-hidden rounded-xl border border-border bg-card"
      aria-label={`Sponsored content from ${ad.sponsor_name}`}
    >
      <div className="flex items-center gap-2 border-b border-border bg-muted px-3 py-1.5">
        <Megaphone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Sponsored
        </span>
        <span className="ml-auto truncate text-[10px] text-muted-foreground">{ad.sponsor_name}</span>
      </div>

      {ad.media_url ? (
        <div className="bg-muted">
          {ad.media_type === 'video' ? (
            <video
              ref={videoRef}
              src={ad.media_url}
              controls
              playsInline
              preload="metadata"
              onPlay={() => {
                const node = videoRef.current;
                if (node) claimPlayback(node, 'feed', `ad:${ad.id}`);
              }}
              className="max-h-[420px] w-full"
            />
          ) : (
            <img decoding="async"
              src={ad.media_url}
              alt={`${ad.title} — sponsored by ${ad.sponsor_name}`}
              loading="lazy"
              className="max-h-[420px] w-full object-cover"
            />
          )}
        </div>
      ) : null}

      <div className="space-y-1.5 p-3">
        <h3 className="text-sm font-bold text-foreground text-balance">{ad.title}</h3>
        {ad.description ? (
          <p className="text-sm text-muted-foreground text-pretty">{ad.description}</p>
        ) : null}
        {ad.link_url ? (
          <button
            type="button"
            onClick={handleClick}
            className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-secondary"
          >
            Learn more
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
