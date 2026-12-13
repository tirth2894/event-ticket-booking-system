import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, QrCode } from 'lucide-react';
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
        dark: '#0E4D46',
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
        <div className="bg-[#0E4D46] px-6 py-5 text-white">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-6">
              <span className="text-[11px] font-semibold tracking-[0.1em] text-[#FF9E85] uppercase">
                StagePass E-Ticket
              </span>
              {linkedEvent && (
                <span className="font-mono text-xs text-white/80">
                  {linkedEvent.eventCode}
                </span>
              )}
            </div>
            <DialogTitle className="mt-1.5 text-lg font-semibold text-white">
              {linkedEvent?.name ?? 'Event Pass'}
            </DialogTitle>
            <DialogDescription className="text-xs text-white/75">
              Present this QR code at the venue entrance for admission.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-col items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] py-4">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for booking ${booking.id}`}
                className="h-36 w-36 rounded-md border border-[#E5E0D8] bg-white p-1"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#5A6866]">
                <QrCode className="h-8 w-8 animate-pulse" />
              </div>
            )}
            <p className="mt-2 font-mono text-[11px] text-[#5A6866]">
              PASS #{booking.id.slice(-8).toUpperCase()}
            </p>
          </div>

          <dl className="divide-y divide-[#EFEBE3] text-sm">
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-[#5A6866]">Pass holder</dt>
              <dd className="font-medium text-[#141F1E]">{holderName}</dd>
            </div>
            {linkedEvent && (
              <>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-[#5A6866]">Category</dt>
                  <dd className="font-medium text-[#141F1E]">
                    {CATEGORY_LABELS[linkedEvent.category]}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2">
                  <dt className="shrink-0 text-[#5A6866]">Venue</dt>
                  <dd className="text-right font-medium text-[#141F1E]">
                    {linkedEvent.venue}
                    {formatEventLocation(linkedEvent)
                      ? `, ${formatEventLocation(linkedEvent)}`
                      : ''}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-[#5A6866]">Date &amp; time</dt>
                  <dd className="text-right font-medium tabular-nums text-[#141F1E]">
                    {formatEventDateTime(linkedEvent.dateTime)}
                  </dd>
                </div>
              </>
            )}
            <div className="flex items-center justify-between pt-3">
              <dt className="font-medium text-[#0E4D46] tabular-nums">
                {booking.tickets}{' '}
                {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
              </dt>
              <dd className="text-base font-bold tabular-nums text-[#141F1E]">
                {formatCurrency(booking.totalPrice)}
              </dd>
            </div>
          </dl>
        </div>

        <DialogFooter className="mx-0 mb-0 rounded-none border-t border-[#E5E0D8] bg-[#FAF8F4] px-6 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            className="h-8 rounded-md border-[#DDD6CA] bg-white text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Pass
          </Button>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-8 rounded-md bg-[#0E4D46] px-4 text-xs text-white hover:bg-[#0A3B35]"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
