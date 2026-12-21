import { cn } from '@/lib/utils';
import type { StoryGroup } from '@/types/types';

const TILE = 'h-[72px] w-[72px]';

/**
 * Horizontal row of other people's active stories.
 *
 * Each tile shows the real cover media of that person's first active story —
 * a photo for image stories, the first decoded frame for video stories. Profile
 * pictures are never used as a stand-in, so a tile always represents something
 * the viewer can actually open.
 */
export function StoriesTray({
  groups,
  onOpen,
}: {
  groups: StoryGroup[];
  onOpen: (index: number) => void;
}) {
  if (groups.length === 0) return null;

  return (
    <div className="border-b border-border bg-card">
      <div className="no-scrollbar flex gap-3 overflow-x-auto px-3 py-2.5">
        {groups.map((group, index) => {
          const cover = group.stories[0];
          if (!cover) return null;

          return (
            <button
              key={group.author.id}
              type="button"
              onClick={() => onOpen(index)}
              aria-label={`View ${group.author.username}'s story`}
              className="flex w-[72px] shrink-0 flex-col items-center"
            >
              <span
                className={cn(
                  'relative block rounded-[22px] p-[2.5px] transition-transform active:scale-95',
                  TILE,
                  group.allViewed ? 'bg-border' : 'story-ring',
                )}
              >
                <span className="relative block h-full w-full overflow-hidden rounded-[19px] bg-muted">
                  {cover.media_type === 'video' ? (
                    <video
                      src={cover.media_url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={cover.media_url}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  )}

                  {group.stories.length > 1 ? (
                    <span className="absolute right-1 top-1 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white backdrop-blur-sm">
                      {group.stories.length}
                    </span>
                  ) : null}
                </span>
              </span>

              <span className="mt-1.5 w-full truncate text-center text-[11px] font-medium leading-tight text-foreground">
                {group.author.username}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
