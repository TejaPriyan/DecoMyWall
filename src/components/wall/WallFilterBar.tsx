'use client';

import * as React from 'react';
import { CloseIcon, FilterIcon, SearchIcon } from '@/components/artwork';
import { Button, Input, Select } from '@/components/ui';
import { MEMORY_YEAR, MONTHS, WISH_YEAR } from '@/config/brand';
import type { ContentFilterType, WallFilterState } from './wall-utils';

export interface WallFilterBarProps {
  filters: WallFilterState;
  onChange: (next: WallFilterState) => void;
  totalCount: number;
  filteredCount: number;
  allowContentFilter?: boolean;
}

const CONTENT_FILTER_OPTIONS: ReadonlyArray<{
  value: ContentFilterType;
  label: string;
}> = [
  { value: 'all', label: 'All gifts' },
  { value: 'memory', label: `${MEMORY_YEAR} Memory` },
  { value: 'wish', label: `${WISH_YEAR} Wish` },
  { value: 'photo', label: 'Photos' },
  { value: 'plan', label: 'Tiny Plan' },
  { value: 'open_when', label: 'Open When' },
];

export function WallFilterBar({
  filters,
  onChange,
  totalCount,
  filteredCount,
  allowContentFilter = true,
}: WallFilterBarProps) {
  const hasActiveFilters =
    filters.month !== 'all' ||
    filters.contentType !== 'all' ||
    filters.search.trim().length > 0;

  return (
    <section
      aria-label="Filter wall gifts"
      className="rounded-[24px] border-[1.5px] border-[var(--yw-border)] bg-[var(--yw-surface)] p-4 shadow-[var(--yw-shadow-xs)] space-y-3"
    >
      <Input
        id="wall-filter-search"
        name="wallSearch"
        label="Search gifts"
        hideLabel
        type="search"
        value={filters.search}
        onChange={(event) =>
          onChange({
            ...filters,
            search: event.target.value,
          })
        }
        placeholder="Search friend, gift, note..."
        leftAdornment={<SearchIcon size={15} />}
        aria-label="Search memories, wishes, plans, or names"
      />

      <div className="grid grid-cols-2 gap-2.5">
        <Select
          id="wall-filter-month"
          name="wallMonth"
          label="Month"
          hideLabel
          aria-label={`Filter by month of ${MEMORY_YEAR}`}
          value={filters.month === 'all' ? 'all' : String(filters.month)}
          onChange={(event) => {
            const raw = event.target.value;
            onChange({
              ...filters,
              month: raw === 'all' ? 'all' : Number(raw),
            });
          }}
          options={[
            { value: 'all', label: `All ${MEMORY_YEAR}` },
            ...MONTHS.map((m) => ({ value: String(m.value), label: m.label })),
          ]}
        />

        <Select
          id="wall-filter-type"
          name="wallContentType"
          label="Content type"
          hideLabel
          aria-label="Filter by content type"
          disabled={!allowContentFilter}
          value={allowContentFilter ? filters.contentType : 'all'}
          onChange={(event) =>
            onChange({
              ...filters,
              contentType: event.target.value as ContentFilterType,
            })
          }
          options={
            allowContentFilter
              ? CONTENT_FILTER_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))
              : [{ value: 'all', label: 'Wrapped notes' }]
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="inline-flex items-center gap-1.5 text-xs text-[var(--yw-ink-muted)] tabular-nums" aria-live="polite">
          <FilterIcon size={12} />
          <span>
            Showing {filteredCount} of {totalCount} {totalCount === 1 ? 'gift' : 'gifts'}
          </span>
        </p>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<CloseIcon size={13} />}
            onClick={() =>
              onChange({
                month: 'all',
                contentType: 'all',
                search: '',
              })
            }
          >
            Clear
          </Button>
        ) : null}
      </div>
    </section>
  );
}
