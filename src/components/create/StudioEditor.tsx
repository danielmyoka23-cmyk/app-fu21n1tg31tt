import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Hash,
  Image as ImageIcon,
  Loader2,
  Music2,
  Scissors,
  Trash2,
  Video as VideoIcon,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { createPost, createStory, uploadMedia } from '@/services/api';
import { generateVideoThumbnail, thumbnailFile } from '@/lib/videoThumbnail';
import { renderImage, renderVideo } from '@/lib/mediaProcessing';
import { resolveFilterCss, STUDIO_EFFECTS, STUDIO_FILTERS } from '@/components/create/filters';
import { MusicPicker, type MusicSelection } from '@/components/feed/MusicPicker';
import { MusicPlayer } from '@/components/feed/MusicPlayer';
import type { GalleryItem } from '@/components/create/MediaGallery';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const MAX_LENGTH = 2200;
const SUGGESTIONS = ['#MyChuo', '#CampusLife', '#Tanzania', '#StudentLife'];
const SPEEDS = [0.5, 1, 2, 3];

export function StudioEditor({
  items,
  combine,
  intent,
  initialMusic,
  onBack,
  onPublished,
  onItemsChange,
}: {
  items: GalleryItem[];
  combine: boolean;
  intent: 'post' | 'story';
  initialMusic: MusicSelection | null;
  onBack: () => void;
  onPublished: () => void;
  onItemsChange: (items: GalleryItem[]) => void;
}) {
  const { profile } = useAuth();
  const [step, setStep] = useState<'edit' | 'publish'>('edit');
  const [index, setIndex] = useState(0);
  const [caption, setCaption] = useState('');
  const [music, setMusic] = useState<MusicSelection | null>(initialMusic);
  const [musicOpen, setMusicOpen] = useState(false);
  const [filterId, setFilterId] = useState('original');
  const [effectId, setEffectId] = useState('none');
  const [beauty, setBeauty] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState<number | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  const current = items[Math.min(index, Math.max(0, items.length - 1))];
  const filterCss = useMemo(() => resolveFilterCss(filterId, beauty), [beauty, filterId]);
  const isVideo = current?.kind === 'video';
  const duration = current?.duration ?? 0;

  useEffect(() => {
    if (index > items.length - 1) setIndex(Math.max(0, items.length - 1));
  }, [index, items.length]);

  useEffect(() => {
    const first = items[0];
    if (!first || first.kind !== 'video') {
      setPoster(null);
      return;
    }
    let cancelled = false;
    const video = document.createElement('video');
    video.src = first.url;
    video.muted = true;
    video.playsInline = true;
    video.onloadeddata = () => {
      video.currentTime = 0.1;
    };
    video.onseeked = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      canvas.width = 120;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, 120, 160);
      setPoster(canvas.toDataURL('image/jpeg', 0.6));
    };
    return () => {
      cancelled = true;
    };
  }, [items]);

  const thumbSource = current?.kind === 'image' ? current.url : poster;

  const appendToken = (token: string) => {
    setCaption((prev) => `${prev}${prev.length > 0 && !prev.endsWith(' ') ? ' ' : ''}${token}`);
  };

  const removeItem = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    if (next.length === 0) {
      onBack();
      return;
    }
    onItemsChange(next);
  };

  const moveItem = (from: number, direction: -1 | 1) => {
    const to = from + direction;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onItemsChange(next);
  };

  const publish = async () => {
    if (!profile) return;
    if (!caption.trim()) {
      toast.error('Add a caption before publishing');
      return;
    }
    if (caption.length > MAX_LENGTH) {
      toast.error(`Posts can be up to ${MAX_LENGTH} characters`);
      return;
    }
    setBusy(true);
    try {
      const renderOptions = {
        speed,
        trimStart,
        trimEnd,
        filterCss,
        effectId,
        mirror: false,
        originalVolume: music?.originalVolume ?? 1,
      };

      const outputs: { file: File; kind: 'image' | 'video' }[] = [];
      if (combine) {
        const clips = items.filter((item) => item.kind === 'video').map((item) => item.file);
        if (clips.length === 0) throw new Error('No video clips to publish');
        setProgress({ current: 1, total: 1 });
        outputs.push({ file: await renderVideo(clips, renderOptions), kind: 'video' });
      } else {
        for (let position = 0; position < items.length; position += 1) {
          const item = items[position];
          setProgress({ current: position + 1, total: items.length });
          const file =
            item.kind === 'image'
              ? await renderImage(item.file, filterCss)
              : await renderVideo([item.file], renderOptions);
          outputs.push({ file, kind: item.kind });
        }
      }

      for (let position = 0; position < outputs.length; position += 1) {
        const output = outputs[position];
        setProgress({ current: position + 1, total: outputs.length });
        const bucket = intent === 'story' ? 'stories' : 'posts';
        const mediaUrl = await uploadMedia(bucket, profile.id, output.file);

        if (intent === 'story') {
          await createStory({
            authorId: profile.id,
            mediaUrl,
            mediaType: output.kind,
            caption: caption.trim(),
            musicTrackId: music?.track.id ?? null,
            musicStartSeconds: music?.start ?? 0,
            musicDurationSeconds: music?.duration ?? 15,
            musicVolume: music?.volume ?? 1,
          });
        } else {
          let thumbnailUrl: string | null = null;
          if (output.kind === 'video') {
            try {
              const blob = await generateVideoThumbnail(output.file);
              thumbnailUrl = await uploadMedia(
                'posts',
                profile.id,
                thumbnailFile(blob, `${Date.now()}-thumb.jpg`),
              );
            } catch {
              thumbnailUrl = null;
            }
          }
          await createPost({
            authorId: profile.id,
            content: caption.trim(),
            mediaUrl,
            mediaType: output.kind,
            thumbnailUrl,
            musicTrackId: music?.track.id ?? null,
            musicStartSeconds: music?.start ?? 0,
            musicDurationSeconds: music?.duration ?? 15,
            musicVolume: music?.volume ?? 1,
            isAnonymous: anonymous,
          });
        }
      }

      toast.success(
        intent === 'story'
          ? 'Story shared for the next 24 hours'
          : outputs.length > 1
            ? `${outputs.length} posts published to your campus feed`
            : 'Post published to your campus feed',
      );
      onPublished();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not publish');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-2">
        <button
          type="button"
          aria-label={step === 'edit' ? 'Back to camera' : 'Back to editing'}
          onClick={() => (step === 'edit' ? onBack() : setStep('edit'))}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
        >
          {step === 'edit' ? <X className="h-5 w-5" /> : <ArrowLeft className="h-5 w-5" />}
        </button>
        <p className="text-sm font-semibold">
          {step === 'edit' ? (intent === 'story' ? 'New story' : 'New post') : 'Publish'}
        </p>
        <div className="h-10 w-10" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-lg px-4 pb-4">
          <div className="relative overflow-hidden rounded-xl bg-black">
            {current.kind === 'video' ? (
              <video
                key={current.id}
                src={current.url}
                controls
                playsInline
                className="max-h-[46dvh] w-full bg-black object-contain"
                style={{ filter: filterCss }}
              />
            ) : (
              <img decoding="async"
                key={current.id}
                src={current.url}
                alt="Media preview"
                className="max-h-[46dvh] w-full bg-black object-contain"
                style={{ filter: filterCss }}
              />
            )}
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] font-medium uppercase">
              {current.kind === 'video' ? <VideoIcon className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
              {current.kind}
            </span>
            {items.length > 1 ? (
              <div className="absolute bottom-2 left-0 right-0 flex items-center justify-center gap-3">
                <button
                  type="button"
                  aria-label="Previous media"
                  onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                  className="rounded-full bg-black/60 p-1.5"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-[11px] font-semibold">
                  {index + 1} / {items.length}
                </span>
                <button
                  type="button"
                  aria-label="Next media"
                  onClick={() => setIndex((prev) => Math.min(items.length - 1, prev + 1))}
                  className="rounded-full bg-black/60 p-1.5"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </div>

          {step === 'edit' ? (
            <>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {STUDIO_FILTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilterId(item.id)}
                    className="flex w-16 shrink-0 flex-col items-center gap-1"
                  >
                    <span
                      className={cn(
                        'h-16 w-16 overflow-hidden rounded-lg border-2 bg-neutral-800',
                        filterId === item.id ? 'border-primary' : 'border-transparent',
                      )}
                    >
                      {thumbSource ? (
                        <span
                          className="block h-full w-full bg-cover bg-center"
                          style={{
                            backgroundImage: `url(${thumbSource})`,
                            filter: resolveFilterCss(item.id, beauty),
                          }}
                        />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        'text-[10px] font-medium',
                        filterId === item.id ? 'text-primary' : 'text-white/60',
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {STUDIO_EFFECTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEffectId(item.id)}
                    className={cn(
                      'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold',
                      effectId === item.id ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/80',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setBeauty((prev) => !prev)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold',
                    beauty ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/80',
                  )}
                >
                  Beauty
                </button>
              </div>

              {isVideo ? (
                <div className="mt-3 rounded-lg border border-white/15 bg-white/5 p-3">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/60">
                      <Scissors className="h-3.5 w-3.5" /> Trim
                    </p>
                    <span className="text-[11px] text-white/60">
                      {trimStart.toFixed(1)}s – {(trimEnd ?? duration).toFixed(1)}s
                    </span>
                  </div>
                  <label className="mt-2 block text-[10px] text-white/50">
                    Start
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, duration - 0.5)}
                      step={0.1}
                      value={trimStart}
                      onChange={(event) => setTrimStart(Number(event.target.value))}
                      className="mt-1 w-full accent-primary"
                    />
                  </label>
                  <label className="mt-1 block text-[10px] text-white/50">
                    End
                    <input
                      type="range"
                      min={0.5}
                      max={Math.max(0.5, duration)}
                      step={0.1}
                      value={trimEnd ?? duration}
                      onChange={(event) => setTrimEnd(Number(event.target.value))}
                      className="mt-1 w-full accent-primary"
                    />
                  </label>
                  <div className="mt-2 flex gap-2">
                    {SPEEDS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSpeed(item)}
                        className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-semibold',
                          speed === item ? 'bg-primary text-primary-foreground' : 'bg-white/10 text-white/70',
                        )}
                      >
                        {item}x
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <Textarea
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="Write a caption, add #hashtags and @mentions"
                maxLength={MAX_LENGTH}
                rows={3}
                className="mt-3 border-white/20 bg-white/5 px-3 text-white placeholder:text-white/40"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-white/50">
                <span>Tap a tag to add it</span>
                <span>
                  {caption.length}/{MAX_LENGTH}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {SUGGESTIONS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => appendToken(tag)}
                    className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium text-white/80"
                  >
                    {tag}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => appendToken('@')}
                  className="flex items-center gap-1 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium text-white/80"
                >
                  <Hash className="h-3 w-3" />
                  Mention
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => setMusicOpen(true)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <Music2 className="h-4 w-4 shrink-0 text-white/80" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {music ? music.track.title : 'Add music'}
                    </span>
                    <span className="block truncate text-[11px] text-white/50">
                      {music ? music.track.artist : 'Pick a soundtrack'}
                    </span>
                  </span>
                </button>
                {music ? (
                  <button
                    type="button"
                    aria-label="Remove music"
                    onClick={() => setMusic(null)}
                    className="shrink-0 rounded-full p-1 text-white/60"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              {music ? (
                <div className="mt-2">
                  <MusicPlayer
                    track={music.track}
                    start={music.start}
                    duration={music.duration}
                    volume={music.volume}
                    groupId="studio-editor"
                  />
                </div>
              ) : null}

              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {items.map((item, position) => (
                  <div key={item.id} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md">
                    {item.kind === 'image' ? (
                      <img decoding="async" src={item.url} alt="Selected media" className="h-full w-full object-cover" />
                    ) : (
                      <video src={item.url} muted playsInline className="h-full w-full object-cover" />
                    )}
                    <button
                      type="button"
                      aria-label="Remove media"
                      onClick={() => removeItem(item.id)}
                      className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/70"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 flex justify-between bg-black/60">
                      <button
                        type="button"
                        aria-label="Move earlier"
                        onClick={() => moveItem(position, -1)}
                        className="px-1 text-[10px]"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="Move later"
                        onClick={() => moveItem(position, 1)}
                        className="px-1 text-[10px]"
                      >
                        ›
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="rounded-lg border border-white/15 bg-white/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">Caption</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                  {caption.trim() || 'No caption'}
                </p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">Destination</p>
                <p className="mt-1 text-sm capitalize">
                  {intent === 'story' ? 'Story · expires in 24 hours' : 'Campus feed post'}
                </p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">Media</p>
                <p className="mt-1 text-sm">
                  {combine
                    ? `${items.length} clips combined into one video`
                    : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
                </p>
              </div>
              <div className="rounded-lg border border-white/15 bg-white/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">Music</p>
                <p className="mt-1 truncate text-sm">
                  {music ? `${music.track.title} — ${music.track.artist}` : 'No music'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
        {progress ? (
          <p className="mb-2 text-center text-xs text-white/60">
            Processing {progress.current} of {progress.total}…
          </p>
        ) : null}
        {step === 'publish' && intent === 'post' ? (
          <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Post anonymously</p>
              <p className="text-[11px] leading-snug text-white/60">
                Your name and photo stay hidden. Only the MY CHUO team can see who posted.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={anonymous}
              aria-label="Post anonymously"
              onClick={() => setAnonymous((prev) => !prev)}
              className={cn(
                'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                anonymous ? 'bg-primary' : 'bg-white/25',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
                  anonymous ? 'translate-x-[22px]' : 'translate-x-0.5',
                )}
              />
            </button>
          </div>
        ) : null}
        {step === 'edit' ? (
          <Button
            type="button"
            onClick={() => setStep('publish')}
            className="h-12 w-full gap-2 text-base font-semibold"
          >
            Next
            <Check className="h-5 w-5" />
          </Button>
        ) : (
          <Button
            type="button"
            onClick={publish}
            disabled={busy}
            className="h-12 w-full gap-2 text-base font-semibold"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
            {busy ? 'Publishing…' : intent === 'story' ? 'Share story' : 'Publish post'}
          </Button>
        )}
      </div>

      <MusicPicker
        open={musicOpen}
        onOpenChange={setMusicOpen}
        onSelect={(selection) => {
          setMusic(selection);
          setMusicOpen(false);
        }}
        context={intent === 'story' ? 'story' : 'post'}
        mediaDuration={current?.kind === 'video' ? duration : undefined}
      />
    </div>
  );
}
