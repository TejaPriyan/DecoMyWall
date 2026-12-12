import * as React from 'react';
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  EyeOffIcon,
  LockIcon,
  SparkIcon,
} from '@/components/artwork';

export type BadgeVariant =
  | 'published'
  | 'pending'
  | 'hidden'
  | 'scheduled'
  | 'closed'
  | 'accent'
  | 'neutral';

export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
  showDefaultIcon?: boolean;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  published:
    'bg-[var(--yw-success-soft)] text-[var(--yw-success)] border-[var(--yw-success)]/30',
  pending:
    'bg-[var(--yw-warning-soft)] text-[var(--yw-warning)] border-[var(--yw-warning)]/35',
  hidden:
    'bg-[var(--yw-bg-subtle)] text-[var(--yw-ink-muted)] border-[var(--yw-border-strong)]',
  scheduled:
    'bg-[var(--yw-gold-soft)] text-[var(--yw-gold-ink)] border-[var(--yw-gold)]/45',
  closed:
    'bg-[var(--yw-danger-soft)] text-[var(--yw-danger)] border-[var(--yw-danger)]/35',
  accent:
    'bg-[var(--yw-accent-soft)] text-[var(--yw-accent)] border-[var(--yw-accent)]/30',
  neutral:
    'bg-[var(--yw-bg-subtle)] text-[var(--yw-ink)] border-[var(--yw-border)]',
};

const DEFAULT_LABELS: Record<BadgeVariant, string> = {
  published: 'Published',
  pending: 'Pending review',
  hidden: 'Hidden',
  scheduled: 'Scheduled',
  closed: 'Closed',
  accent: 'Featured',
  neutral: 'Note',
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  sm: 'px-2.5 py-0.5 text-xs gap-1.5',
  md: 'px-3 py-1 text-xs sm:text-sm gap-1.5',
};

function DefaultStatusGlyph({ variant }: { variant: BadgeVariant }) {
  switch (variant) {
    case 'published':
      return <CheckIcon size={12} strokeWidth={2} />;
    case 'pending':
      return <ClockIcon size={12} strokeWidth={1.8} />;
    case 'hidden':
      return <EyeOffIcon size={12} strokeWidth={1.8} />;
    case 'scheduled':
      return <CalendarIcon size={12} strokeWidth={1.8} />;
    case 'closed':
      return <LockIcon size={12} strokeWidth={1.8} />;
    case 'accent':
      return <SparkIcon size={12} strokeWidth={1.8} />;
    case 'neutral':
    default:
      return null;
  }
}

export function Badge({
  variant = 'neutral',
  size = 'sm',
  icon,
  showDefaultIcon = true,
  className = '',
  children,
  ...rest
}: BadgeProps) {
  const renderedIcon =
    icon ?? (showDefaultIcon ? <DefaultStatusGlyph variant={variant} /> : null);
  const label = children ?? DEFAULT_LABELS[variant];

  return (
    <span
      className={[
        'inline-flex items-center font-medium rounded-full border leading-tight whitespace-nowrap',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {renderedIcon ? <span className="inline-flex shrink-0">{renderedIcon}</span> : null}
      <span>{label}</span>
    </span>
  );
}
