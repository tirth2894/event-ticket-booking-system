import { Calendar, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  formatCurrency,
  formatEventDateTime,
  formatEventLocation,
  isEventStarted,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { EventItem } from '@/types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventStarted(event.dateTime);
  const disabled = soldOut || started;
  const lowAvailability = !soldOut && !started && event.seatsAvailable <= 10;

  let buttonLabel = 'Book Tickets';
  if (started) buttonLabel = 'Event Started';
  else if (soldOut) buttonLabel = 'Sold Out';

  return (
    <article className="group flex h-full flex-col justify-between rounded-xl border border-[#E5E0D8] bg-white p-5 transition-colors hover:border-[#0E4D46]/45">
      <div>
        {/* Category & Event Code */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              'inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-medium',
              CATEGORY_STYLES[event.category],
            )}
          >
            {CATEGORY_LABELS[event.category]}
          </span>
          <span className="font-mono text-[11px] text-[#5A6866]">
            {event.eventCode}
          </span>
        </div>

        {/* Title */}
        <h2 className="mt-3 line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight text-[#141F1E]">
          {event.name}
        </h2>

        {/* Schedule & Venue */}
        <div className="mt-3.5 space-y-2 text-sm text-[#5A6866]">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#5A6866]" />
            <span className="tabular-nums text-[13px] font-medium text-[#141F1E]/85">
              {formatEventDateTime(event.dateTime)}
            </span>
          </div>

          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5A6866]" />
            <div className="min-w-0">
              <p className="line-clamp-1 text-[13px] font-medium text-[#141F1E]/85">
                {event.venue}
              </p>
              <p className="line-clamp-1 text-xs text-[#5A6866]">
                {formatEventLocation(event)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Price, Availability & Action */}
      <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#EFEBE3] pt-4">
        <div>
          <p className="text-lg font-bold tabular-nums leading-none text-[#141F1E]">
            {formatCurrency(event.ticketPrice)}
          </p>
          <p
            className={cn(
              'mt-1.5 text-xs font-medium tabular-nums',
              soldOut || lowAvailability ? 'text-[#D94E2B]' : 'text-[#0E4D46]',
            )}
          >
            {soldOut
              ? 'No seats remaining'
              : lowAvailability
                ? `Only ${event.seatsAvailable} left`
                : `${event.seatsAvailable} seats left`}
          </p>
        </div>

        <Button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className={cn(
            'h-9 rounded-md px-4 text-xs font-medium transition-colors',
            disabled
              ? 'bg-[#EFEBE3] text-[#5A6866]'
              : 'bg-[#D94E2B] text-white hover:bg-[#BF4122]',
          )}
        >
          {buttonLabel}
        </Button>
      </div>
    </article>
  );
}
