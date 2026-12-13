import { useEffect, useState } from 'react';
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
import { formatCurrency, formatEventDateTime } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { bookingService } from '@/services/bookingService';
import { EventBookingsResponse, EventItem } from '@/types';

interface EventSalesDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EventSalesDialog({
  event,
  open,
  onOpenChange,
}: EventSalesDialogProps) {
  const [data, setData] = useState<EventBookingsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !event) {
      setData(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void bookingService
      .getEventBookings(event.id)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load sales data.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, event]);

  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-[#141F1E]">
            Sales &amp; Attendees
          </DialogTitle>
          <DialogDescription>
            {event.name} ({event.eventCode})
          </DialogDescription>
        </DialogHeader>

        {error && (
          <StatusAlert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {loading ? (
          <div className="space-y-3 py-4">
            <div className="h-16 animate-pulse rounded-lg bg-[#F3EFE7]" />
            <div className="h-32 animate-pulse rounded-lg bg-[#F3EFE7]" />
          </div>
        ) : data ? (
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-4 border-y border-[#E5E0D8] py-3">
              <div>
                <dt className="text-xs text-[#5A6866]">Tickets Sold</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-[#141F1E]">
                  {data.summary.ticketsSold}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5A6866]">Revenue</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-[#0E4D46]">
                  {formatCurrency(data.summary.totalRevenue)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5A6866]">Bookings</dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#141F1E]">
                  {data.summary.confirmedBookingsCount} active
                </dd>
                <p className="text-xs tabular-nums text-[#5A6866]">
                  {data.summary.cancelledBookingsCount} cancelled
                </p>
              </div>
            </dl>

            <div className="max-h-64 overflow-y-auto rounded-lg border border-[#E5E0D8] bg-white">
              {data.bookings.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#5A6866]">
                  No bookings recorded for this event yet.
                </p>
              ) : (
                <div className="divide-y divide-[#EFEBE3]">
                  {data.bookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#141F1E]">
                          {booking.user?.name ?? 'User'}
                        </p>
                        <p className="truncate text-xs text-[#5A6866]">
                          {booking.user?.email ?? ''}
                          {booking.user?.phone ? ` · ${booking.user.phone}` : ''}
                          {' · '}
                          {formatEventDateTime(booking.bookedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-xs text-[#5A6866]">
                          {booking.tickets}{' '}
                          {booking.tickets === 1 ? 'ticket' : 'tickets'}
                        </span>
                        <span className="font-semibold text-[#141F1E]">
                          {formatCurrency(booking.totalPrice)}
                        </span>
                        <span
                          className={cn(
                            'text-xs font-medium capitalize',
                            booking.status === 'confirmed'
                              ? 'text-[#0E4D46]'
                              : 'text-[#D94E2B]',
                          )}
                        >
                          {booking.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-8 rounded-md bg-[#0E4D46] px-4 text-xs text-white hover:bg-[#0A3B35]"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
