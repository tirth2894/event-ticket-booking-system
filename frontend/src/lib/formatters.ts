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

export const CATEGORY_STYLES: Record<EventCategory, string> = {
  concert:
    'bg-[#FFF0EB] text-[#B83B1D] border-[#F7C5B7] dark:bg-[#3A1912] dark:text-[#FF9E85] dark:border-[#6E2D1E]',
  conference:
    'bg-[#E6F5F6] text-[#0B5D63] border-[#B2E0E3] dark:bg-[#0E2E30] dark:text-[#6EE0E6] dark:border-[#1D5B60]',
  sports:
    'bg-[#E8F7EE] text-[#156936] border-[#B4E4C6] dark:bg-[#102E1C] dark:text-[#6EE7A0] dark:border-[#1D5C37]',
  theatre:
    'bg-[#FEF5E6] text-[#9A5B06] border-[#F6D69B] dark:bg-[#332208] dark:text-[#FCD37D] dark:border-[#6B4710]',
};

export const CATEGORY_BAR_COLORS: Record<EventCategory, string> = {
  concert: 'bg-[#E0522E]',
  conference: 'bg-[#0D7377]',
  sports: 'bg-[#15803D]',
  theatre: 'bg-[#D98218]',
};

export const CATEGORY_ICON_BG: Record<EventCategory, string> = {
  concert: 'bg-[#FFF0EB] text-[#E0522E]',
  conference: 'bg-[#E6F5F6] text-[#0D7377]',
  sports: 'bg-[#E8F7EE] text-[#15803D]',
  theatre: 'bg-[#FEF5E6] text-[#D98218]',
};
