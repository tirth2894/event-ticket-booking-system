import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatusAlertProps {
  variant: 'success' | 'error';
  message: string;
  onDismiss?: () => void;
  durationMs?: number;
  className?: string;
}

export function StatusAlert({
  variant,
  message,
  onDismiss,
  durationMs = 4000,
  className,
}: StatusAlertProps) {
  const isError = variant === 'error';

  useEffect(() => {
    if (!onDismiss || durationMs <= 0) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [message, onDismiss, durationMs]);

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'fixed top-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-start justify-between gap-3 rounded-md border px-4 py-3 text-sm shadow-lg backdrop-blur-md animate-in fade-in slide-in-from-top-3 duration-200',
        isError
          ? 'border-[#D94E2B]/35 bg-[#FDF0EC]/95 text-[#B53B1D]'
          : 'border-[#0E4D46]/30 bg-[#EBF3F1]/95 text-[#0A3B35]',
        className,
      )}
    >
      <div className="flex items-start gap-2.5 font-medium">
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D94E2B]" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0E4D46]" />
        )}
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
