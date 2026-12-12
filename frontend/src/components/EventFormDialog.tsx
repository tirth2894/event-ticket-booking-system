import { FormEvent, useEffect, useState } from 'react';
import { SearchableSelect } from '@/components/SearchableSelect';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CATEGORY_LABELS, toDateTimeLocalInput } from '@/lib/formatters';
import { ALL_COUNTRIES, getStatesForCountry } from '@/lib/locations';
import {
  CreateEventPayload,
  EventCategory,
  EventItem,
} from '@/types';

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingEvent: EventItem | null;
  onSubmit: (payload: CreateEventPayload, editingId?: string) => Promise<void>;
}

const CATEGORIES: EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

export function EventFormDialog({
  open,
  onOpenChange,
  editingEvent,
  onSubmit,
}: EventFormDialogProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState<EventCategory>('concert');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCity(editingEvent.city ?? '');
      setState(editingEvent.state ?? '');
      setCountry(editingEvent.country ?? '');
      setCategory(editingEvent.category);
      setDateTime(toDateTimeLocalInput(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
    } else {
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      setEventCode('');
      setName('');
      setVenue('');
      setCity('');
      setState('');
      setCountry('');
      setCategory('concert');
      setDateTime(toDateTimeLocalInput(nextWeek.toISOString()));
      setTicketPrice('50');
      setSeatsAvailable('100');
    }
  }, [open, editingEvent]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(ticketPrice);
    const parsedSeats = Number(seatsAvailable);

    if (!eventCode.trim()) {
      setError('Event code is required.');
      return;
    }
    if (name.trim().length < 2 || venue.trim().length < 2) {
      setError('Event name and venue must each be at least 2 characters.');
      return;
    }
    if (
      city.trim().length < 2 ||
      state.trim().length < 2 ||
      country.trim().length < 2
    ) {
      setError('City, state, and country must each be at least 2 characters.');
      return;
    }
    if (!dateTime || Number.isNaN(Date.parse(dateTime))) {
      setError('Please enter a valid event date and time.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Ticket price must be 0 or greater.');
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setError('Seats available must be a whole number of 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          eventCode: eventCode.trim(),
          name: name.trim(),
          venue: venue.trim(),
          city: city.trim(),
          state: state.trim(),
          country: country.trim(),
          category,
          dateTime: new Date(dateTime).toISOString(),
          ticketPrice: parsedPrice,
          seatsAvailable: parsedSeats,
        },
        editingEvent?.id,
      );
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingEvent ? 'Edit Event' : 'Create New Event'}
          </DialogTitle>
          <DialogDescription>
            {editingEvent
              ? 'Update the event details below. Event codes must remain unique.'
              : 'Enter the details for the new event. Each event requires a unique code.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <StatusAlert
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="evt-code">Event Code</Label>
              <Input
                id="evt-code"
                placeholder="CON-2026-99"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(value) =>
                  setCategory((value ?? 'concert') as EventCategory)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="evt-name">Event Name</Label>
            <Input
              id="evt-name"
              placeholder="Electric Horizons Festival"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="evt-venue">Venue</Label>
            <Input
              id="evt-venue"
              placeholder="Red Rocks Amphitheatre"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="evt-country">Country</Label>
              <SearchableSelect
                id="evt-country"
                value={country}
                onChange={(nextCountry) => {
                  setCountry(nextCountry);
                  const validStates = getStatesForCountry(nextCountry);
                  if (
                    state &&
                    !validStates.some(
                      (s) => s.toLowerCase() === state.toLowerCase(),
                    )
                  ) {
                    setState('');
                  }
                }}
                options={ALL_COUNTRIES}
                placeholder="Select country"
                searchPlaceholder="Search country..."
                allowCustom
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evt-state">State</Label>
              <SearchableSelect
                id="evt-state"
                value={state}
                onChange={setState}
                options={getStatesForCountry(country)}
                placeholder={country ? 'Select state' : 'Select state'}
                searchPlaceholder="Search state..."
                allowCustom
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evt-city">City</Label>
              <Input
                id="evt-city"
                placeholder="Morrison"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="evt-datetime">Date & Time</Label>
            <Input
              id="evt-datetime"
              type="datetime-local"
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="evt-price">Ticket Price ($)</Label>
              <Input
                id="evt-price"
                type="number"
                min={0}
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="evt-seats">Seats Available</Label>
              <Input
                id="evt-seats"
                type="number"
                min={0}
                step={1}
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[#0E5A53] text-white hover:bg-[#0A4640]"
            >
              {submitting
                ? 'Saving...'
                : editingEvent
                  ? 'Save Changes'
                  : 'Create Event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
