import { FormEvent, useEffect, useState } from 'react';
import { Minus, Plus, Ticket } from 'lucide-react';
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
import {
  formatCurrency,
  formatEventDateTime,
  formatEventLocation,
} from '@/lib/formatters';
import { EventItem } from '@/types';

interface BookTicketsDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookTicketsDialog({
  event,
  open,
  onOpenChange,
  onConfirm,
}: BookTicketsDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTickets(1);
      setError(null);
    }
  }, [open, event?.id]);

  if (!event) return null;

  const maxSeats = event.seatsAvailable;
  const totalPrice = event.ticketPrice * tickets;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Please select at least 1 whole ticket.');
      return;
    }
    if (tickets > maxSeats) {
      setError(`Only ${maxSeats} seat(s) available.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#122625]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF0EB] text-[#E0522E]">
              <Ticket className="h-4 w-4" />
            </span>
            Reserve Your Tickets
          </DialogTitle>
          <DialogDescription>
            {event.name} &middot; {formatEventDateTime(event.dateTime)}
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

          <div className="rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] p-3.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#5C6C6B]">Venue</span>
              <span className="text-right font-medium text-[#122625]">
                {event.venue}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between gap-2">
              <span className="text-[#5C6C6B]">Location</span>
              <span className="text-right font-medium text-[#122625]">
                {formatEventLocation(event)}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between">
              <span className="text-[#5C6C6B]">Price per ticket</span>
              <span className="font-semibold text-[#122625]">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between">
              <span className="text-[#5C6C6B]">Seats available</span>
              <span className="font-semibold text-[#0E5A53]">{maxSeats}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ticket-quantity">Number of Tickets</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={tickets <= 1 || submitting}
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                aria-label="Decrease tickets"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const parsed = Number(e.target.value);
                  setTickets(Number.isNaN(parsed) ? 1 : parsed);
                }}
                className="text-center font-bold text-[#122625]"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={tickets >= maxSeats || submitting}
                onClick={() =>
                  setTickets((prev) => Math.min(maxSeats, prev + 1))
                }
                aria-label="Increase tickets"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#C1DAD5] bg-[#EBF3F1] px-4 py-3">
            <span className="text-sm font-medium text-[#0E4D46]">
              Total Due at Booking
            </span>
            <span className="text-xl font-bold tabular-nums text-[#0E4D46]">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="rounded-md"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || maxSeats < 1}
              className="rounded-md bg-[#D94E2B] text-white hover:bg-[#BF4122]"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
