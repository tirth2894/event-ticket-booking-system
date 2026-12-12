import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { AddSeatsDialog } from '@/components/AddSeatsDialog';
import { EventFormDialog } from '@/components/EventFormDialog';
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
  isEventStarted,
} from '@/lib/formatters';
import { mockBookingService } from '@/services/mockService';
import { CreateEventPayload, EventItem } from '@/types';

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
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

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await mockBookingService.getAllEvents(true);
      setEvents(data);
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
    void loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (
    payload: CreateEventPayload,
    editingId?: string,
  ) => {
    if (editingId) {
      const updated = await mockBookingService.updateEvent(editingId, payload);
      setFeedback({
        variant: 'success',
        message: `Updated event "${updated.name}".`,
      });
    } else {
      const created = await mockBookingService.createEvent(payload);
      setFeedback({
        variant: 'success',
        message: `Created event "${created.name}" (${created.eventCode}).`,
      });
    }
    await loadEvents();
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const updated = await mockBookingService.addSeats(eventId, seats);
    setFeedback({
      variant: 'success',
      message: `Added ${seats} seats to "${updated.name}". New availability: ${updated.seatsAvailable}.`,
    });
    await loadEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await mockBookingService.deleteEvent(deleteTarget.id);
      setFeedback({
        variant: 'success',
        message: `Deleted event "${deleteTarget.name}".`,
      });
      setDeleteTarget(null);
      await loadEvents();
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

  const upcomingCount = events.filter((e) => !isEventStarted(e.dateTime)).length;
  const soldOutCount = events.filter(
    (e) => !isEventStarted(e.dateTime) && e.seatsAvailable === 0,
  ).length;
  const totalSeats = events
    .filter((e) => !isEventStarted(e.dateTime))
    .reduce((sum, e) => sum + e.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6DFD5] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="space-y-1">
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
          className="rounded-full bg-[#E0522E] px-5 text-white shadow-xs hover:bg-[#C94422]"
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
                {events.length}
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
                Upcoming Events
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#0F4C27]">
                {upcomingCount}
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
                Open Seats
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#7A4704]">
                {totalSeats}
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
                Sold Out Upcoming
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-extrabold text-[#8E2B14]">
                {soldOutCount}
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
        <CardContent>
          {loading ? (
            <div className="h-48 animate-pulse rounded-lg bg-[#F4F0E8]" />
          ) : events.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5C6C6B]">
              No events created yet. Click &ldquo;Add New Event&rdquo; to create
              your first event.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Code</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Venue</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Seats</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => {
                  const started = isEventStarted(event.dateTime);
                  const soldOut = event.seatsAvailable === 0;

                  return (
                    <TableRow key={event.id} className="hover:bg-[#FAF8F5]/70">
                      <TableCell>
                        <span className="rounded bg-[#F4F0E8] px-2 py-0.5 font-mono text-xs font-medium text-[#425251]">
                          {event.eventCode}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#122625]">
                            {event.name}
                          </p>
                          <Badge
                            variant="outline"
                            className={CATEGORY_STYLES[event.category]}
                          >
                            {CATEGORY_LABELS[event.category]}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-[#4D5D5C]">
                        {event.venue}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-[#4D5D5C]">
                        {formatEventDateTime(event.dateTime)}
                      </TableCell>
                      <TableCell className="font-bold text-[#122625]">
                        {formatCurrency(event.ticketPrice)}
                      </TableCell>
                      <TableCell className="font-semibold text-[#122625]">
                        {event.seatsAvailable}
                      </TableCell>
                      <TableCell>
                        {started ? (
                          <Badge
                            variant="secondary"
                            className="bg-[#E5E0D8] text-[#52605F]"
                          >
                            Past
                          </Badge>
                        ) : soldOut ? (
                          <Badge variant="destructive">Sold Out</Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-[#B4E4C6] bg-[#E8F7EE] font-semibold text-[#156936]"
                          >
                            On Sale
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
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
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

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
