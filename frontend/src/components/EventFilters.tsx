import { useState } from 'react';
import { ChevronDown, ChevronUp, Search, SlidersHorizontal, X } from 'lucide-react';
import { SearchableSelect } from '@/components/SearchableSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CATEGORY_LABELS } from '@/lib/formatters';
import { ALL_COUNTRIES, getStatesForCountry } from '@/lib/locations';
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
}> = [
  { value: 'all', label: 'All' },
  { value: 'concert', label: CATEGORY_LABELS.concert },
  { value: 'conference', label: CATEGORY_LABELS.conference },
  { value: 'sports', label: CATEGORY_LABELS.sports },
  { value: 'theatre', label: CATEGORY_LABELS.theatre },
];

export function EventFilters({ filters, onChange, onReset }: EventFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const updateField = <K extends keyof EventSearchFilters>(
    key: K,
    value: EventSearchFilters[K],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const activeCategory = filters.category ?? 'all';
  const advancedFilterCount = [
    filters.venue,
    filters.country,
    filters.state,
    filters.city,
    filters.startDate,
    filters.endDate,
    filters.minPrice,
    filters.maxPrice,
  ].filter(Boolean).length;

  const hasAnyFilters = Boolean(
    filters.name ||
      advancedFilterCount > 0 ||
      (filters.category && filters.category !== 'all'),
  );

  return (
    <div className="space-y-3">
      {/* Primary Discovery Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Event categories"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E0D8] bg-[#F3EFE7] p-1"
        >
          {CATEGORY_OPTIONS.map((option) => {
            const isSelected = activeCategory === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => updateField('category', option.value)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  isSelected
                    ? 'bg-white text-[#141F1E] shadow-2xs'
                    : 'text-[#5A6866] hover:text-[#141F1E]',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[#5A6866]" />
            <Input
              id="filter-name"
              aria-label="Event Name"
              placeholder="Search event name..."
              className="h-9 rounded-md border-[#DDD6CA] bg-white pl-8 text-sm"
              value={filters.name ?? ''}
              onChange={(e) => updateField('name', e.target.value)}
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={cn(
              'h-9 rounded-md border-[#DDD6CA] bg-white px-3 text-xs font-medium',
              (showAdvanced || advancedFilterCount > 0) &&
                'border-[#0E4D46] bg-[#EBF3F1] text-[#0E4D46]',
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
            {advancedFilterCount > 0 && (
              <span className="ml-0.5 rounded-sm bg-[#0E4D46] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {advancedFilterCount}
              </span>
            )}
            {showAdvanced ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </Button>

          {hasAnyFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-9 rounded-md px-2.5 text-xs font-medium text-[#D94E2B] hover:bg-[#FDF0EC] hover:text-[#B53B1D]"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Expandable Secondary Filters */}
      {showAdvanced && (
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-4 sm:p-5">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="filter-venue">Venue</Label>
              <Input
                id="filter-venue"
                placeholder="Arena, hall, stadium..."
                className="h-9 rounded-md bg-[#FAF8F4]"
                value={filters.venue ?? ''}
                onChange={(e) => updateField('venue', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-country">Country</Label>
              <SearchableSelect
                id="filter-country"
                value={filters.country ?? ''}
                onChange={(nextCountry) => {
                  const validStates = getStatesForCountry(nextCountry);
                  const keepState =
                    filters.state &&
                    validStates.some(
                      (s) => s.toLowerCase() === filters.state?.toLowerCase(),
                    );
                  onChange({
                    ...filters,
                    country: nextCountry,
                    state: keepState ? filters.state : '',
                  });
                }}
                options={ALL_COUNTRIES}
                placeholder="All countries"
                searchPlaceholder="Search country..."
                clearable
                triggerClassName="h-9 rounded-md bg-[#FAF8F4]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-state">State</Label>
              <SearchableSelect
                id="filter-state"
                value={filters.state ?? ''}
                onChange={(val) => updateField('state', val)}
                options={getStatesForCountry(filters.country)}
                placeholder="All states"
                searchPlaceholder="Search state..."
                clearable
                triggerClassName="h-9 rounded-md bg-[#FAF8F4]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-city">City</Label>
              <Input
                id="filter-city"
                placeholder="New York, Mumbai..."
                className="h-9 rounded-md bg-[#FAF8F4]"
                value={filters.city ?? ''}
                onChange={(e) => updateField('city', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-start-date">From date</Label>
              <Input
                id="filter-start-date"
                type="date"
                className="h-9 rounded-md bg-[#FAF8F4]"
                value={filters.startDate ?? ''}
                onChange={(e) => updateField('startDate', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-end-date">To date</Label>
              <Input
                id="filter-end-date"
                type="date"
                className="h-9 rounded-md bg-[#FAF8F4]"
                value={filters.endDate ?? ''}
                onChange={(e) => updateField('endDate', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-min-price">Min price ($)</Label>
              <Input
                id="filter-min-price"
                type="number"
                min={0}
                placeholder="0"
                className="h-9 rounded-md bg-[#FAF8F4]"
                value={filters.minPrice ?? ''}
                onChange={(e) => updateField('minPrice', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-max-price">Max price ($)</Label>
              <Input
                id="filter-max-price"
                type="number"
                min={0}
                placeholder="500"
                className="h-9 rounded-md bg-[#FAF8F4]"
                value={filters.maxPrice ?? ''}
                onChange={(e) => updateField('maxPrice', e.target.value)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
