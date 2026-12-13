import { EventCategory } from '@/types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatEventDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Invalid date';
  }
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatEventLocation(location: {
  city?: string;
  state?: string;
  country?: string;
}): string {
  return [location.city, location.state, location.country]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ');
}

export function isEventStarted(isoDate: string): boolean {
  return new Date(isoDate).getTime() <= Date.now();
}

export function toDateTimeLocalInput(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sports',
  theatre: 'Theatre',
};

// Restrained 3-color semantic tags:
// Warm Alabaster/Ink (#FAF8F4 / #F4F0E8 / #141F1E)
// Atlantic Teal (#0E4D46 / #EBF3F1)
// Terracotta Coral (#D94E2B / #FDF0EC)
export const CATEGORY_STYLES: Record<EventCategory, string> = {
  concert: 'bg-[#FDF0EC] text-[#B53B1D] border-[#F4C7BA]',
  conference: 'bg-[#EBF3F1] text-[#0E4D46] border-[#C1DAD5]',
  sports: 'bg-[#0E4D46] text-white border-[#0E4D46]',
  theatre: 'bg-[#F3EFE7] text-[#141F1E] border-[#DDD6CA]',
};
