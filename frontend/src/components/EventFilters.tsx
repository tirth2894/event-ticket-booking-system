import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CATEGORY_LABELS } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { EventCategory, EventSearchFilters } from '@/types';

interface EventFiltersProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onReset: () => void;
}

const CATEGORY_OPTIONS: Array<{
  value: EventCategory | 'all';
  label: string;
  activeClass: string;
}> = [
  {
    value: 'all',
    label: 'All Events',
    activeClass: 'bg-[#0E4D47] text-white border-[#0E4D47]',
  },
  {
    value: 'concert',
    label: CATEGORY_LABELS.concert,
    activeClass: 'bg-[#E0522E] text-white border-[#E0522E]',
  },
  {
    value: 'conference',
    label: CATEGORY_LABELS.conference,
    activeClass: 'bg-[#0D7377] text-white border-[#0D7377]',
  },
  {
    value: 'sports',
    label: CATEGORY_LABELS.sports,
    activeClass: 'bg-[#15803D] text-white border-[#15803D]',
  },
  {
    value: 'theatre',
    label: CATEGORY_LABELS.theatre,
    activeClass: 'bg-[#D98218] text-white border-[#D98218]',
  },
];

export function EventFilters({ filters, onChange, onReset }: EventFiltersProps) {
  const updateField = <K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const activeCategory = filters.category ?? 'all';
  const hasActiveFilters = Boolean(
    filters.name ||
      filters.venue ||
      (filters.category && filters.category !== 'all') ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice ||
      filters.maxPrice,
  );

  return (
    <Card className="border-[#E6DFD5] bg-white shadow-xs">
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_OPTIONS.map((option) => {
              const isSelected = activeCategory === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateField('category', option.value)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all',
                    isSelected
                      ? option.activeClass
                      : 'border-[#E2DBD0] bg-[#FAF8F5] text-[#425251] hover:border-[#0E5A53]/40 hover:bg-[#EBF4F2]',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-8 rounded-full text-xs text-[#B83B1D] hover:bg-[#FFF0EB] hover:text-[#B83B1D]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-[#F0EAE0] pt-3 text-xs font-semibold tracking-wide text-[#5C6C6B] uppercase">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#0E5A53]" />
          Refine by Venue, Date & Price
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-1.5 lg:col-span-2">
            <Label htmlFor="filter-name">Event Name</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[#0E5A53]" />
              <Input
                id="filter-name"
                placeholder="Search concerts, summits, matches..."
                className="bg-[#FAF8F5] pl-8"
                value={filters.name ?? ''}
                onChange={(e) => updateField('name', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filter-venue">Venue / City</Label>
            <Input
              id="filter-venue"
              placeholder="New York, Boston..."
              className="bg-[#FAF8F5]"
              value={filters.venue ?? ''}
              onChange={(e) => updateField('venue', e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filter-start-date">From Date</Label>
            <Input
              id="filter-start-date"
              type="date"
              className="bg-[#FAF8F5]"
              value={filters.startDate ?? ''}
              onChange={(e) => updateField('startDate', e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filter-end-date">To Date</Label>
            <Input
              id="filter-end-date"
              type="date"
              className="bg-[#FAF8F5]"
              value={filters.endDate ?? ''}
              onChange={(e) => updateField('endDate', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="filter-min-price">Min $</Label>
              <Input
                id="filter-min-price"
                type="number"
                min={0}
                placeholder="0"
                className="bg-[#FAF8F5]"
                value={filters.minPrice ?? ''}
                onChange={(e) => updateField('minPrice', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filter-max-price">Max $</Label>
              <Input
                id="filter-max-price"
                type="number"
                min={0}
                placeholder="500"
                className="bg-[#FAF8F5]"
                value={filters.maxPrice ?? ''}
                onChange={(e) => updateField('maxPrice', e.target.value)}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
