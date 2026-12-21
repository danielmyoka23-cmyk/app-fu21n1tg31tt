import { useRef, useState } from 'react';
import { Camera, Film, ImagePlus, Loader2, Music2, Video, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { createPost, uploadMedia } from '@/services/api';
import { generateVideoThumbnail, thumbnailFile } from '@/lib/videoThumbnail';
import { MusicPicker, type MusicSelection } from '@/components/feed/MusicPicker';
import { MusicPlayer } from '@/components/feed/MusicPlayer';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Mode = 'text' | 'image' | 'video';

export function CreatePostDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}) {
  const { profile } = useAuth();
  const [mode, setMode] = useState<Mode>('text');
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [music, setMusic] = useState<MusicSelection | null>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const cameraPhotoInput = useRef<HTMLInputElement>(null);
  const cameraVideoInput = useRef<HTMLInputElement>(null);

  const reset = () => {
    setMode('text');
    setContent('');
    setFile(null);
    setPreview(null);
    setMusic(null);
    setAnonymous(false);
  };

  const pickFile = (next: File | null, kind: 'image' | 'video') => {
    if (!next) return;
    if (kind === 'image' && !next.type.startsWith('image/')) {
      toast.error('Please choose an image file');
      return;
    }
    if (kind === 'video' && !next.type.startsWith('video/')) {
      toast.error('Please choose a video file');
      return;
    }
    if (next.size > 50 * 1024 * 1024) {
      toast.error('Files must be 50MB or smaller');
      return;
    }
    setFile(next);
    setMode(kind);
    setPreview(URL.createObjectURL(next));
  };

  const handleSubmit = async () => {
    if (!profile) return;
    if (!content.trim() && !file) {
      toast.error('Add a caption or media before posting');
      return;
    }
    setBusy(true);
    try {
      let mediaUrl: string | null = null;
      let thumbnailUrl: string | null = null;
      if (file) {
        mediaUrl = await uploadMedia('posts', profile.id, file);
        if (mode === 'video') {
          try {
            const blob = await generateVideoThumbnail(file);
            thumbnailUrl = await uploadMedia(
              'posts',
              profile.id,
              thumbnailFile(blob, `${Date.now()}-thumb.jpg`),
            );
          } catch {
            thumbnailUrl = null;
          }
        }
      }
      await createPost({
        authorId: profile.id,
        content: content.trim(),
        mediaUrl,
        mediaType: file ? (mode === 'video' ? 'video' : 'image') : 'text',
        thumbnailUrl,
        musicTrackId: music?.track.id ?? null,
        musicStartSeconds: music?.start ?? 0,
        musicDurationSeconds: music?.duration ?? 15,
        musicVolume: music?.volume ?? 1,
        isAnonymous: anonymous,
      });
      toast.success('Post published');
      reset();
      onOpenChange(false);
      onCreated?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not publish the post');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) reset();
          onOpenChange(next);
        }}
      >
        <DialogContent className="flex max-h-[90dvh] max-w-[calc(100%-2rem)] flex-col overflow-hidden md:max-w-lg">
          <DialogHeader className="shrink-0">
            <DialogTitle>Create a post</DialogTitle>
            <DialogDescription>Share something with students across Tanzania.</DialogDescription>
          </DialogHeader>

          <div className="-mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1">
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                key: 'camera-photo',
                label: 'Take Photo',
                icon: Camera,
                onClick: () => cameraPhotoInput.current?.click(),
              },
              {
                key: 'camera-video',
                label: 'Record Video',
                icon: Video,
                onClick: () => cameraVideoInput.current?.click(),
              },
              {
                key: 'gallery-photo',
                label: 'Choose Photos',
                icon: ImagePlus,
                onClick: () => imageInput.current?.click(),
              },
              {
                key: 'gallery-video',
                label: 'Choose Videos',
                icon: Film,
                onClick: () => videoInput.current?.click(),
              },
            ].map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant="secondary"
                className="gap-1.5"
                onClick={item.onClick}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant={music ? 'default' : 'secondary'}
              className="col-span-2 gap-1.5"
              onClick={() => setMusicOpen(true)}
            >
              <Music2 className="h-4 w-4" />
              {music ? 'Music added' : 'Add music'}
            </Button>
          </div>

          <input
            ref={imageInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              pickFile(event.target.files?.[0] ?? null, 'image');
              event.target.value = '';
            }}
          />
          <input
            ref={videoInput}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(event) => {
              pickFile(event.target.files?.[0] ?? null, 'video');
              event.target.value = '';
            }}
          />
          <input
            ref={cameraPhotoInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => {
              pickFile(event.target.files?.[0] ?? null, 'image');
              event.target.value = '';
            }}
          />
          <input
            ref={cameraVideoInput}
            type="file"
            accept="video/*"
            capture="environment"
            className="hidden"
            onChange={(event) => {
              pickFile(event.target.files?.[0] ?? null, 'video');
              event.target.value = '';
            }}
          />

          <Textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="What is happening on campus? Use #hashtags and @mentions"
            rows={4}
            maxLength={2000}
          />

          {preview ? (
            <div className="relative overflow-hidden rounded-lg border border-border bg-muted">
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setMode('text');
                }}
                className="absolute right-2 top-2 z-10 rounded-full bg-background/90 p-1 text-foreground shadow"
                aria-label="Remove media"
              >
                <X className="h-4 w-4" />
              </button>
              {mode === 'video' ? (
                <video src={preview} controls className="max-h-64 w-full" />
              ) : (
                <img decoding="async" src={preview} alt="Post preview" className="max-h-64 w-full object-cover" />
              )}
            </div>
          ) : null}

          {music ? (
            <div className="flex min-w-0 items-center gap-2">
              <MusicPlayer
                track={music.track}
                start={music.start}
                duration={music.duration}
                volume={music.volume}
                className="min-w-0 flex-1"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="shrink-0"
                aria-label="Remove music"
                onClick={() => setMusic(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : null}

          <div className={cn('flex items-center justify-between text-xs text-muted-foreground')}>
            <span>{content.length}/2000</span>
            <span>Preview updates as you type</span>
          </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Post anonymously</p>
              <p className="text-[11px] leading-snug text-muted-foreground">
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
                anonymous ? 'bg-primary' : 'bg-border',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-card shadow-sm transition-transform',
                  anonymous ? 'translate-x-[22px]' : 'translate-x-0.5',
                )}
              />
            </button>
          </div>

          <DialogFooter className="shrink-0 gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Publish post'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MusicPicker
        open={musicOpen}
        onOpenChange={setMusicOpen}
        onSelect={(selection) => setMusic(selection)}
        context="post"
      />
    </>
  );
}
