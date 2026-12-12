import {
  CalendarClock,
  MapPin,
  Mic2,
  Music,
  Theater,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  CATEGORY_BAR_COLORS,
  CATEGORY_ICON_BG,
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  formatCurrency,
  formatEventDateTime,
  formatEventLocation,
  isEventStarted,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { EventCategory, EventItem } from '@/types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const CATEGORY_ICONS: Record<EventCategory, typeof Music> = {
  concert: Music,
  conference: Mic2,
  sports: Trophy,
  theatre: Theater,
};

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventStarted(event.dateTime);
  const disabled = soldOut || started;
  const lowAvailability = !soldOut && !started && event.seatsAvailable <= 10;
  const CategoryIcon = CATEGORY_ICONS[event.category];

  let buttonLabel = 'Book Tickets';
  if (started) buttonLabel = 'Event Started';
  else if (soldOut) buttonLabel = 'Sold Out';

  return (
    <Card className="group relative flex h-full flex-col justify-between overflow-hidden border-[#E6DFD5] bg-white pt-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0E5A53]/35 hover:shadow-md">
      {/* Category Color Accent Bar */}
      <div className={cn('h-1.5 w-full', CATEGORY_BAR_COLORS[event.category])} />

      <div className="flex-1 pt-4">
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-lg',
                  CATEGORY_ICON_BG[event.category],
                )}
              >
                <CategoryIcon className="h-4 w-4" />
              </span>
              <Badge
                variant="outline"
                className={CATEGORY_STYLES[event.category]}
              >
                {CATEGORY_LABELS[event.category]}
              </Badge>
            </div>
            <span className="rounded-md bg-[#F4F0E8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#52605F]">
              {event.eventCode}
            </span>
          </div>

          <CardTitle className="line-clamp-2 text-lg font-bold leading-snug text-[#122625] transition-colors group-hover:text-[#0E5A53]">
            {event.name}
          </CardTitle>
        </CardHeader>

        <CardContent className="mt-3 space-y-2.5 text-sm text-[#4D5D5C]">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0E5A53]" />
            <div className="min-w-0">
              <p className="line-clamp-1 font-medium text-[#122625]">
                {event.venue}
              </p>
              <p className="line-clamp-1 text-xs text-[#6B7A79]">
                {formatEventLocation(event)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <CalendarClock className="h-4 w-4 shrink-0 text-[#E0522E]" />
            <span>{formatEventDateTime(event.dateTime)}</span>
          </div>

          {/* Ticket Stub Dashed Divider */}
          <div className="my-3 border-t border-dashed border-[#E2DBD0]" />

          <div className="flex items-center justify-between pt-0.5">
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#0E5A53]" />
              {soldOut ? (
                <Badge variant="destructive" className="font-semibold">
                  Sold Out
                </Badge>
              ) : lowAvailability ? (
                <Badge
                  variant="outline"
                  className="border-[#F7C5B7] bg-[#FFF0EB] font-semibold text-[#B83B1D]"
                >
                  Only {event.seatsAvailable} left
                </Badge>
              ) : (
                <span className="text-xs font-semibold text-[#0E5A53]">
                  {event.seatsAvailable} seats left
                </span>
              )}
            </div>

            <div className="text-right">
              <span className="text-xl font-extrabold text-[#122625]">
                {formatCurrency(event.ticketPrice)}
              </span>
              <span className="ml-1 text-xs text-[#6B7A79]">/ seat</span>
            </div>
          </div>
        </CardContent>
      </div>

      <CardFooter className="mt-4 border-t border-[#F0EAE0] bg-[#FAF8F5] py-3">
        <Button
          type="button"
          className={cn(
            'h-9 w-full rounded-xl font-semibold transition-colors',
            disabled
              ? 'bg-[#E5E0D8] text-[#6E7B7A]'
              : 'bg-[#E0522E] text-white shadow-xs hover:bg-[#C94422]',
          )}
          disabled={disabled}
          onClick={() => onBook(event)}
        >
          <Ticket className="h-4 w-4" />
          {buttonLabel}
        </Button>
      </CardFooter>
    </Card>
  );
}
