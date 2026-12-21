import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface DeleteMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  canDeleteForEveryone: boolean;
  busy: boolean;
  onConfirm: (forEveryone: boolean) => void;
}

export function DeleteMessageDialog({
  open,
  onOpenChange,
  count,
  canDeleteForEveryone,
  busy,
  onConfirm,
}: DeleteMessageDialogProps) {
  const title = count === 1 ? 'Delete this message?' : `Delete ${count} messages?`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Choose who this deletion applies to. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(false)}
            className="flex w-full flex-col items-start gap-0.5 rounded-lg border border-border px-3 py-2.5 text-left transition-colors hover:bg-muted disabled:opacity-50"
          >
            <span className="text-sm font-semibold text-foreground">Delete for me</span>
            <span className="w-full whitespace-normal break-words text-xs text-muted-foreground">
              Removes it from your chat only. The other person keeps their copy.
            </span>
          </button>

          {canDeleteForEveryone ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(true)}
              className="flex w-full flex-col items-start gap-0.5 rounded-lg border border-destructive/40 px-3 py-2.5 text-left transition-colors hover:bg-destructive/10 disabled:opacity-50"
            >
              <span className="text-sm font-semibold text-destructive">Delete for everyone</span>
              <span className="w-full whitespace-normal break-words text-xs text-muted-foreground">
                Removes it for both of you. Only your own messages sent in the last hour can be
                deleted this way.
              </span>
            </button>
          ) : (
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              Delete for everyone is only available for your own messages sent in the last hour.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
