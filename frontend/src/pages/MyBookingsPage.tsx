import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode } from 'lucide-react';
import { PaginationControls } from '@/components/PaginationControls';
import { StatusAlert } from '@/components/StatusAlert';
import { TicketPassDialog } from '@/components/TicketPassDialog';
import { Button } from '@/components/ui/button';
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
  const requestSeqRef = useRef(0);

  const loadBookings = useCallback(
    async (targetPage: number, activeStatus: 'all' | BookingStatus) => {
      if (!user) return;
      const requestId = ++requestSeqRef.current;
      setLoading(true);
      try {
        const result = await bookingService.getMyBookingsPaginated(
          targetPage,
          BOOKINGS_PER_PAGE,
          activeStatus === 'all' ? undefined : activeStatus,
        );
        if (requestId !== requestSeqRef.current) return;
        if (
          result.items.length === 0 &&
          targetPage > 1 &&
          result.pagination.totalPages >= 1 &&
          targetPage > result.pagination.totalPages
        ) {
          setPage(result.pagination.totalPages);
          return;
        }
        setBookings(result.items);
        setPagination(result.pagination);
        setSummary(result.summary);
      } catch (err) {
        if (requestId !== requestSeqRef.current) return;
        setFeedback({
          variant: 'error',
          message:
            err instanceof Error ? err.message : 'Failed to load bookings.',
        });
      } finally {
        if (requestId === requestSeqRef.current) {
          setLoading(false);
        }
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
      {feedback && (
        <StatusAlert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Open Editorial Page Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold tracking-[0.1em] text-[#0E4D46] uppercase">
            Reservations
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#141F1E] sm:text-3xl">
            My Ticket Passes
          </h1>
          <p className="text-sm text-[#5A6866]">
            Access scannable QR passes and manage upcoming reservations.
          </p>
        </div>

        <Button
          nativeButton={false}
          variant="outline"
          render={<Link to="/" />}
          className="h-9 shrink-0 rounded-md border-[#DDD6CA] bg-white px-4 text-xs font-medium text-[#141F1E] hover:bg-[#F3EFE7]"
        >
          Browse events
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </header>

      {/* Hairline Summary Strip (No Boxed KPI Cards) */}
      <dl className="grid grid-cols-1 gap-4 border-y border-[#E5E0D8] py-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#E5E0D8]">
        <div className="sm:pr-6">
          <dt className="text-xs font-medium text-[#5A6866]">Total Bookings</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#141F1E]">
            {summary.total}
          </dd>
        </div>
        <div className="sm:px-6">
          <dt className="text-xs font-medium text-[#5A6866]">
            Confirmed Passes
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#0E4D46]">
            {summary.confirmed}
          </dd>
        </div>
        <div className="sm:pl-6">
          <dt className="text-xs font-medium text-[#5A6866]">
            Active Ticket Value
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#141F1E]">
            {formatCurrency(summary.totalConfirmedSpend)}
          </dd>
        </div>
      </dl>

      {/* Status Filter Tabs */}
      <div className="flex items-center justify-between">
        <Tabs
          value={statusFilter}
          onValueChange={(value) => {
            setPage(1);
            setStatusFilter(value as 'all' | BookingStatus);
          }}
        >
          <TabsList className="rounded-lg border border-[#E5E0D8] bg-[#F3EFE7] p-1">
            <TabsTrigger
              value="all"
              className="rounded-md text-xs font-medium data-active:bg-white data-active:text-[#141F1E] data-active:shadow-2xs"
            >
              All ({summary.total})
            </TabsTrigger>
            <TabsTrigger
              value="confirmed"
              className="rounded-md text-xs font-medium data-active:bg-white data-active:text-[#0E4D46] data-active:shadow-2xs"
            >
              Confirmed ({summary.confirmed})
            </TabsTrigger>
            <TabsTrigger
              value="cancelled"
              className="rounded-md text-xs font-medium data-active:bg-white data-active:text-[#D94E2B] data-active:shadow-2xs"
            >
              Cancelled ({summary.cancelled})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border border-[#E5E0D8] bg-white"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white px-4 py-14 text-center">
          <h2 className="text-base font-semibold text-[#141F1E]">
            {statusFilter === 'all'
              ? 'No bookings yet'
              : `No ${statusFilter} bookings`}
          </h2>
          <p className="mt-1 text-sm text-[#5A6866]">
            {statusFilter === 'all'
              ? "You haven't reserved any event tickets yet."
              : `You don't have any ${statusFilter} reservations right now.`}
          </p>
          {statusFilter === 'all' ? (
            <Button
              nativeButton={false}
              size="sm"
              className="mt-4 h-8 rounded-md bg-[#D94E2B] px-4 text-xs text-white hover:bg-[#BF4122]"
              render={<Link to="/" />}
            >
              Explore events
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 h-8 rounded-md border-[#DDD6CA] text-xs"
              onClick={() => {
                setPage(1);
                setStatusFilter('all');
              }}
            >
              Show all bookings
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Unified White Ledger Container */}
          <div className="divide-y divide-[#EFEBE3] overflow-hidden rounded-xl border border-[#E5E0D8] bg-white">
            {bookings.map((booking) => {
              const linkedEvent = booking.event;
              const started = linkedEvent
                ? isEventStarted(linkedEvent.dateTime)
                : false;
              const canCancel = booking.status === 'confirmed' && !started;
              const isConfirmed = booking.status === 'confirmed';

              return (
                <div
                  key={booking.id}
                  className={cn(
                    'flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center',
                    !isConfirmed && 'bg-[#FAF8F4]/50 opacity-80',
                  )}
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 font-medium',
                          isConfirmed ? 'text-[#0E4D46]' : 'text-[#5A6866]',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isConfirmed ? 'bg-[#0E4D46]' : 'bg-[#9CA6A4]',
                          )}
                        />
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </span>
                      {linkedEvent && (
                        <>
                          <span className="text-[#D6CEC2]">&middot;</span>
                          <span
                            className={cn(
                              'rounded-sm border px-1.5 py-0.5 text-[11px] font-medium',
                              CATEGORY_STYLES[linkedEvent.category],
                            )}
                          >
                            {CATEGORY_LABELS[linkedEvent.category]}
                          </span>
                          <span className="font-mono text-[11px] text-[#5A6866]">
                            {linkedEvent.eventCode}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="break-words text-base font-semibold text-[#141F1E]">
                      {linkedEvent ? linkedEvent.name : 'Event Removed'}
                    </h2>

                    {linkedEvent && (
                      <p className="break-words text-sm text-[#5A6866]">
                        {formatEventDateTime(linkedEvent.dateTime)} &middot;{' '}
                        {[linkedEvent.venue, formatEventLocation(linkedEvent)]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}

                    <p className="text-xs text-[#73807E]">
                      Booked {formatEventDateTime(booking.bookedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-[#EFEBE3] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-lg font-bold tabular-nums leading-none text-[#141F1E]">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                      <p className="mt-1 text-xs tabular-nums text-[#5A6866]">
                        {booking.tickets}{' '}
                        {booking.tickets === 1 ? 'ticket' : 'tickets'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {isConfirmed && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-md border-[#DDD6CA] bg-white px-3 text-xs font-medium text-[#141F1E] hover:bg-[#EBF3F1] hover:text-[#0E4D46]"
                          onClick={() => setPassTarget(booking)}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          View Pass
                        </Button>
                      )}

                      {canCancel ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-md border-[#F4C7BA] bg-[#FDF0EC] px-3 text-xs font-medium text-[#B53B1D] hover:bg-[#F9DFD7]"
                          onClick={() => setCancelTarget(booking)}
                        >
                          Cancel Pass
                        </Button>
                      ) : isConfirmed && started ? (
                        <span className="text-xs text-[#5A6866]">
                          Event started
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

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
