import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PaginationMeta } from '@/types';

interface PaginationControlsProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);

  return pages;
}

export function PaginationControls({
  pagination,
  onPageChange,
  itemLabel = 'results',
}: PaginationControlsProps) {
  const { page, limit, total, totalPages } = pagination;

  if (total === 0 || totalPages <= 1) {
    return null;
  }

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#E6DFD5] bg-white px-4 py-3 shadow-2xs sm:flex-row">
      <p className="text-xs text-[#5C6C6B]">
        Showing <span className="font-semibold text-[#122625]">{startItem}</span>
        &ndash;<span className="font-semibold text-[#122625]">{endItem}</span> of{' '}
        <span className="font-semibold text-[#122625]">{total}</span> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="h-8 rounded-full border-[#E2DBD0] px-3 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </Button>

        {pageNumbers.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 text-xs text-[#6B7A79]"
            >
              &hellip;
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              className={cn(
                'flex h-8 min-w-8 items-center justify-center rounded-full px-2.5 text-xs font-semibold transition-colors',
                entry === page
                  ? 'bg-[#0E4D47] text-white shadow-xs'
                  : 'border border-[#E2DBD0] bg-[#FAF8F5] text-[#3A4A49] hover:bg-[#EBF4F2] hover:text-[#0E4D47]',
              )}
              aria-current={entry === page ? 'page' : undefined}
            >
              {entry}
            </button>
          ),
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="h-8 rounded-full border-[#E2DBD0] px-3 text-xs"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
