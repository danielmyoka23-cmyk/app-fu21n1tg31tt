import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, FolderOpen, Image as ImageIcon, Loader2, Play, Video as VideoIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GalleryItem {
  id: string;
  file: File;
  url: string;
  kind: 'image' | 'video';
  duration?: number;
}

type Tab = 'all' | 'photos' | 'videos' | 'albums';

const PAGE_SIZE = 24;

function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return '';
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function MediaGallery({
  items,
  initialTab = 'all',
  onOpenNative,
  onCancel,
  onNext,
}: {
  items: GalleryItem[];
  initialTab?: Tab;
  onOpenNative: (kind: 'photo' | 'video') => void;
  onCancel: () => void;
  onNext: (selected: GalleryItem[]) => void;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [selected, setSelected] = useState<string[]>([]);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (tab === 'photos') return items.filter((item) => item.kind === 'image');
    if (tab === 'videos') return items.filter((item) => item.kind === 'video');
    return items;
  }, [items, tab]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [tab]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible((prev) => (prev < filtered.length ? prev + PAGE_SIZE : prev));
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [filtered.length]);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));
  };

  const selectedItems = items.filter((item) => selected.includes(item.id));
  const shown = filtered.slice(0, visible);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-2">
        <button
          type="button"
          aria-label="Close gallery"
          onClick={onCancel}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
        <p className="text-sm font-semibold">Select media</p>
        <button
          type="button"
          onClick={() => onNext(selectedItems)}
          disabled={selectedItems.length === 0}
          className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40"
        >
          Next{selectedItems.length > 0 ? ` (${selectedItems.length})` : ''}
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto px-4 pb-2">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'photos', label: 'Photos' },
            { key: 'videos', label: 'Videos' },
            { key: 'albums', label: 'Albums' },
          ] as { key: Tab; label: string }[]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold',
              tab === item.key ? 'bg-white text-black' : 'bg-white/10 text-white/80',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        {tab === 'albums' ? (
          <div className="grid grid-cols-2 gap-2 p-3">
            <button
              type="button"
              onClick={() => onOpenNative('photo')}
              className="flex flex-col items-center gap-2 rounded-xl border border-white/15 bg-white/5 py-8"
            >
              <ImageIcon className="h-7 w-7 text-white/80" />
              <span className="text-xs font-semibold">Photos album</span>
              <span className="text-[10px] text-white/50">Open device gallery</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenNative('video')}
              className="flex flex-col items-center gap-2 rounded-xl border border-white/15 bg-white/5 py-8"
            >
              <VideoIcon className="h-7 w-7 text-white/80" />
              <span className="text-xs font-semibold">Videos album</span>
              <span className="text-[10px] text-white/50">Open device gallery</span>
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-8 py-16 text-center">
            <FolderOpen className="h-10 w-10 text-white/40" />
            <p className="mt-3 text-sm font-semibold">No media here yet</p>
            <p className="mt-1 max-w-xs text-xs text-white/50">
              Open your device gallery to pick photos and videos. They will appear here as thumbnails
              so you can select several at once.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => onOpenNative('photo')}
                className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                Photos
              </button>
              <button
                type="button"
                onClick={() => onOpenNative('video')}
                className="rounded-full border border-white/30 px-4 py-2 text-xs font-semibold"
              >
                Videos
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1">
              {shown.map((item) => {
                const position = selected.indexOf(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggle(item.id)}
                    className="relative aspect-square overflow-hidden bg-neutral-900"
                  >
                    {item.kind === 'image' ? (
                      <img
                        src={item.url}
                        alt="Device media thumbnail"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <>
                        <video
                          src={item.url}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded bg-black/60 px-1 py-0.5 text-[10px] font-medium">
                          <Play className="h-2.5 w-2.5" />
                          {formatDuration(item.duration)}
                        </span>
                      </>
                    )}
                    <span
                      className={cn(
                        'absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold',
                        position >= 0
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-white/70 bg-black/30 text-transparent',
                      )}
                    >
                      {position >= 0 ? position + 1 : <Check className="h-3 w-3 opacity-0" />}
                    </span>
                  </button>
                );
              })}
            </div>
            {visible < filtered.length ? (
              <div ref={sentinelRef} className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-white/50" />
              </div>
            ) : null}
          </>
        )}
      </div>

      {selectedItems.length > 0 ? (
        <div className="border-t border-white/10 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {selectedItems.map((item) => (
              <div key={item.id} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md">
                {item.kind === 'image' ? (
                  <img decoding="async" src={item.url} alt="Selected media" className="h-full w-full object-cover" />
                ) : (
                  <video src={item.url} muted playsInline className="h-full w-full object-cover" />
                )}
                <button
                  type="button"
                  aria-label="Remove from selection"
                  onClick={() => toggle(item.id)}
                  className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/70"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
