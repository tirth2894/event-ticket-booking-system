import { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { AddSeatsDialog } from '@/components/AddSeatsDialog';
import { EventFormDialog } from '@/components/EventFormDialog';
import { EventSalesDialog } from '@/components/EventSalesDialog';
import { PaginationControls } from '@/components/PaginationControls';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  AdminStatsResponse,
  CreateEventPayload,
  EventItem,
  PaginationMeta,
} from '@/types';

const ADMIN_EVENTS_PER_PAGE = 8;

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: ADMIN_EVENTS_PER_PAGE,
  total: 0,
  totalPages: 1,
};

const DEFAULT_STATS: AdminStatsResponse = {
  totals: {
    totalEvents: 0,
    upcomingEvents: 0,
    openSeats: 0,
    soldOutUpcoming: 0,
    totalTicketsSold: 0,
    totalRevenue: 0,
  },
  perEvent: {},
};

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [stats, setStats] = useState<AdminStatsResponse>(DEFAULT_STATS);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [salesTarget, setSalesTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const requestSeqRef = useRef(0);

  const loadData = useCallback(async (targetPage: number) => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    try {
      const [eventsResult, statsResult] = await Promise.all([
        bookingService.getEventsPaginated({
          includePast: true,
          page: targetPage,
          limit: ADMIN_EVENTS_PER_PAGE,
        }),
        bookingService.getAdminStats(),
      ]);
      if (requestId !== requestSeqRef.current) return;
      if (
        eventsResult.items.length === 0 &&
        targetPage > 1 &&
        eventsResult.pagination.totalPages >= 1 &&
        targetPage > eventsResult.pagination.totalPages
      ) {
        setPage(eventsResult.pagination.totalPages);
        return;
      }
      setEvents(eventsResult.items);
      setPagination(eventsResult.pagination);
      setStats(statsResult);
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'Failed to load events.',
      });
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadData(page);
  }, [page, loadData]);

  const handleSaveEvent = async (
    payload: CreateEventPayload,
    editingId?: string,
  ) => {
    if (editingId) {
      const updated = await bookingService.updateEvent(editingId, payload);
      setFeedback({
        variant: 'success',
        message: `Updated event "${updated.name}".`,
      });
    } else {
      const created = await bookingService.createEvent(payload);
      setFeedback({
        variant: 'success',
        message: `Created event "${created.name}" (${created.eventCode}).`,
      });
    }
    await loadData(page);
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const updated = await bookingService.addSeats(eventId, seats);
    setFeedback({
      variant: 'success',
      message: `Added ${seats} seats to "${updated.name}". New availability: ${updated.seatsAvailable}.`,
    });
    await loadData(page);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await bookingService.deleteEvent(deleteTarget.id);
      setFeedback({
        variant: 'success',
        message: `Deleted event "${deleteTarget.name}".`,
      });
      setDeleteTarget(null);
      const nextPage = events.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await loadData(nextPage);
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete event.',
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const renderStatusText = (event: EventItem) => {
    const started = isEventStarted(event.dateTime);
    const soldOut = event.seatsAvailable === 0;

    if (started) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6866]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9CA6A4]" />
          Past
        </span>
      );
    }
    if (soldOut) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D94E2B]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D94E2B]" />
          Sold Out
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E4D46]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#0E4D46]" />
        On Sale
      </span>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {feedback && (
        <StatusAlert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Open Editorial Console Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold tracking-[0.1em] text-[#0E4D46] uppercase">
            Administration
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#141F1E] sm:text-3xl">
            Event &amp; Revenue Console
          </h1>
          <p className="text-sm text-[#5A6866]">
            Manage event inventory, release additional seats, and track sales.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="h-9 shrink-0 rounded-md bg-[#D94E2B] px-4 text-xs font-medium text-white hover:bg-[#BF4122]"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </Button>
      </header>

      {/* Hairline KPI Strip */}
      <dl className="grid grid-cols-2 gap-4 border-y border-[#E5E0D8] py-4 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#E5E0D8]">
        <div className="lg:pr-6">
          <dt className="text-xs font-medium text-[#5A6866]">Total Events</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#141F1E]">
            {stats.totals.totalEvents}
          </dd>
        </div>
        <div className="lg:px-6">
          <dt className="text-xs font-medium text-[#5A6866]">
            Upcoming / Open Seats
          </dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#141F1E]">
            {stats.totals.upcomingEvents} &middot; {stats.totals.openSeats}
          </dd>
        </div>
        <div className="lg:px-6">
          <dt className="text-xs font-medium text-[#5A6866]">Tickets Sold</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#141F1E]">
            {stats.totals.totalTicketsSold}
          </dd>
        </div>
        <div className="lg:pl-6">
          <dt className="text-xs font-medium text-[#5A6866]">Total Revenue</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#0E4D46]">
            {formatCurrency(stats.totals.totalRevenue)}
          </dd>
        </div>
      </dl>

      {/* Catalog Container */}
      <section className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-white">
        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-md bg-[#F3EFE7]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="px-4 py-14 text-center text-sm text-[#5A6866]">
            No events created yet. Click &ldquo;Add New Event&rdquo; to publish
            your first listing.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block">
              <Table className="w-full table-fixed">
                <TableHeader>
                  <TableRow className="border-b border-[#E5E0D8] bg-[#FAF8F4] hover:bg-[#FAF8F4]">
                    <TableHead className="w-[26%] pl-5 text-xs font-medium text-[#5A6866] whitespace-normal">
                      Event
                    </TableHead>
                    <TableHead className="w-[24%] text-xs font-medium text-[#5A6866] whitespace-normal">
                      Venue &amp; Schedule
                    </TableHead>
                    <TableHead className="w-[9%] text-xs font-medium text-[#5A6866]">
                      Price
                    </TableHead>
                    <TableHead className="w-[8%] text-xs font-medium text-[#5A6866]">
                      Open
                    </TableHead>
                    <TableHead className="w-[13%] text-xs font-medium text-[#5A6866]">
                      Sales
                    </TableHead>
                    <TableHead className="w-[20%] pr-5 text-right text-xs font-medium text-[#5A6866]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.map((event) => {
                    const eventStats = stats.perEvent[event.id] ?? {
                      ticketsSold: 0,
                      bookingsCount: 0,
                      totalRevenue: 0,
                    };

                    return (
                      <TableRow
                        key={event.id}
                        className="border-b border-[#EFEBE3] last:border-b-0 hover:bg-[#FAF8F4]/70"
                      >
                        <TableCell className="py-3.5 pl-5 whitespace-normal">
                          <div className="min-w-0 space-y-1.5">
                            <p className="break-words text-sm font-semibold text-[#141F1E]">
                              {event.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  'inline-flex rounded-sm border px-1.5 py-0.5 text-[11px] font-medium',
                                  CATEGORY_STYLES[event.category],
                                )}
                              >
                                {CATEGORY_LABELS[event.category]}
                              </span>
                              <span className="font-mono text-[11px] text-[#5A6866]">
                                {event.eventCode}
                              </span>
                              {renderStatusText(event)}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 whitespace-normal">
                          <div className="min-w-0 space-y-0.5">
                            <p className="break-words text-sm text-[#141F1E]">
                              {event.venue}
                            </p>
                            <p className="break-words text-xs text-[#5A6866]">
                              {formatEventLocation(event)}
                            </p>
                            <p className="text-xs tabular-nums text-[#73807E]">
                              {formatEventDateTime(event.dateTime)}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium tabular-nums text-[#141F1E]">
                          {formatCurrency(event.ticketPrice)}
                        </TableCell>
                        <TableCell className="text-sm tabular-nums text-[#141F1E]">
                          {event.seatsAvailable}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="space-y-0.5">
                            <p className="text-sm font-semibold tabular-nums text-[#0E4D46]">
                              {formatCurrency(eventStats.totalRevenue)}
                            </p>
                            <p className="text-xs tabular-nums text-[#5A6866]">
                              {eventStats.ticketsSold} sold
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              className="h-7 rounded-md px-2 text-xs text-[#141F1E] hover:bg-[#F3EFE7]"
                              onClick={() => setSalesTarget(event)}
                            >
                              <BarChart3 className="h-3.5 w-3.5" />
                              Sales
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              className="h-7 rounded-md px-2 text-xs text-[#0E4D46] hover:bg-[#EBF3F1]"
                              onClick={() => setSeatsTarget(event)}
                            >
                              <PlusCircle className="h-3.5 w-3.5" />
                              Seats
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              className="h-7 rounded-md px-2 text-xs text-[#5A6866] hover:bg-[#F3EFE7] hover:text-[#141F1E]"
                              onClick={() => {
                                setEditingEvent(event);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              className="h-7 rounded-md px-2 text-xs text-[#D94E2B] hover:bg-[#FDF0EC] hover:text-[#B53B1D]"
                              onClick={() => setDeleteTarget(event)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile & Tablet Stacked Rows */}
            <div className="divide-y divide-[#EFEBE3] lg:hidden">
              {events.map((event) => {
                const eventStats = stats.perEvent[event.id] ?? {
                  ticketsSold: 0,
                  bookingsCount: 0,
                  totalRevenue: 0,
                };

                return (
                  <div key={event.id} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex rounded-sm border px-1.5 py-0.5 text-[11px] font-medium',
                              CATEGORY_STYLES[event.category],
                            )}
                          >
                            {CATEGORY_LABELS[event.category]}
                          </span>
                          <span className="font-mono text-[11px] text-[#5A6866]">
                            {event.eventCode}
                          </span>
                        </div>
                        <h3 className="break-words text-base font-semibold text-[#141F1E]">
                          {event.name}
                        </h3>
                      </div>
                      {renderStatusText(event)}
                    </div>

                    <p className="break-words text-xs text-[#5A6866]">
                      {formatEventDateTime(event.dateTime)} &middot;{' '}
                      {[event.venue, formatEventLocation(event)]
                        .filter(Boolean)
                        .join(', ')}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                        <span className="text-sm font-semibold text-[#141F1E]">
                          {formatCurrency(event.ticketPrice)}
                        </span>
                        <span className="text-[#5A6866]">
                          {event.seatsAvailable} open
                        </span>
                        <span className="font-medium text-[#0E4D46]">
                          {eventStats.ticketsSold} sold (
                          {formatCurrency(eventStats.totalRevenue)})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="h-7 rounded-md border-[#DDD6CA] text-xs"
                          onClick={() => setSalesTarget(event)}
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          Sales
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="h-7 rounded-md border-[#DDD6CA] text-xs text-[#0E4D46]"
                          onClick={() => setSeatsTarget(event)}
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Seats
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="h-7 rounded-md border-[#DDD6CA] text-xs"
                          onClick={() => {
                            setEditingEvent(event);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="h-7 rounded-md border-[#F4C7BA] bg-[#FDF0EC] text-xs text-[#B53B1D]"
                          onClick={() => setDeleteTarget(event)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <PaginationControls
        pagination={pagination}
        onPageChange={setPage}
        itemLabel="events"
      />

      <EventFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingEvent={editingEvent}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsDialog
        event={seatsTarget}
        open={Boolean(seatsTarget)}
        onOpenChange={(open) => {
          if (!open) setSeatsTarget(null);
        }}
        onConfirm={handleAddSeats}
      />

      <EventSalesDialog
        event={salesTarget}
        open={Boolean(salesTarget)}
        onOpenChange={(open) => {
          if (!open) setSalesTarget(null);
        }}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Event?</DialogTitle>
            <DialogDescription>
              This will permanently remove <strong>{deleteTarget?.name}</strong>{' '}
              ({deleteTarget?.eventCode}). Events with active confirmed bookings
              cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
