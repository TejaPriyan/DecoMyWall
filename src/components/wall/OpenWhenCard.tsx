'use client';

import * as React from 'react';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  EnvelopeIcon,
  LockIcon,
} from '@/components/artwork';
import { formatDisplayDateTime } from './wall-utils';

export interface OpenWhenCardProps {
  prompt: string;
  text: string | null;
  revealAt: string | null;
  isLocked: boolean;
  authorLabel?: string;
  compact?: boolean;
  className?: string;
}

export function OpenWhenCard({
  prompt,
  text,
  revealAt,
  isLocked,
  authorLabel,
  compact = false,
  className = '',
}: OpenWhenCardProps) {
  const [isUnfolded, setIsUnfolded] = React.useState(false);
  const contentId = React.useId();

  // Strictly enforce locked behavior: never render unrevealed note text.
  const effectivelyLocked = isLocked || !text || !text.trim();
  const formattedUnlockDate = revealAt ? formatDisplayDateTime(revealAt) : null;

  return (
    <div
      className={[
        'rounded-[var(--yw-radius-md)] border transition-colors',
        effectivelyLocked
          ? 'border-dashed border-[var(--yw-border-strong)] bg-[var(--yw-bg-subtle)]/75'
          : isUnfolded
            ? 'border-[var(--yw-gold)]/60 bg-[var(--yw-gold-soft)]/50'
            : 'border-[var(--yw-border-strong)] bg-[var(--yw-bg-subtle)]/65 hover:border-[var(--yw-gold)]/70',
        compact ? 'p-3' : 'p-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            className={[
              'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
              effectivelyLocked
                ? 'bg-[var(--yw-surface)] text-[var(--yw-ink-muted)] border-[var(--yw-border)]'
                : 'bg-[var(--yw-gold-soft)] text-[var(--yw-gold-ink)] border-[var(--yw-gold)]/45',
            ].join(' ')}
          >
            {effectivelyLocked ? <LockIcon size={15} /> : <EnvelopeIcon size={15} />}
          </span>

          <div className="min-w-0">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
              Open-When Envelope
            </p>
            <p className="mt-0.5 yw-font-serif text-base font-semibold text-[var(--yw-ink)] leading-snug">
              {prompt}
            </p>
          </div>
        </div>

        {effectivelyLocked ? (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--yw-border-strong)] bg-[var(--yw-surface)] px-2.5 py-1 text-xs font-medium text-[var(--yw-ink-muted)]">
            <ClockIcon size={12} />
            <span>Sealed</span>
          </span>
        ) : (
          <button
            type="button"
            aria-expanded={isUnfolded}
            aria-controls={contentId}
            onClick={() => setIsUnfolded((prev) => !prev)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-[var(--yw-radius-sm)] border border-[var(--yw-border-strong)] bg-[var(--yw-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--yw-ink)] hover:bg-[var(--yw-bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]"
          >
            <span>{isUnfolded ? 'Fold note' : 'Unfold note'}</span>
            {isUnfolded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
          </button>
        )}
      </div>

      {effectivelyLocked ? (
        <p className="mt-2.5 text-xs leading-relaxed text-[var(--yw-ink-muted)]">
          {formattedUnlockDate
            ? `This sealed note unlocks on ${formattedUnlockDate}. Its message stays hidden until then.`
            : 'This note is sealed until its scheduled reveal time.'}
        </p>
      ) : isUnfolded ? (
        <div
          id={contentId}
          className="mt-3 pt-3 border-t border-[var(--yw-gold)]/35 yw-animate-fade-up"
        >
          <p className="text-sm sm:text-base leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
            {text}
          </p>
          {authorLabel ? (
            <p className="mt-2 text-xs text-[var(--yw-ink-muted)]">
              Sealed with care by {authorLabel}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-xs leading-relaxed text-[var(--yw-ink-muted)]">
          Ready whenever you want to open it. Select &ldquo;Unfold note&rdquo; to read inside.
        </p>
      )}
    </div>
  );
}
