import { Copy, Forward, ListChecks, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { messagePreviewText } from '@/lib/messagePreview';
import { cn } from '@/lib/utils';
import type { Message } from '@/types/types';

interface MessageActionSheetProps {
  message: Message | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canCopy: boolean;
  onCopy: () => void;
  onForward: () => void;
  onDelete: () => void;
  onSelectMore: () => void;
}

function ActionRow({
  icon: Icon,
  label,
  onClick,
  disabled,
  destructive,
}: {
  icon: typeof Copy;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors',
        destructive
          ? 'text-destructive hover:bg-destructive/10'
          : 'text-foreground hover:bg-muted',
        disabled && 'cursor-not-allowed opacity-40 hover:bg-transparent',
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </button>
  );
}

export function MessageActionSheet({
  message,
  open,
  onOpenChange,
  canCopy,
  onCopy,
  onForward,
  onDelete,
  onSelectMore,
}: MessageActionSheetProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
        <DialogHeader>
          <DialogTitle>Message options</DialogTitle>
          <DialogDescription className="line-clamp-2 text-pretty">
            {message ? messagePreviewText(message) : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1">
          <ActionRow icon={Copy} label="Copy text" onClick={onCopy} disabled={!canCopy} />
          <ActionRow icon={Forward} label="Forward" onClick={onForward} />
          <ActionRow icon={ListChecks} label="Select more" onClick={onSelectMore} />
          <ActionRow icon={Trash2} label="Delete" onClick={onDelete} destructive />
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
