import { FormEvent, useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { StatusAlert } from '@/components/StatusAlert';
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
import { EventItem } from '@/types';

interface AddSeatsDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsDialog({
  event,
  open,
  onOpenChange,
  onConfirm,
}: AddSeatsDialogProps) {
  const [seats, setSeats] = useState('25');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSeats('25');
      setError(null);
    }
  }, [open, event?.id]);

  if (!event) return null;

  const parsedSeats = Number(seats);
  const previewTotal =
    Number.isInteger(parsedSeats) && parsedSeats > 0
      ? event.seatsAvailable + parsedSeats
      : event.seatsAvailable;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setError('Please enter a whole number of at least 1 seat.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedSeats);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-primary" />
            Add Seats
          </DialogTitle>
          <DialogDescription>
            Increase capacity for <strong>{event.name}</strong> ({event.eventCode}).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <StatusAlert
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current seats</span>
              <span className="font-medium">{event.seatsAvailable}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">New total seats</span>
              <span className="font-bold text-primary">{previewTotal}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="add-seats-count">Seats to Add</Label>
            <Input
              id="add-seats-count"
              type="number"
              min={1}
              step={1}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              required
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[#0E4D46] text-white hover:bg-[#0A3B35]"
            >
              {submitting ? 'Adding...' : 'Add Seats'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
