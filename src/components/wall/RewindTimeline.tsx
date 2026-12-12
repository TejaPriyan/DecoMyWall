'use client';

import * as React from 'react';
import { ArrowLeftIcon, ArrowRightIcon, CalendarIcon } from '@/components/artwork';
import { Button } from '@/components/ui';
import { MEMORY_YEAR, MONTHS } from '@/config/brand';

export interface RewindTimelineProps {
  monthlyCounts: Record<number, number>;
  selectedMonth: number | 'all';
  onSelectMonth: (month: number | 'all') => void;
  totalCount: number;
}

export function RewindTimeline({
  monthlyCounts,
  selectedMonth,
  onSelectMonth,
  totalCount,
}: RewindTimelineProps) {
  const populatedMonths = React.useMemo(
    () => MONTHS.filter((m) => (monthlyCounts[m.value] ?? 0) > 0).map((m) => m.value),
    [monthlyCounts]
  );

  const handleStep = (direction: -1 | 1) => {
    if (populatedMonths.length === 0) return;

    if (selectedMonth === 'all') {
      onSelectMonth(
        direction === 1
          ? populatedMonths[0]
          : populatedMonths[populatedMonths.length - 1]
      );
      return;
    }

    const currentIdx = populatedMonths.indexOf(selectedMonth);
    if (currentIdx === -1) {
      onSelectMonth(populatedMonths[0]);
      return;
    }

    const nextIdx =
      (currentIdx + direction + populatedMonths.length) % populatedMonths.length;
    onSelectMonth(populatedMonths[nextIdx]);
  };

  const activeMonthMeta =
    selectedMonth === 'all'
      ? null
      : MONTHS.find((m) => m.value === selectedMonth) ?? null;

  return (
    <section
      aria-label={`${MEMORY_YEAR} Rewind timeline`}
      className="rounded-[24px] border-[1.5px] border-[var(--yw-border)] bg-[var(--yw-surface)] p-4 shadow-[var(--yw-shadow-xs)] space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yw-gold-ink)]">
            <CalendarIcon size={13} />
            <span>{MEMORY_YEAR} Rewind</span>
          </p>
          <p className="text-xs text-[var(--yw-ink-muted)]">
            {activeMonthMeta
              ? `${activeMonthMeta.yearLabel} (${monthlyCounts[activeMonthMeta.value] ?? 0} ${
                  (monthlyCounts[activeMonthMeta.value] ?? 0) === 1 ? 'gift' : 'gifts'
                })`
              : `Step month by month across ${MEMORY_YEAR}.`}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={populatedMonths.length === 0}
            onClick={() => handleStep(-1)}
            leftIcon={<ArrowLeftIcon size={13} />}
          >
            Prev
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={populatedMonths.length === 0}
            onClick={() => handleStep(1)}
            rightIcon={<ArrowRightIcon size={13} />}
          >
            Next
          </Button>
        </div>
      </div>

      <div
        role="group"
        aria-label={`Months of ${MEMORY_YEAR}`}
        className="grid grid-cols-4 gap-1.5"
      >
        <button
          type="button"
          onClick={() => onSelectMonth('all')}
          aria-pressed={selectedMonth === 'all'}
          className={[
            'col-span-4 flex items-center justify-between rounded-[14px] border px-3 py-1.5 text-xs transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
            selectedMonth === 'all'
              ? 'bg-[var(--yw-accent)] text-[var(--yw-accent-contrast)] border-[var(--yw-accent)] font-semibold'
              : 'bg-[var(--yw-bg-subtle)] text-[var(--yw-ink)] border-[var(--yw-border)] hover:border-[var(--yw-border-strong)]',
          ].join(' ')}
        >
          <span>All of {MEMORY_YEAR}</span>
          <span className="tabular-nums opacity-90">{totalCount} gifts</span>
        </button>

        {MONTHS.map((month) => {
          const count = monthlyCounts[month.value] ?? 0;
          const isSelected = selectedMonth === month.value;
          const hasEntries = count > 0;

          return (
            <button
              key={month.value}
              type="button"
              onClick={() => onSelectMonth(isSelected ? 'all' : month.value)}
              aria-pressed={isSelected}
              aria-label={`${month.yearLabel}: ${count} ${count === 1 ? 'gift' : 'gifts'}`}
              className={[
                'flex flex-col items-center justify-center rounded-[14px] border px-2 py-1.5 text-center transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                isSelected
                  ? 'bg-[var(--yw-accent)] text-[var(--yw-accent-contrast)] border-[var(--yw-accent)] font-semibold'
                  : hasEntries
                    ? 'bg-[var(--yw-surface-elevated)] text-[var(--yw-ink)] border-[var(--yw-border-strong)] hover:bg-[var(--yw-bg-subtle)]'
                    : 'bg-[var(--yw-bg-subtle)]/55 text-[var(--yw-ink-muted)] border-[var(--yw-border)]',
              ].join(' ')}
            >
              <span className="text-xs font-semibold">{month.short}</span>
              <span
                className={[
                  'text-[0.68rem] tabular-nums',
                  isSelected
                    ? 'opacity-95'
                    : hasEntries
                      ? 'font-semibold text-[var(--yw-gold-ink)]'
                      : 'opacity-70',
                ].join(' ')}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
