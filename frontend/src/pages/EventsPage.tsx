import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Lock, Ticket, TicketCheck } from 'lucide-react';
import { BookTicketsDialog } from '@/components/BookTicketsDialog';
import { EventCard } from '@/components/EventCard';
import { EventFilters } from '@/components/EventFilters';
import { PaginationControls } from '@/components/PaginationControls';
import { StatusAlert } from '@/components/StatusAlert';
import { Badge } from '@/components/ui/badge';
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

  const loadEvents = useCallback(
    async (activeFilters: EventSearchFilters, targetPage: number) => {
      if (!isAuthenticated) {
        setEvents([]);
        setPagination(DEFAULT_PAGINATION);
        setLoading(false);
        return;
      }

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

        setEvents(result.items);
        setPagination(result.pagination);
      } catch (err) {
        setFeedback({
          variant: 'error',
          message:
            err instanceof Error ? err.message : 'Failed to load events.',
        });
      } finally {
        setLoading(false);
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
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Architectural Deep Atlantic Teal Hero Banner */}
      <section className="stage-dot-pattern relative overflow-hidden rounded-3xl bg-[#0E423D] p-6 text-white shadow-md sm:p-9">
        <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#E0522E]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-[#0E5A53]/40 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-3">
            <Badge className="gap-1.5 border border-[#FF8C6B]/40 bg-[#E0522E]/25 px-3 py-1 text-[#FFD1C4] hover:bg-[#E0522E]/30">
              <TicketCheck className="h-3.5 w-3.5 text-[#FF8C6B]" />
              Live Box Office &middot; Upcoming Schedule
            </Badge>
            <h1 className="max-w-2xl text-2xl font-extrabold tracking-tight sm:text-4xl">
              Front-row access to{' '}
              <span className="text-[#FF9E85]">live concerts, sports,</span>{' '}
              conferences & theatre.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#C4DFDC]">
              Explore upcoming events across top venues. Filter by category,
              date, or price and lock in your tickets in seconds.
            </p>
          </div>

          {isAuthenticated && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:shrink-0">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
                <p className="text-xs text-[#B6D5D1]">Matching Shows</p>
                <p className="mt-0.5 text-2xl font-extrabold text-white">
                  {pagination.total}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs">
                <p className="text-xs text-[#B6D5D1]">Seats (Page)</p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#EBF4F2]">
                  {totalSeatsOnPage}
                </p>
              </div>
              <div className="col-span-2 flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-xs sm:col-span-1">
                <p className="text-xs text-[#B6D5D1]">Tickets From</p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#FF9E85]">
                  {events.length > 0 ? formatCurrency(lowestPriceOnPage) : '--'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-3 border-t border-white/15 pt-5">
          {isAuthenticated ? (
            <Button
              nativeButton={false}
              render={<Link to="/bookings" />}
              className="rounded-full bg-[#E0522E] px-5 text-white hover:bg-[#C94422]"
            >
              <Ticket className="h-4 w-4" />
              View My Bookings
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              nativeButton={false}
              render={<Link to="/auth" />}
              className="rounded-full bg-[#E0522E] px-5 text-white hover:bg-[#C94422]"
            >
              Sign In to Browse & Book
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <span className="text-xs text-[#B6D5D1]">
            Instant confirmation &middot; Free cancellation before event starts
          </span>
        </div>
      </section>

      {feedback && (
        <StatusAlert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {!isAuthenticated ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6DFD5] bg-white px-6 py-16 text-center shadow-xs">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF4F2] text-[#0E5A53]">
            <Lock className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-[#122625]">
            Sign in to view upcoming events
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#5C6C6B]">
            Event listings and ticket reservations are protected. Sign in or
            create a free member account to explore live shows and book seats.
          </p>
          <Button
            nativeButton={false}
            render={<Link to="/auth" />}
            className="mt-5 rounded-full bg-[#E0522E] px-6 text-white hover:bg-[#C94422]"
          >
            Sign In or Register
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <>
          <EventFilters
            filters={filters}
            onChange={handleFiltersChange}
            onReset={handleResetFilters}
          />

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-72 animate-pulse rounded-2xl border border-[#E6DFD5] bg-white/70"
                />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CEC2] bg-white px-4 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF4F2] text-[#0E5A53]">
                <CalendarDays className="h-6 w-6" />
              </span>
              <h2 className="mt-3 text-lg font-bold text-[#122625]">
                No matching events found
              </h2>
              <p className="mt-1 max-w-sm text-sm text-[#5C6C6B]">
                Try adjusting your search keywords, category, date range, or
                price filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 rounded-full border-[#0E5A53] text-[#0E5A53] hover:bg-[#EBF4F2]"
                onClick={handleResetFilters}
              >
                Clear All Filters
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
