import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  DollarSign,
  MapPin,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Ticket,
  Trash2,
} from 'lucide-react';
import { AddSeatsDialog } from '@/components/AddSeatsDialog';
import { EventFormDialog } from '@/components/EventFormDialog';
import { EventSalesDialog } from '@/components/EventSalesDialog';
import { PaginationControls } from '@/components/PaginationControls';
import { StatusAlert } from '@/components/StatusAlert';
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

  const loadData = useCallback(async (targetPage: number) => {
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
      setEvents(eventsResult.items);
      setPagination(eventsResult.pagination);
      setStats(statsResult);
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'Failed to load events.',
      });
    } finally {
      setLoading(false);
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

  const renderStatusBadge = (event: EventItem) => {
    const started = isEventStarted(event.dateTime);
    const soldOut = event.seatsAvailable === 0;

    if (started) {
      return (
        <Badge variant="secondary" className="bg-[#E5E0D8] text-[#52605F]">
          Past
        </Badge>
      );
    }
    if (soldOut) {
      return <Badge variant="destructive">Sold Out</Badge>;
    }
    return (
      <Badge
        variant="outline"
        className="border-[#B2D8D3] bg-[#EBF4F2] font-semibold text-[#0E5A53]"
      >
        On Sale
      </Badge>
    );
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6DFD5] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="gap-1 border border-[#B2D8D3] bg-[#EBF4F2] text-[#0E5A53] hover:bg-[#EBF4F2]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administrator Console
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#122625] sm:text-3xl">
            Event &amp; Revenue Console
          </h1>
          <p className="text-sm text-[#5C6C6B]">
            Create, edit, delete events, release seats, and monitor sales
            revenue.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="shrink-0 rounded-full bg-[#E0522E] px-5 text-white shadow-xs hover:bg-[#C94422]"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm" className="border-[#E6DFD5] bg-white">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#5C6C6B]">
                Total Events
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#122625]">
                {stats.totals.totalEvents}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F0E8] text-[#0E5A53]">
              <CalendarDays className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#B2D8D3] bg-[#EBF4F2]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#0E5A53]">
                Upcoming / Open Seats
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#0E423D]">
                {stats.totals.upcomingEvents} &middot; {stats.totals.openSeats}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0E5A53] shadow-2xs">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#F7C5B7] bg-[#FFF0EB]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#B83B1D]">
                Tickets Sold
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#8E2B14]">
                {stats.totals.totalTicketsSold}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#E0522E] shadow-2xs">
              <Ticket className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#B2D8D3] bg-[#0E423D] text-white">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#C4DFDC]">
                Total Revenue
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-white">
                {formatCurrency(stats.totals.totalRevenue)}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-[#FF9E85]">
              <DollarSign className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>
      </div>

      {feedback && (
        <StatusAlert
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Card className="border-[#E6DFD5] bg-white shadow-xs">
        <CardHeader>
          <CardTitle className="text-[#122625]">Event Catalog</CardTitle>
          <CardDescription>
            All scheduled and past events with live sales and seat availability.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="h-48 animate-pulse rounded-lg bg-[#F4F0E8]" />
          ) : events.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5C6C6B]">
              No events created yet. Click &ldquo;Add New Event&rdquo; to create
              your first event.
            </div>
          ) : (
            <>
              {/* Desktop Non-Scrolling Table */}
              <div className="hidden lg:block">
                <Table className="w-full table-fixed">
                  <TableHeader>
                    <TableRow className="bg-[#FAF8F5]">
                      <TableHead className="w-[24%] whitespace-normal">
                        Event
                      </TableHead>
                      <TableHead className="w-[22%] whitespace-normal">
                        Venue &amp; Schedule
                      </TableHead>
                      <TableHead className="w-[10%]">Price</TableHead>
                      <TableHead className="w-[9%]">Open</TableHead>
                      <TableHead className="w-[14%]">Sales</TableHead>
                      <TableHead className="w-[21%] text-right">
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
                          className="hover:bg-[#FAF8F5]/70"
                        >
                          <TableCell className="whitespace-normal">
                            <div className="min-w-0 space-y-1.5">
                              <p className="break-words font-semibold text-[#122625]">
                                {event.name}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className={CATEGORY_STYLES[event.category]}
                                >
                                  {CATEGORY_LABELS[event.category]}
                                </Badge>
                                <span className="rounded bg-[#F4F0E8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#425251]">
                                  {event.eventCode}
                                </span>
                                {renderStatusBadge(event)}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-normal text-[#4D5D5C]">
                            <div className="min-w-0 space-y-1">
                              <p className="break-words text-sm font-medium text-[#122625]">
                                {event.venue}
                              </p>
                              <p className="break-words text-xs text-[#5C6C6B]">
                                {formatEventLocation(event)}
                              </p>
                              <p className="text-xs text-[#6B7A79]">
                                {formatEventDateTime(event.dateTime)}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="font-bold text-[#122625]">
                            {formatCurrency(event.ticketPrice)}
                          </TableCell>
                          <TableCell className="font-semibold text-[#122625]">
                            {event.seatsAvailable}
                          </TableCell>
                          <TableCell className="whitespace-normal">
                            <div className="space-y-0.5">
                              <p className="text-sm font-bold text-[#0E5A53]">
                                {formatCurrency(eventStats.totalRevenue)}
                              </p>
                              <p className="text-xs text-[#5C6C6B]">
                                {eventStats.ticketsSold} sold
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                className="border-[#F7C5B7] bg-[#FFF0EB] text-[#B83B1D] hover:bg-[#FDE1D8]"
                                onClick={() => setSalesTarget(event)}
                              >
                                <BarChart3 className="h-3.5 w-3.5" />
                                Sales
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                className="border-[#B2D8D3] bg-[#EBF4F2] text-[#0E5A53] hover:bg-[#D7EBE7]"
                                onClick={() => setSeatsTarget(event)}
                              >
                                <PlusCircle className="h-3.5 w-3.5" />
                                Seats
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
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
                                variant="destructive"
                                size="xs"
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

              {/* Mobile & Tablet Card Stack (Zero Horizontal Scroll) */}
              <div className="space-y-3 lg:hidden">
                {events.map((event) => {
                  const eventStats = stats.perEvent[event.id] ?? {
                    ticketsSold: 0,
                    bookingsCount: 0,
                    totalRevenue: 0,
                  };

                  return (
                    <div
                      key={event.id}
                      className="space-y-3 rounded-xl border border-[#E6DFD5] bg-[#FAF8F5]/60 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={CATEGORY_STYLES[event.category]}
                            >
                              {CATEGORY_LABELS[event.category]}
                            </Badge>
                            <span className="rounded bg-[#EFEAE1] px-2 py-0.5 font-mono text-[11px] font-medium text-[#425251]">
                              {event.eventCode}
                            </span>
                          </div>
                          <h3 className="break-words font-bold text-[#122625]">
                            {event.name}
                          </h3>
                        </div>
                        {renderStatusBadge(event)}
                      </div>

                      <div className="space-y-1 text-xs text-[#4D5D5C]">
                        <p className="flex items-start gap-1.5 break-words">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E5A53]" />
                          <span>
                            {[event.venue, formatEventLocation(event)]
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#E0522E]" />
                          {formatEventDateTime(event.dateTime)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD5] pt-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="text-sm font-extrabold text-[#122625]">
                            {formatCurrency(event.ticketPrice)}
                          </span>
                          <span className="font-semibold text-[#0E5A53]">
                            {event.seatsAvailable} open
                          </span>
                          <span className="font-bold text-[#0E423D]">
                            {eventStats.ticketsSold} sold (
                            {formatCurrency(eventStats.totalRevenue)})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            className="border-[#F7C5B7] bg-[#FFF0EB] text-[#B83B1D] hover:bg-[#FDE1D8]"
                            onClick={() => setSalesTarget(event)}
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            Sales
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            className="border-[#B2D8D3] bg-[#EBF4F2] text-[#0E5A53] hover:bg-[#D7EBE7]"
                            onClick={() => setSeatsTarget(event)}
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            Seats
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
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
                            variant="destructive"
                            size="xs"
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
        </CardContent>
      </Card>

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
