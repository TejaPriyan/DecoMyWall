'use client';

import * as React from 'react';
import { CalendarIcon, SparkIcon } from '@/components/artwork';
import { Card } from '@/components/ui';
import { WISH_YEAR } from '@/config/brand';
import type { PublicContributionDTO } from '@/types/yearwoven';
import { getContributorLabel, getMonthLabelForContribution } from './wall-utils';

export interface TinyPlansPanelProps {
  contributions: PublicContributionDTO[];
  recipientName: string;
}

export function TinyPlansPanel({ contributions, recipientName }: TinyPlansPanelProps) {
  const plans = React.useMemo(
    () =>
      contributions.filter(
        (item) =>
          !item.is_sealed &&
          typeof item.shared_plan_text === 'string' &&
          item.shared_plan_text.trim().length > 0
      ),
    [contributions]
  );

  if (plans.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="tiny-plans-heading"
      className="rounded-[24px] border-[1.5px] border-[var(--yw-gold)]/50 bg-[var(--yw-surface)] p-4 sm:p-5 shadow-[var(--yw-shadow-xs)] space-y-3.5"
    >
      <div className="flex items-end justify-between gap-2 border-b border-[var(--yw-border)] pb-3">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[var(--yw-gold-ink)]">
            <SparkIcon size={13} />
            <span>Keepsake Activity List</span>
          </p>
          <h2
            id="tiny-plans-heading"
            className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]"
          >
            Tiny Plans for {WISH_YEAR}
          </h2>
          <p className="text-xs text-[var(--yw-ink-muted)]">
            Sweet small things people want to do with {recipientName}.
          </p>
        </div>

        <p className="text-xs font-semibold text-[var(--yw-ink-muted)] tabular-nums shrink-0">
          {plans.length} {plans.length === 1 ? 'plan' : 'plans'}
        </p>
      </div>

      <ol className="space-y-2.5">
        {plans.map((item, idx) => {
          const author = getContributorLabel(item);
          const monthLabel = getMonthLabelForContribution(item);
          return (
            <li key={item.id}>
              <Card
                variant="default"
                padding="sm"
                className="bg-[var(--yw-bg-subtle)]/55 border-[var(--yw-border)] space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--yw-gold)]/55 bg-[var(--yw-gold-soft)] text-[0.72rem] font-semibold text-[var(--yw-gold-ink)] tabular-nums"
                  >
                    {idx + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                    {item.shared_plan_text}
                  </p>
                </div>

                <div className="pl-8 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--yw-ink-muted)]">
                  <span className="font-semibold text-[var(--yw-ink)]">With {author}</span>
                  {monthLabel ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarIcon size={11} />
                      <span>{monthLabel}</span>
                    </span>
                  ) : null}
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
