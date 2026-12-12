'use client';

import * as React from 'react';
import {
  CalendarIcon,
  CuteGiftCharm,
  FlagIcon,
  LockIcon,
  SparkIcon,
} from '@/components/artwork';
import { Badge, Button } from '@/components/ui';
import {
  getMessageFontMeta,
  getOrnamentMeta,
  getPaperStyleMeta,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import type { PublicContributionDTO, PublicMediaDTO } from '@/types/yearwoven';
import { OpenWhenCard } from './OpenWhenCard';
import {
  getContributorLabel,
  getMonthLabelForContribution,
} from './wall-utils';

export interface AccessibleListViewProps {
  contributions: PublicContributionDTO[];
  recipientName: string;
  onOpenLightbox: (media: PublicMediaDTO[], startIndex: number, authorLabel: string) => void;
  onReport?: (contribution: PublicContributionDTO) => void;
  onSelectGift?: (contribution: PublicContributionDTO) => void;
}

export function AccessibleListView({
  contributions,
  recipientName,
  onOpenLightbox,
  onReport,
  onSelectGift,
}: AccessibleListViewProps) {
  return (
    <section
      aria-label={`Accessible list of gifts and notes for ${recipientName}`}
      className="space-y-3.5"
    >
      <p className="text-xs sm:text-sm text-[var(--yw-ink-muted)]">
        Reading view showing all {contributions.length}{' '}
        {contributions.length === 1 ? 'gift' : 'gifts'} in clean semantic order for keyboard and screen-reader navigation.
      </p>

      <ol className="space-y-3.5">
        {contributions.map((contribution, index) => {
          const authorLabel = getContributorLabel(contribution);
          const monthLabel = getMonthLabelForContribution(contribution);
          const ornamentMeta = getOrnamentMeta(contribution.ornament_variant);
          const fontMeta = getMessageFontMeta(contribution.message_font);
          const paperMeta = getPaperStyleMeta(contribution.paper_style);
          const sortedMedia = [...(contribution.media ?? [])].sort(
            (a, b) => a.sort_order - b.sort_order
          );

          if (contribution.is_sealed) {
            return (
              <li key={contribution.id}>
                <article
                  aria-labelledby={`list-entry-title-${contribution.id}`}
                  className="rounded-[22px] border-[1.5px] border-[var(--yw-border)] bg-[var(--yw-surface)] p-4 shadow-[var(--yw-shadow-xs)] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CuteGiftCharm
                      variant={contribution.ornament_variant}
                      size={48}
                      className="shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <h3
                        id={`list-entry-title-${contribution.id}`}
                        className="yw-font-display text-base font-semibold text-[var(--yw-ink)]"
                      >
                        {index + 1}. From {authorLabel}
                      </h3>
                      <p className="text-xs text-[var(--yw-ink-muted)]">
                        {ornamentMeta.label}
                        {monthLabel ? ` - ${monthLabel}` : ''}
                      </p>
                      <Badge variant="scheduled" icon={<LockIcon size={11} />}>
                        Secret note for {recipientName}
                      </Badge>
                    </div>
                  </div>

                  {onSelectGift ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectGift(contribution)}
                    >
                      Peek
                    </Button>
                  ) : null}
                </article>
              </li>
            );
          }

          return (
            <li key={contribution.id}>
              <article
                aria-labelledby={`list-entry-title-${contribution.id}`}
                className={[
                  'rounded-[24px] p-4 sm:p-5 space-y-3.5',
                  paperMeta.cssClass,
                ].join(' ')}
              >
                <header className="flex items-center justify-between gap-3 border-b border-[var(--yw-border)] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CuteGiftCharm
                      variant={contribution.ornament_variant}
                      size={48}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <h3
                        id={`list-entry-title-${contribution.id}`}
                        className="yw-font-display text-base sm:text-lg font-semibold text-[var(--yw-ink)]"
                      >
                        <span className="text-[var(--yw-ink-muted)] font-normal mr-1.5 tabular-nums">
                          {index + 1}.
                        </span>
                        From {authorLabel}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--yw-ink-muted)]">
                        {monthLabel ? (
                          <span className="inline-flex items-center gap-1 font-medium">
                            <CalendarIcon size={12} />
                            <span>{monthLabel}</span>
                          </span>
                        ) : null}
                        <span>{ornamentMeta.label}</span>
                      </div>
                    </div>
                  </div>
                </header>

                {contribution.memory_text ? (
                  <div className="space-y-1">
                    <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
                      {MEMORY_YEAR} Memory
                    </h4>
                    <p
                      className={[
                        'text-[var(--yw-ink)] whitespace-pre-wrap',
                        fontMeta.cssClass,
                      ].join(' ')}
                    >
                      {contribution.memory_text}
                    </p>
                  </div>
                ) : null}

                {contribution.wish_text ? (
                  <div className="rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-surface)]/80 px-3.5 py-2.5 space-y-1">
                    <h4 className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-accent)]">
                      <SparkIcon size={12} />
                      <span>{WISH_YEAR} Wish</span>
                    </h4>
                    <p
                      className={[
                        'text-[var(--yw-ink)] whitespace-pre-wrap',
                        fontMeta.cssClass,
                      ].join(' ')}
                    >
                      {contribution.wish_text}
                    </p>
                  </div>
                ) : null}

                {contribution.shared_plan_text ? (
                  <div className="space-y-1 rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-surface)]/75 px-3.5 py-2.5">
                    <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-accent)]">
                      Tiny Plan for {WISH_YEAR}
                    </h4>
                    <p className="text-sm leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                      {contribution.shared_plan_text}
                    </p>
                  </div>
                ) : null}

                {contribution.open_when_prompt ? (
                  <OpenWhenCard
                    prompt={contribution.open_when_prompt}
                    text={contribution.open_when_text}
                    revealAt={contribution.open_when_reveal_at}
                    isLocked={contribution.is_open_when_locked}
                    authorLabel={authorLabel}
                    compact
                  />
                ) : null}

                {sortedMedia.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {sortedMedia.map((photo, mediaIndex) => (
                      <figure
                        key={photo.id}
                        className="rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-surface)] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(sortedMedia, mediaIndex, authorLabel)}
                          className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]"
                          aria-label={`Open full-size photo: ${photo.alt_text || 'Shared photo'}`}
                        >
                          <img
                            src={photo.thumb_url || photo.url}
                            alt={photo.alt_text || `Shared photo from ${authorLabel}`}
                            loading="lazy"
                            className="h-32 w-full object-cover"
                          />
                        </button>
                        {photo.alt_text ? (
                          <figcaption className="px-2.5 py-1.5 text-[0.7rem] text-[var(--yw-ink-muted)]">
                            {photo.alt_text}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                ) : null}

                {onReport ? (
                  <footer className="pt-2 border-t border-[var(--yw-border)] flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<FlagIcon size={13} />}
                      onClick={() => onReport(contribution)}
                      className="text-xs text-[var(--yw-ink-muted)]"
                    >
                      Report
                    </Button>
                  </footer>
                ) : null}
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
