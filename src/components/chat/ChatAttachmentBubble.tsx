import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Loader2, Music, Play } from 'lucide-react';
import { getChatAttachmentUrl } from '@/services/api';
import type { Message } from '@/types/types';
import { cn } from '@/lib/utils';
import { VoiceMessageBubble } from '@/components/chat/VoiceMessageBubble';

export function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileKind(mime: string | null, name: string | null): string {
  const ext = name?.split('.').pop();
  if (ext && ext.length <= 5) return ext.toUpperCase();
  if (!mime) return 'FILE';
  return mime.split('/').pop()?.toUpperCase() ?? 'FILE';
}

export function ChatAttachmentBubble({ message, own }: { message: Message; own: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!message.attachment_url) return;
    if (message.attachment_type === 'audio' && message.attachment_waveform?.length) return;
    let active = true;
    setUrl(null);
    setFailed(false);
    getChatAttachmentUrl(message.attachment_url)
      .then((signed) => {
        if (active) setUrl(signed);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [message.attachment_url, message.attachment_type]);

  if (!message.attachment_type) return null;

  if (message.attachment_type === 'audio') {
    if (message.attachment_waveform?.length) {
      return <VoiceMessageBubble message={message} own={own} />;
    }
    return (
      <div
        className={cn(
          'flex min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2',
          own ? 'bg-primary-foreground/15' : 'bg-background',
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Music className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold">{message.attachment_name ?? 'Audio file'}</p>
          <p className="text-[10px] opacity-80">{formatFileSize(message.attachment_size)}</p>
          {url ? (
            <audio src={url} controls preload="metadata" className="mt-1.5 h-8 w-full" />
          ) : (
            <p className="mt-1 text-[10px] opacity-70">
              {failed ? 'Audio unavailable' : 'Loading audio…'}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (message.attachment_type === 'image') {
    return (
      <div className="overflow-hidden rounded-xl bg-muted">
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="block">
            <img decoding="async"
              src={url}
              alt={message.attachment_name ?? 'Shared photo'}
              loading="lazy"
              className="max-h-72 w-full object-cover"
            />
          </a>
        ) : (
          <div className="flex h-40 w-56 items-center justify-center">
            {failed ? (
              <span className="text-xs text-muted-foreground">Photo unavailable</span>
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            )}
          </div>
        )}
      </div>
    );
  }

  if (message.attachment_type === 'video') {
    return (
      <div className="relative overflow-hidden rounded-xl bg-black">
        {url ? (
          <>
            <video
              ref={videoRef}
              src={url}
              controls
              playsInline
              preload="metadata"
              className="max-h-72 w-full"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />
            {!playing ? (
              <button
                type="button"
                onClick={() => {
                  void videoRef.current?.play();
                }}
                aria-label="Play video"
                className="absolute inset-0 flex items-center justify-center bg-black/25"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-black">
                  <Play className="h-5 w-5 fill-current" />
                </span>
              </button>
            ) : null}
          </>
        ) : (
          <div className="flex h-40 w-56 items-center justify-center">
            {failed ? (
              <span className="text-xs text-white/70">Video unavailable</span>
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-white/70" />
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2',
        own ? 'bg-primary-foreground/15' : 'bg-background',
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <FileText className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">{message.attachment_name ?? 'Document'}</p>
        <p className="text-[10px] opacity-80">
          {fileKind(message.attachment_mime, message.attachment_name)}
          {message.attachment_size ? ` · ${formatFileSize(message.attachment_size)}` : ''}
        </p>
      </div>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          download={message.attachment_name ?? undefined}
          aria-label="Open document"
          className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-black/10"
        >
          <Download className="h-4 w-4" />
        </a>
      ) : null}
    </div>
  );
}
