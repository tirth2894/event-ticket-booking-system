import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CalendarClock, MapPin, Printer, QrCode, Ticket } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
  CATEGORY_LABELS,
  CATEGORY_STYLES,
  formatCurrency,
  formatEventDateTime,
  formatEventLocation,
} from '@/lib/formatters';
import { BookingItem } from '@/types';

interface TicketPassDialogProps {
  booking: BookingItem | null;
  holderName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TicketPassDialog({
  booking,
  holderName,
  open,
  onOpenChange,
}: TicketPassDialogProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!open || !booking) {
      setQrDataUrl('');
      return;
    }

    let cancelled = false;
    const payload = JSON.stringify({
      passId: booking.id,
      eventCode: booking.event?.eventCode ?? 'UNKNOWN',
      eventName: booking.event?.name ?? 'Event',
      tickets: booking.tickets,
      holder: holderName,
      status: booking.status,
    });

    void QRCode.toDataURL(payload, {
      width: 180,
      margin: 1,
      color: {
        dark: '#0E423D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, booking, holderName]);

  if (!booking) return null;

  const linkedEvent = booking.event;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-md">
        <div className="stage-dot-pattern bg-[#0E423D] px-5 py-4 text-white">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge className="gap-1 bg-[#E0522E] text-white hover:bg-[#E0522E]">
                <Ticket className="h-3.5 w-3.5" />
                StagePass E-Ticket
              </Badge>
              {linkedEvent && (
                <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs text-[#FF9E85]">
                  {linkedEvent.eventCode}
                </span>
              )}
            </div>
            <DialogTitle className="mt-2 text-lg font-bold text-white">
              {linkedEvent?.name ?? 'Event Pass'}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#C4DFDC]">
              Present this QR code at the venue entrance for admission.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D6CEC2] bg-[#FAF8F5] p-4">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for booking ${booking.id}`}
                className="h-40 w-40 rounded-lg border border-[#E6DFD5] bg-white p-1.5 shadow-2xs"
              />
            ) : (
              <div className="flex h-40 w-40 items-center justify-center rounded-lg border border-[#E6DFD5] bg-white text-[#5C6C6B]">
                <QrCode className="h-10 w-10 animate-pulse" />
              </div>
            )}
            <p className="mt-2 font-mono text-[11px] text-[#5C6C6B]">
              PASS #{booking.id.slice(-8).toUpperCase()}
            </p>
          </div>

          <div className="space-y-2.5 rounded-xl border border-[#E6DFD5] bg-white p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5C6C6B]">Pass Holder</span>
              <span className="font-semibold text-[#122625]">{holderName}</span>
            </div>
            {linkedEvent && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#5C6C6B]">Category</span>
                  <Badge
                    variant="outline"
                    className={CATEGORY_STYLES[linkedEvent.category]}
                  >
                    {CATEGORY_LABELS[linkedEvent.category]}
                  </Badge>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-1 text-[#5C6C6B]">
                    <MapPin className="h-3.5 w-3.5 text-[#0E5A53]" />
                    Venue
                  </span>
                  <span className="text-right font-medium text-[#122625]">
                    {linkedEvent.venue}
                    {formatEventLocation(linkedEvent)
                      ? `, ${formatEventLocation(linkedEvent)}`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[#5C6C6B]">
                    <CalendarClock className="h-3.5 w-3.5 text-[#E0522E]" />
                    Date & Time
                  </span>
                  <span className="text-right font-medium text-[#122625]">
                    {formatEventDateTime(linkedEvent.dateTime)}
                  </span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between border-t border-dashed border-[#E2DBD0] pt-2">
              <span className="font-semibold text-[#0E5A53]">
                {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
              </span>
              <span className="text-base font-extrabold text-[#122625]">
                {formatCurrency(booking.totalPrice)}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="mx-0 mb-0 rounded-none border-t bg-[#FAF8F5] px-5 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print Pass
          </Button>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="bg-[#0E5A53] text-white hover:bg-[#0A4640]"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
