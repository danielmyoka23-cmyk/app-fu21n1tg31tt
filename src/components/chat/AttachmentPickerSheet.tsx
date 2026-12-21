import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, FileText, Image as ImageIcon, Music, Video as VideoIcon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const DOCUMENT_ACCEPT = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.txt',
  '.csv',
  '.zip',
  '.rtf',
  '.odt',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'application/zip',
  'application/rtf',
].join(',');

interface AttachmentPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (files: File[]) => void;
}

function CategoryButton({
  icon: Icon,
  label,
  hint,
  onClick,
}: {
  icon: typeof Camera;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-2 py-3 text-center transition-colors hover:bg-muted"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <span className="text-xs font-semibold text-foreground">{label}</span>
      <span className="text-[10px] leading-tight text-muted-foreground">{hint}</span>
    </button>
  );
}

export function AttachmentPickerSheet({ open, onOpenChange, onPick }: AttachmentPickerSheetProps) {
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const documentInput = useRef<HTMLInputElement>(null);
  const cameraPhotoInput = useRef<HTMLInputElement>(null);
  const cameraVideoInput = useRef<HTMLInputElement>(null);

  // A WebView host that never implemented onShowFileChooser swallows the click
  // silently: the input fires nothing and the button looks dead. Watch for the
  // window losing focus (the picker opening) and explain the failure if it
  // never happens.
  const [pickerBlocked, setPickerBlocked] = useState(false);
  const watchTimer = useRef<number | null>(null);
  const pickerOpened = useRef(false);

  useEffect(() => {
    const markOpened = () => {
      pickerOpened.current = true;
    };
    window.addEventListener('blur', markOpened);
    document.addEventListener('visibilitychange', markOpened);
    return () => {
      window.removeEventListener('blur', markOpened);
      document.removeEventListener('visibilitychange', markOpened);
      if (watchTimer.current) window.clearTimeout(watchTimer.current);
    };
  }, []);

  const openPicker = (input: HTMLInputElement | null) => {
    if (!input) return;
    setPickerBlocked(false);
    pickerOpened.current = false;
    if (watchTimer.current) window.clearTimeout(watchTimer.current);
    watchTimer.current = window.setTimeout(() => {
      if (!pickerOpened.current) setPickerBlocked(true);
    }, 2500);
    input.click();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (watchTimer.current) {
      window.clearTimeout(watchTimer.current);
      watchTimer.current = null;
    }
    setPickerBlocked(false);
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    onPick(files);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
        <DialogHeader>
          <DialogTitle>Send an attachment</DialogTitle>
          <DialogDescription>
            Pick files straight from your device. Up to 50MB each.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <CategoryButton
            icon={ImageIcon}
            label="Photos"
            hint="From your gallery"
            onClick={() => openPicker(photoInput.current)}
          />
          <CategoryButton
            icon={VideoIcon}
            label="Videos"
            hint="From your gallery"
            onClick={() => openPicker(videoInput.current)}
          />
          <CategoryButton
            icon={Music}
            label="Music"
            hint="Audio files"
            onClick={() => openPicker(audioInput.current)}
          />
          <CategoryButton
            icon={FileText}
            label="Documents"
            hint="PDF, DOCX and more"
            onClick={() => openPicker(documentInput.current)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <CategoryButton
            icon={Camera}
            label="Take photo"
            hint="Use the camera"
            onClick={() => openPicker(cameraPhotoInput.current)}
          />
          <CategoryButton
            icon={VideoIcon}
            label="Record video"
            hint="Use the camera"
            onClick={() => openPicker(cameraVideoInput.current)}
          />
        </div>

        {pickerBlocked ? (
          <div className="rounded-lg border border-border bg-muted px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">The file picker did not open</p>
            <p className="mt-1">
              This app is running inside a host that has not enabled Android&apos;s file chooser.
              Open MY CHUO in Chrome, or ask whoever built the wrapper to implement
              <code className="mx-1 rounded bg-background px-1 py-0.5 font-mono text-[10px]">
                onShowFileChooser
              </code>
              in their WebView client.
            </p>
          </div>
        ) : null}

        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleChange}
        />
        <input
          ref={videoInput}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={handleChange}
        />
        <input
          ref={audioInput}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={handleChange}
        />
        <input
          ref={documentInput}
          type="file"
          accept={DOCUMENT_ACCEPT}
          multiple
          className="hidden"
          onChange={handleChange}
        />
        <input
          ref={cameraPhotoInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleChange}
        />
        <input
          ref={cameraVideoInput}
          type="file"
          accept="video/*"
          capture="environment"
          className="hidden"
          onChange={handleChange}
        />
      </DialogContent>
    </Dialog>
  );
}
