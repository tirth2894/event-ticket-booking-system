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

// Strictly unified to the 3 project colors:
// 1) Warm Alabaster / Ink (#FAF8F5 / #F4F0E8 / #122625)
// 2) Atlantic Teal (#0E5A53 / #0E423D / #EBF4F2)
// 3) Terracotta Coral (#E0522E / #B83B1D / #FFF0EB)
export const CATEGORY_STYLES: Record<EventCategory, string> = {
  concert: 'bg-[#FFF0EB] text-[#B83B1D] border-[#F7C5B7]',
  conference: 'bg-[#EBF4F2] text-[#0E5A53] border-[#B2D8D3]',
  sports: 'bg-[#0E423D] text-white border-[#0E423D]',
  theatre: 'bg-[#F4F0E8] text-[#122625] border-[#D6CEC2]',
};

export const CATEGORY_BAR_COLORS: Record<EventCategory, string> = {
  concert: 'bg-[#E0522E]',
  conference: 'bg-[#0E5A53]',
  sports: 'bg-[#0E423D]',
  theatre: 'bg-[#122625]',
};

export const CATEGORY_ICON_BG: Record<EventCategory, string> = {
  concert: 'bg-[#FFF0EB] text-[#E0522E]',
  conference: 'bg-[#EBF4F2] text-[#0E5A53]',
  sports: 'bg-[#EBF4F2] text-[#0E423D]',
  theatre: 'bg-[#F4F0E8] text-[#122625]',
};
