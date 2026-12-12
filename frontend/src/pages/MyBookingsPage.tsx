import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  MapPin,
  QrCode,
  Receipt,
  Ticket,
  Wallet,
} from 'lucide-react';
import { PaginationControls } from '@/components/PaginationControls';
import { StatusAlert } from '@/components/StatusAlert';
import { TicketPassDialog } from '@/components/TicketPassDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import {
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  formatCurrency,
  formatEventDateTime,
  formatEventLocation,
  isEventStarted,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { bookingService } from '@/services/bookingService';
import {
  BookingItem,
  BookingStatus,
  BookingSummary,
  PaginationMeta,
} from '@/types';

const BOOKINGS_PER_PAGE = 5;

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: BOOKINGS_PER_PAGE,
  total: 0,
  totalPages: 1,
};

const DEFAULT_SUMMARY: BookingSummary = {
  total: 0,
  confirmed: 0,
  cancelled: 0,
  totalConfirmedSpend: 0,
};

export function MyBookingsPage() {
  const { user } = useAuth();

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [summary, setSummary] = useState<BookingSummary>(DEFAULT_SUMMARY);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [passTarget, setPassTarget] = useState<BookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadBookings = useCallback(
    async (targetPage: number, activeStatus: 'all' | BookingStatus) => {
      if (!user) return;
      setLoading(true);
      try {
        const result = await bookingService.getMyBookingsPaginated(
          targetPage,
          BOOKINGS_PER_PAGE,
          activeStatus === 'all' ? undefined : activeStatus,
        );
        setBookings(result.items);
        setPagination(result.pagination);
        setSummary(result.summary);
      } catch (err) {
        setFeedback({
          variant: 'error',
          message:
            err instanceof Error ? err.message : 'Failed to load bookings.',
        });
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void loadBookings(page, statusFilter);
  }, [page, statusFilter, loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingService.cancelBooking(cancelTarget.id);
      const eventName = cancelTarget.event?.name ?? 'this event';
      setFeedback({
        variant: 'success',
        message: `Cancelled ${cancelTarget.tickets} ticket(s) for "${eventName}". Seats have been returned.`,
      });
      setCancelTarget(null);
      const nextPage = bookings.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await loadBookings(nextPage, statusFilter);
    } catch (err) {
      setFeedback({
        variant: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to cancel booking.',
      });
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6DFD5] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#122625] sm:text-3xl">
            My Ticket Passes
          </h1>
          <p className="mt-1 text-sm text-[#5C6C6B]">
            View QR e-tickets, filter by status, and cancel eligible upcoming
            reservations.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link to="/" />}
          className="shrink-0 rounded-full bg-[#0E5A53] px-5 text-white hover:bg-[#0A4640]"
        >
          <Ticket className="h-4 w-4" />
          Browse Upcoming Events
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card size="sm" className="border-[#E6DFD5] bg-white">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#5C6C6B]">
                Total Bookings
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#122625]">
                {summary.total}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F0E8] text-[#0E5A53]">
              <Receipt className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#B2D8D3] bg-[#EBF4F2]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#0E5A53]">
                Confirmed Passes
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#0E423D]">
                {summary.confirmed}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0E5A53] shadow-2xs">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#F7C5B7] bg-[#FFF0EB]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#B83B1D]">
                Active Ticket Value
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#8E2B14]">
                {formatCurrency(summary.totalConfirmedSpend)}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#E0522E] shadow-2xs">
              <Wallet className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={statusFilter}
          onValueChange={(value) => {
            setPage(1);
            setStatusFilter(value as 'all' | BookingStatus);
          }}
        >
          <TabsList className="bg-[#EFEAE1] p-1">
            <TabsTrigger
              value="all"
              className="data-active:bg-[#0E423D] data-active:text-white"
            >
              All ({summary.total})
            </TabsTrigger>
            <TabsTrigger
              value="confirmed"
              className="data-active:bg-[#0E5A53] data-active:text-white"
            >
              Confirmed ({summary.confirmed})
            </TabsTrigger>
            <TabsTrigger
              value="cancelled"
              className="data-active:bg-[#E0522E] data-active:text-white"
            >
              Cancelled ({summary.cancelled})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {feedback && (
        <StatusAlert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-2xl border border-[#E6DFD5] bg-white/70"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CEC2] bg-white px-4 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0EB] text-[#E0522E]">
            <Receipt className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-lg font-bold text-[#122625]">
            {statusFilter === 'all'
              ? 'No bookings yet'
              : `No ${statusFilter} bookings`}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-[#5C6C6B]">
            {statusFilter === 'all'
              ? "You haven't reserved any event tickets yet. Explore upcoming events to lock in your seats."
              : `You don't have any ${statusFilter} ticket reservations right now.`}
          </p>
          {statusFilter === 'all' ? (
            <Button
              nativeButton={false}
              size="sm"
              className="mt-4 rounded-full bg-[#E0522E] px-5 text-white hover:bg-[#C94422]"
              render={<Link to="/" />}
            >
              Explore Events
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-full"
              onClick={() => {
                setPage(1);
                setStatusFilter('all');
              }}
            >
              Show All Bookings
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const linkedEvent = booking.event;
            const started = linkedEvent
              ? isEventStarted(linkedEvent.dateTime)
              : false;
            const canCancel = booking.status === 'confirmed' && !started;
            const isConfirmed = booking.status === 'confirmed';

            return (
              <Card
                key={booking.id}
                className={cn(
                  'overflow-hidden border-[#E6DFD5] bg-white transition-shadow hover:shadow-sm',
                  isConfirmed
                    ? 'border-l-4 border-l-[#0E5A53]'
                    : 'border-l-4 border-l-[#D6CEC2] opacity-85',
                )}
              >
                <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {linkedEvent && (
                        <Badge
                          variant="outline"
                          className={CATEGORY_STYLES[linkedEvent.category]}
                        >
                          {CATEGORY_LABELS[linkedEvent.category]}
                        </Badge>
                      )}
                      <Badge
                        className={
                          isConfirmed
                            ? 'bg-[#0E5A53] text-white hover:bg-[#0E5A53]'
                            : 'bg-[#E5E0D8] text-[#52605F] hover:bg-[#E5E0D8]'
                        }
                      >
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </Badge>
                      {linkedEvent && (
                        <span className="rounded bg-[#F4F0E8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#52605F]">
                          {linkedEvent.eventCode}
                        </span>
                      )}
                    </div>

                    <h2 className="break-words text-lg font-bold text-[#122625]">
                      {linkedEvent ? linkedEvent.name : 'Event Removed'}
                    </h2>

                    {linkedEvent && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#4D5D5C]">
                        <span className="inline-flex items-center gap-1.5 break-words">
                          <MapPin className="h-4 w-4 shrink-0 text-[#0E5A53]" />
                          {[linkedEvent.venue, formatEventLocation(linkedEvent)]
                            .filter(Boolean)
                            .join(' • ')}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="h-4 w-4 shrink-0 text-[#E0522E]" />
                          {formatEventDateTime(linkedEvent.dateTime)}
                        </span>
                      </div>
                    )}

                    <p className="text-xs text-[#6B7A79]">
                      Booked on {formatEventDateTime(booking.bookedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-dashed border-[#E2DBD0] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                    <div className="sm:text-right">
                      <p className="text-xs font-semibold tracking-wide text-[#0E5A53] uppercase">
                        {booking.tickets}{' '}
                        {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                      </p>
                      <p className="text-2xl font-extrabold text-[#122625]">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {isConfirmed && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full border-[#B2E0E3] bg-[#EBF4F2] text-[#0E5A53] hover:bg-[#D7EBE7]"
                          onClick={() => setPassTarget(booking)}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          View Pass
                        </Button>
                      )}

                      {canCancel ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="rounded-full"
                          onClick={() => setCancelTarget(booking)}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Cancel Pass
                        </Button>
                      ) : isConfirmed && started ? (
                        <span className="rounded-full bg-[#F4F0E8] px-3 py-1 text-xs font-medium text-[#5C6C6B]">
                          Event Started
                        </span>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          <PaginationControls
            pagination={pagination}
            onPageChange={setPage}
            itemLabel="bookings"
          />
        </div>
      )}

      <TicketPassDialog
        booking={passTarget}
        holderName={user?.name ?? 'Guest'}
        open={Boolean(passTarget)}
        onOpenChange={(open) => {
          if (!open) setPassTarget(null);
        }}
      />

      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Booking?</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel your{' '}
              <strong>{cancelTarget?.tickets}</strong> ticket(s) for{' '}
              <strong>{cancelTarget?.event?.name ?? 'this event'}</strong>? Your
              seats will be released back to availability.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
            >
              Keep Booking
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmCancel}
              disabled={cancelling}
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
