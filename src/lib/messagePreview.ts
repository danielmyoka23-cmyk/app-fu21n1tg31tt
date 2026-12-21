import type { Message } from '@/types/types';

export function messageKindLabel(message: Message): string | null {
  switch (message.attachment_type) {
    case 'image':
      return 'Photo';
    case 'video':
      return 'Video';
    case 'audio':
      return message.attachment_waveform?.length ? 'Voice message' : 'Audio file';
    case 'document':
      return 'Document';
    default:
      return null;
  }
}

export function messagePreviewText(message: Message): string {
  if (message.deleted_for_everyone_at) return 'This message was deleted';

  const kind = messageKindLabel(message);
  const text = message.content.trim();

  if (text && kind) return `${kind} · ${text}`;
  if (text) return text;
  if (kind) return message.attachment_name ? `${kind} · ${message.attachment_name}` : kind;
  return 'Message';
}

export function canCopyMessage(message: Message): boolean {
  return !message.deleted_for_everyone_at && message.content.trim().length > 0;
}
