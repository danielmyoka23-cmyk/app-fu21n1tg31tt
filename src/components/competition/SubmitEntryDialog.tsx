import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, UploadCloud, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { submitCompetitionEntry, uploadMedia } from '@/services/api';
import type { Competition } from '@/types/types';

export function SubmitEntryDialog({
  open,
  onOpenChange,
  competition,
  existingCount,
  onSubmitted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  competition: Competition;
  existingCount: number;
  onSubmitted: () => void;
}) {
  const { profile } = useAuth();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setPreview(null);
      setCaption('');
      setDescription('');
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const limitReached = !competition.allow_multiple_entries && existingCount > 0;

  const handleSubmit = async () => {
    if (!profile) return;
    if (!file) {
      toast.error('Choose a photo or video for your entry');
      return;
    }
    if (!caption.trim()) {
      toast.error('Add a short caption for your entry');
      return;
    }
    setBusy(true);
    try {
      const mediaUrl = await uploadMedia('competitions', profile.id, file);
      await submitCompetitionEntry({
        competitionId: competition.id,
        userId: profile.id,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        mediaUrl,
        caption: caption.trim(),
        description: description.trim(),
      });
      toast.success('Entry submitted. It will appear once the owner approves it.');
      onOpenChange(false);
      onSubmitted();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not submit your entry');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw_-_2rem)] max-w-[calc(100vw_-_2rem)] md:max-w-lg">
        <DialogHeader>
          <DialogTitle>Submit your entry</DialogTitle>
          <DialogDescription className="text-pretty">
            {competition.title}
          </DialogDescription>
        </DialogHeader>

        {limitReached ? (
          <div className="rounded-lg border border-border bg-muted p-3 text-sm text-muted-foreground text-pretty">
            You already have an entry in this challenge. Only one entry is allowed per participant.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="entry-media">Photo or video</Label>
              <input
                id="entry-media"
                ref={inputRef}
                type="file"
                accept="image/*,video/*"
                className="sr-only"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              {preview ? (
                <div className="relative overflow-hidden rounded-lg border border-border bg-black">
                  {file?.type.startsWith('video/') ? (
                    <video
                      src={preview}
                      controls
                      playsInline
                      className="max-h-[38vh] w-full object-contain"
                    />
                  ) : (
                    <img decoding="async"
                      src={preview}
                      alt="Entry preview"
                      className="max-h-[38vh] w-full object-contain"
                    />
                  )}
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute right-2 top-2"
                    onClick={() => setFile(null)}
                    aria-label="Remove selected media"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/50 px-4 py-6 text-center transition-colors hover:bg-muted"
                >
                  <UploadCloud className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">Choose a photo or video</span>
                  <span className="text-xs text-muted-foreground">
                    Vertical media looks best in the competition gallery
                  </span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="entry-caption">Caption</Label>
              <Input
                id="entry-caption"
                value={caption}
                maxLength={120}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="Give your entry a title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="entry-description">Description</Label>
              <Textarea
                id="entry-description"
                value={description}
                rows={3}
                maxLength={600}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tell voters about your performance or idea"
              />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={busy || limitReached}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            Submit entry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
