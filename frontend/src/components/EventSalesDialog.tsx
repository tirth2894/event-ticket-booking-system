import { useEffect, useState } from 'react';
import { BarChart3, Ticket, Users } from 'lucide-react';
import { StatusAlert } from '@/components/StatusAlert';
import { Badge } from '@/components/ui/badge';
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
          <DialogTitle className="flex items-center gap-2 text-[#122625]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EBF4F2] text-[#0E5A53]">
              <BarChart3 className="h-4 w-4" />
            </span>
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
            <div className="h-20 animate-pulse rounded-xl bg-[#F4F0E8]" />
            <div className="h-32 animate-pulse rounded-xl bg-[#F4F0E8]" />
          </div>
        ) : data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#B2D8D3] bg-[#EBF4F2] p-3">
                <p className="text-xs font-medium text-[#0E5A53]">
                  Tickets Sold
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#0E423D]">
                  {data.summary.ticketsSold}
                </p>
              </div>
              <div className="rounded-xl border border-[#F7C5B7] bg-[#FFF0EB] p-3">
                <p className="text-xs font-medium text-[#B83B1D]">Revenue</p>
                <p className="mt-1 text-xl font-extrabold text-[#8E2B14]">
                  {formatCurrency(data.summary.totalRevenue)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] p-3">
                <p className="text-xs font-medium text-[#5C6C6B]">
                  Bookings
                </p>
                <p className="mt-1 text-sm font-bold text-[#122625]">
                  {data.summary.confirmedBookingsCount} active
                </p>
                <p className="text-xs text-[#6B7A79]">
                  {data.summary.cancelledBookingsCount} cancelled
                </p>
              </div>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {data.bookings.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D6CEC2] py-8 text-center text-sm text-[#5C6C6B]">
                  <Users className="mb-2 h-6 w-6 text-[#0E5A53]" />
                  No bookings recorded for this event yet.
                </div>
              ) : (
                data.bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#122625]">
                        {booking.user?.name ?? 'User'}
                      </p>
                      <p className="truncate text-xs text-[#5C6C6B]">
                        {booking.user?.email ?? ''} &middot;{' '}
                        {formatEventDateTime(booking.bookedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5A53]">
                        <Ticket className="h-3.5 w-3.5" />
                        {booking.tickets}
                      </span>
                      <span className="font-bold text-[#122625]">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                      <Badge
                        className={
                          booking.status === 'confirmed'
                            ? 'bg-[#0E5A53] text-white hover:bg-[#0E5A53]'
                            : 'bg-[#E5E0D8] text-[#52605F] hover:bg-[#E5E0D8]'
                        }
                      >
                        {booking.status}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="bg-[#0E5A53] text-white hover:bg-[#0A4640]"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
