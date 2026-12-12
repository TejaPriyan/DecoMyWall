'use client';

import * as React from 'react';
import { CalendarIcon, ClockIcon, GiftIcon, SparkIcon } from '@/components/artwork';
import { Badge } from '@/components/ui';
import type { VisibilityMode } from '@/types/yearwoven';
import { formatDisplayDateTime, getCountdownParts } from './wall-utils';

export interface SurpriseRevealBannerProps {
  recipientName: string;
  revealAt: string | null;
  isRevealed: boolean;
  isCreator: boolean;
  isRecipientRevealView: boolean;
  visibilityMode: VisibilityMode;
}

export function SurpriseRevealBanner({
  recipientName,
  revealAt,
  isRevealed,
  isCreator,
  isRecipientRevealView,
  visibilityMode,
}: SurpriseRevealBannerProps) {
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    setNowMs(Date.now());
    if (!revealAt || isRevealed) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [revealAt, isRevealed]);

  if (!revealAt && visibilityMode !== 'recipient_reveal') {
    return null;
  }

  const ready = nowMs !== null;
  const countdown = getCountdownParts(revealAt, nowMs);
  const formattedDate = formatDisplayDateTime(revealAt);
  const unlocked = isRevealed || (ready && countdown.isPast);

  return (
    <section
      aria-label="Surprise reveal status"
      className={[
        'rounded-[22px] border-[1.5px] px-4 py-3.5 space-y-2.5',
        unlocked
          ? 'bg-[var(--yw-gold-soft)] border-[var(--yw-gold)]/55'
          : 'bg-[var(--yw-surface)] border-[var(--yw-border-strong)]',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <span
          className={[
            'mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border',
            unlocked
              ? 'bg-[var(--yw-gold)] text-[var(--yw-gold-contrast)] border-transparent'
              : 'bg-[var(--yw-gold-soft)] text-[var(--yw-gold-ink)] border-[var(--yw-gold)]/45',
          ].join(' ')}
        >
          {unlocked ? <SparkIcon size={17} /> : <GiftIcon size={17} />}
        </span>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="yw-font-display text-sm sm:text-base font-semibold text-[var(--yw-ink)]">
              {unlocked
                ? `Surprise Reveal unlocked for ${recipientName}`
                : `Surprise Reveal scheduled for ${recipientName}`}
            </h2>
            <Badge variant={unlocked ? 'published' : 'scheduled'}>
              {unlocked ? 'Unlocked' : 'Sealed'}
            </Badge>
          </div>

          <p className="text-xs leading-relaxed text-[var(--yw-ink-muted)]">
            {unlocked
              ? formattedDate
                ? `Opened on ${formattedDate}.`
                : `Ready for ${recipientName} to unwrap.`
              : isCreator
                ? `Only you can preview before ${formattedDate || 'the reveal date'}. Friends can keep hanging gifts while the reveal link stays sealed.`
                : isRecipientRevealView
                  ? `Scheduled to unwrap on ${formattedDate || 'the reveal date'}.`
                  : `Friends can keep hanging gifts ahead of ${formattedDate || 'the reveal date'}.`}
          </p>
        </div>
      </div>

      {!unlocked && revealAt ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--yw-ink)] tabular-nums">
            <ClockIcon size={13} className="text-[var(--yw-gold-ink)]" />
            <span>
              {ready
                ? `${countdown.days}d ${countdown.hours}h ${countdown.minutes}m ${countdown.seconds}s`
                : '--d --h --m --s'}
            </span>
          </span>
          {formattedDate ? (
            <span className="inline-flex items-center gap-1 text-[var(--yw-ink-muted)]">
              <CalendarIcon size={12} />
              <span>{formattedDate}</span>
            </span>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
