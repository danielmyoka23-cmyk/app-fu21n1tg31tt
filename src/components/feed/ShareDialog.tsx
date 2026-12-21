import { useState } from 'react';
import { Check, Copy, Facebook, Link2, MessageCircle, Send, Share2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function postShareUrl(postId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : '';
  return `${origin}/post/${postId}`;
}

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Clipboard API is blocked outside secure contexts; fall through.
  }
  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function ShareDialog({
  open,
  onOpenChange,
  postId,
  title,
  description,
  mediaUrl,
  mediaType,
  onShared,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: string;
  title: string;
  description?: string | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
  onShared?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const url = postShareUrl(postId);
  const text = `${title} — on MY CHUO`;

  const markShared = () => {
    try {
      onShared?.();
    } catch {
      // The share already happened; a counter failure must not surface.
    }
  };

  const copyLink = async () => {
    const ok = await copyText(url);
    if (!ok) {
      toast.error('Could not copy the link. Long-press the link below to copy it.');
      return;
    }
    setCopied(true);
    toast.success('Link copied');
    markShared();
    window.setTimeout(() => setCopied(false), 2000);
  };

  const openTarget = (href: string) => {
    markShared();
    const win = window.open(href, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = href;
  };

  const nativeShare = async () => {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title, text, url });
      markShared();
      onOpenChange(false);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      await copyLink();
    }
  };

  const targets = [
    {
      label: 'WhatsApp',
      icon: MessageCircle,
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    },
    {
      label: 'Telegram',
      icon: Send,
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
    {
      label: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="bg-black/20 backdrop-blur-[2px]"
        className="w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] overflow-x-hidden rounded-2xl [&>*]:min-w-0 md:max-w-md"
      >
        <DialogHeader className="min-w-0 pr-6">
          <DialogTitle>Share this post</DialogTitle>
          <DialogDescription>Send it to a friend or post it in your groups.</DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-2.5">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
            {mediaUrl ? (
              mediaType === 'video' ? (
                <video
                  src={mediaUrl}
                  className="h-full w-full object-cover"
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img decoding="async" src={mediaUrl} alt="" className="h-full w-full object-cover" />
              )
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <Share2 className="h-5 w-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-foreground">
              {title}
            </p>
            {description ? (
              <p className="mt-0.5 line-clamp-2 break-words text-xs leading-snug text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        <Button className="w-full min-w-0 gap-2" onClick={() => void nativeShare()}>
          <Share2 className="h-4 w-4 shrink-0" />
          Share via device
        </Button>

        <div className="grid min-w-0 grid-cols-3 gap-2">
          {targets.map((target) => (
            <a
              key={target.label}
              href={target.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                event.preventDefault();
                openTarget(target.href);
              }}
              className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-border bg-card px-2 py-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <target.icon className="h-5 w-5 shrink-0 text-primary" />
              <span className="max-w-full truncate">{target.label}</span>
            </a>
          ))}
        </div>

        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-muted px-3 py-2">
          <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{url}</span>
          <Button variant="ghost" size="sm" className="shrink-0 gap-1.5" onClick={() => void copyLink()}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
