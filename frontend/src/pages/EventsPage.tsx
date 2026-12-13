import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BookTicketsDialog } from '@/components/BookTicketsDialog';
import { EventCard } from '@/components/EventCard';
import { EventFilters } from '@/components/EventFilters';
import { PaginationControls } from '@/components/PaginationControls';
import { StatusAlert } from '@/components/StatusAlert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { bookingService } from '@/services/bookingService';
import {
  EventItem,
  EventSearchFilters,
  PaginationMeta,
} from '@/types';

const EVENTS_PER_PAGE = 6;

const DEFAULT_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  city: '',
  state: '',
  country: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: EVENTS_PER_PAGE,
  total: 0,
  totalPages: 1,
};

export function EventsPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<EventSearchFilters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);
  const requestSeqRef = useRef(0);

  const loadEvents = useCallback(
    async (activeFilters: EventSearchFilters, targetPage: number) => {
      if (!isAuthenticated) {
        requestSeqRef.current += 1;
        setEvents([]);
        setPagination(DEFAULT_PAGINATION);
        setLoading(false);
        return;
      }

      const requestId = ++requestSeqRef.current;
      setLoading(true);
      try {
        const hasQuery = Boolean(
          activeFilters.name?.trim() ||
            activeFilters.venue?.trim() ||
            activeFilters.city?.trim() ||
            activeFilters.state?.trim() ||
            activeFilters.country?.trim() ||
            (activeFilters.category && activeFilters.category !== 'all') ||
            activeFilters.startDate ||
            activeFilters.endDate ||
            activeFilters.minPrice ||
            activeFilters.maxPrice,
        );

        const result = hasQuery
          ? await bookingService.searchEventsPaginated(
              activeFilters,
              targetPage,
              EVENTS_PER_PAGE,
            )
          : await bookingService.getEventsPaginated({
              includePast: false,
              page: targetPage,
              limit: EVENTS_PER_PAGE,
            });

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
        setEvents(result.items);
        setPagination(result.pagination);
      } catch (err) {
        if (requestId !== requestSeqRef.current) return;
        setFeedback({
          variant: 'error',
          message:
            err instanceof Error ? err.message : 'Failed to load events.',
        });
      } finally {
        if (requestId === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [isAuthenticated],
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setEvents([]);
      return;
    }

    const timer = setTimeout(() => {
      void loadEvents(filters, page);
    }, 200);

    return () => clearTimeout(timer);
  }, [filters, page, isAuthenticated, loadEvents]);

  const handleFiltersChange = (nextFilters: EventSearchFilters) => {
    setPage(1);
    setFilters(nextFilters);
  };

  const handleResetFilters = () => {
    setPage(1);
    setFilters(DEFAULT_FILTERS);
  };

  const handleBookClick = (event: EventItem) => {
    if (!isAuthenticated || !user) {
      navigate('/auth', { state: { from: '/' } });
      return;
    }
    setSelectedEvent(event);
    setDialogOpen(true);
  };

  const handleConfirmBooking = async (eventId: string, tickets: number) => {
    const booking = await bookingService.bookTickets(eventId, tickets);
    const eventName = booking.event?.name ?? selectedEvent?.name ?? 'event';
    setFeedback({
      variant: 'success',
      message: `Booked ${booking.tickets} ticket(s) for "${eventName}"! View details in My Bookings.`,
    });
    await loadEvents(filters, page);
  };

  const totalSeatsOnPage = events.reduce(
    (sum, evt) => sum + evt.seatsAvailable,
    0,
  );
  const lowestPriceOnPage =
    events.length > 0
      ? Math.min(...events.map((evt) => evt.ticketPrice))
      : 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {feedback && (
        <StatusAlert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Open Editorial Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E5E0D8] pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.1em] text-[#0E4D46] uppercase">
            Schedule
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#141F1E] sm:text-3xl">
            Upcoming events
          </h1>
          <p className="text-sm text-[#5A6866]">
            {isAuthenticated && events.length > 0 ? (
              <span className="tabular-nums">
                {pagination.total} upcoming &middot; {totalSeatsOnPage} seats on
                page &middot; from {formatCurrency(lowestPriceOnPage)}
              </span>
            ) : (
              'Concerts, conferences, sports fixtures, and theatre performances.'
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {isAuthenticated ? (
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link to="/bookings" />}
              className="h-9 rounded-md border-[#DDD6CA] bg-white px-4 text-xs font-medium text-[#141F1E] hover:bg-[#F3EFE7]"
            >
              My Bookings
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              nativeButton={false}
              render={<Link to="/auth" />}
              className="h-9 rounded-md bg-[#D94E2B] px-4 text-xs font-medium text-white hover:bg-[#BF4122]"
            >
              Sign in to book
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </header>

      {!isAuthenticated ? (
        <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-semibold text-[#141F1E]">
            Sign in to view the event schedule
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5A6866]">
            Upcoming event listings and ticket reservations require an active
            session. Sign in or create a member account to continue.
          </p>
          <Button
            nativeButton={false}
            render={<Link to="/auth" />}
            className="mt-5 h-9 rounded-md bg-[#D94E2B] px-5 text-xs font-medium text-white hover:bg-[#BF4122]"
          >
            Sign in or Register
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </section>
      ) : (
        <>
          <EventFilters
            filters={filters}
            onChange={handleFiltersChange}
            onReset={handleResetFilters}
          />

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse rounded-xl border border-[#E5E0D8] bg-white"
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white px-4 py-14 text-center">
              <h2 className="text-base font-semibold text-[#141F1E]">
                No matching events
              </h2>
              <p className="mt-1 text-sm text-[#5A6866]">
                Adjust your search keywords, location, date range, or price
                filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 h-8 rounded-md border-[#DDD6CA] text-xs"
                onClick={handleResetFilters}
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBook={handleBookClick}
                  />
                ))}
              </div>

              <PaginationControls
                pagination={pagination}
                onPageChange={setPage}
                itemLabel="events"
              />
            </div>
          )}
        </>
      )}

      <BookTicketsDialog
        event={selectedEvent}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={handleConfirmBooking}
      />
    </div>
  );
}
