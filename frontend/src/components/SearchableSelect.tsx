import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchableSelectProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  options: string[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  clearable?: boolean;
  allowCustom?: boolean;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
}

export function SearchableSelect({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching results',
  clearable = false,
  allowCustom = false,
  disabled = false,
  className,
  triggerClassName,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((opt) => opt.toLowerCase().includes(term));
  }, [options, query]);

  const showCustomOption = useMemo(() => {
    if (!allowCustom) return false;
    const trimmed = query.trim();
    if (trimmed.length < 2) return false;
    return !options.some(
      (opt) => opt.toLowerCase() === trimmed.toLowerCase(),
    );
  }, [allowCustom, options, query]);

  const totalItems = filteredOptions.length + (showCustomOption ? 1 : 0);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const selectOption = (selected: string) => {
    onChange(selected);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery('');
      return;
    }
    if (totalItems === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % totalItems);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + totalItems) % totalItems);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex < filteredOptions.length) {
        selectOption(filteredOptions[activeIndex]);
      } else if (showCustomOption) {
        selectOption(query.trim());
      }
    }
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => {
            if (disabled) return;
            setOpen((prev) => !prev);
            setActiveIndex(0);
          }}
          className={cn(
            'flex h-8 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-2.5 text-left text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
            clearable && value ? 'pr-12' : 'pr-8',
            triggerClassName,
          )}
        >
          <span
            className={cn(
              'truncate',
              value ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {value || placeholder}
          </span>
        </button>

        <div className="pointer-events-none absolute right-2 flex items-center gap-1">
          {clearable && value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setQuery('');
              }}
              className="pointer-events-auto rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={`Clear ${placeholder}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1 overflow-hidden rounded-md border border-[#E2DDD4] bg-white shadow-lg ring-1 ring-black/5"
        >
          <div className="flex items-center gap-2 border-b border-[#E2DDD4] bg-[#FAF8F4] px-2.5 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#0E4D46]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-[#141F1E] outline-none placeholder:text-[#5F6C6A]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(0);
                  searchInputRef.current?.focus();
                }}
                className="rounded p-0.5 text-[#5F6C6A] hover:text-[#141F1E]"
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="max-h-52 overflow-y-auto p-1">
            {filteredOptions.length === 0 && !showCustomOption ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                {emptyMessage}
              </p>
            ) : (
              <>
                {filteredOptions.map((option, idx) => {
                  const isSelected =
                    value.toLowerCase() === option.toLowerCase();
                  const isActive = idx === activeIndex;

                  return (
                    <button
                      key={option}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectOption(option)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors',
                        isActive
                          ? 'bg-[#EBF3F1] text-[#0E4D46]'
                          : 'text-[#141F1E] hover:bg-[#FAF8F4]',
                        isSelected && 'font-semibold text-[#0E4D46]',
                      )}
                    >
                      <span className="truncate">{option}</span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#0E4D46]" />
                      )}
                    </button>
                  );
                })}

                {showCustomOption && (
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseEnter={() => setActiveIndex(filteredOptions.length)}
                    onClick={() => selectOption(query.trim())}
                    className={cn(
                      'mt-0.5 flex w-full items-center justify-between gap-2 rounded-md border-t border-[#E2DDD4] px-2.5 py-1.5 text-left text-sm',
                      activeIndex === filteredOptions.length
                        ? 'bg-[#EBF3F1] text-[#0E4D46]'
                        : 'text-[#0E4D46] hover:bg-[#FAF8F4]',
                    )}
                  >
                    <span className="truncate">
                      Use &ldquo;{query.trim()}&rdquo;
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
