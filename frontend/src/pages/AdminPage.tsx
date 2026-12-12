import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  MapPin,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { AddSeatsDialog } from '@/components/AddSeatsDialog';
import { EventFormDialog } from '@/components/EventFormDialog';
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
import { CreateEventPayload, EventItem, PaginationMeta } from '@/types';

const ADMIN_EVENTS_PER_PAGE = 8;

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: ADMIN_EVENTS_PER_PAGE,
  total: 0,
  totalPages: 1,
};

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadEvents = useCallback(async (targetPage: number) => {
    setLoading(true);
    try {
      const result = await bookingService.getEventsPaginated({
        includePast: true,
        page: targetPage,
        limit: ADMIN_EVENTS_PER_PAGE,
      });
      setEvents(result.items);
      setPagination(result.pagination);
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
    void loadEvents(page);
  }, [page, loadEvents]);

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
    await loadEvents(page);
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const updated = await bookingService.addSeats(eventId, seats);
    setFeedback({
      variant: 'success',
      message: `Added ${seats} seats to "${updated.name}". New availability: ${updated.seatsAvailable}.`,
    });
    await loadEvents(page);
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
      await loadEvents(nextPage);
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

  const upcomingOnPage = events.filter(
    (e) => !isEventStarted(e.dateTime),
  ).length;
  const soldOutOnPage = events.filter(
    (e) => !isEventStarted(e.dateTime) && e.seatsAvailable === 0,
  ).length;
  const totalSeatsOnPage = events
    .filter((e) => !isEventStarted(e.dateTime))
    .reduce((sum, e) => sum + e.seatsAvailable, 0);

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
        className="border-[#B4E4C6] bg-[#E8F7EE] font-semibold text-[#156936]"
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
            <Badge className="gap-1 border border-[#F6D69B] bg-[#FEF5E6] text-[#9A5B06] hover:bg-[#FEF5E6]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administrator Console
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#122625] sm:text-3xl">
            Event & Seat Inventory
          </h1>
          <p className="text-sm text-[#5C6C6B]">
            Create, edit, delete events, and release additional seats.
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
        <Card size="sm" className="border-[#B2E0E3] bg-[#EBF4F2]">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#0E5A53]">
                Total Events
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#0E423D]">
                {pagination.total}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0E5A53] shadow-2xs">
              <CalendarDays className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#B4E4C6] bg-[#E8F7EE]/75">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#156936]">
                Upcoming (Page)
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#0F4C27]">
                {upcomingOnPage}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#15803D] shadow-2xs">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#F6D69B] bg-[#FEF5E6]/75">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#9A5B06]">
                Open Seats (Page)
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#7A4704]">
                {totalSeatsOnPage}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#D98218] shadow-2xs">
              <Users className="h-5 w-5" />
            </span>
          </CardHeader>
        </Card>

        <Card size="sm" className="border-[#F7C5B7] bg-[#FFF0EB]/80">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardDescription className="font-medium text-[#B83B1D]">
                Sold Out (Page)
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#8E2B14]">
                {soldOutOnPage}
              </CardTitle>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#E0522E] shadow-2xs">
              <AlertTriangle className="h-5 w-5" />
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
            All scheduled and past events registered in the system.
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
                      <TableHead className="w-[27%] whitespace-normal">
                        Event
                      </TableHead>
                      <TableHead className="w-[25%] whitespace-normal">
                        Venue & Schedule
                      </TableHead>
                      <TableHead className="w-[10%]">Price</TableHead>
                      <TableHead className="w-[8%]">Seats</TableHead>
                      <TableHead className="w-[11%]">Status</TableHead>
                      <TableHead className="w-[19%] text-right">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event) => (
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
                        <TableCell>{renderStatusBadge(event)}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              className="border-[#B2E0E3] bg-[#EBF4F2] text-[#0E5A53] hover:bg-[#D7EBE7]"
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
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile & Tablet Card Stack (Zero Horizontal Scroll) */}
              <div className="space-y-3 lg:hidden">
                {events.map((event) => (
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
                        <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#D98218]" />
                        {formatEventDateTime(event.dateTime)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD5] pt-3">
                      <div className="flex items-center gap-4 text-sm">
                        <span className="font-extrabold text-[#122625]">
                          {formatCurrency(event.ticketPrice)}
                        </span>
                        <span className="text-xs font-semibold text-[#0E5A53]">
                          {event.seatsAvailable} seats
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className="border-[#B2E0E3] bg-[#EBF4F2] text-[#0E5A53] hover:bg-[#D7EBE7]"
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
                ))}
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
              ({deleteTarget?.eventCode}). This action cannot be undone.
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
