import * as React from 'react';

export interface EmptyStateProps {
  illustration?: React.ReactNode;
  icon?: React.ReactNode;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  bordered?: boolean;
  className?: string;
}

export function EmptyState({
  illustration,
  icon,
  eyebrow,
  title,
  description,
  action,
  secondaryAction,
  bordered = true,
  className = '',
}: EmptyStateProps) {
  return (
    <section
      className={[
        'flex flex-col items-center justify-center text-center px-5 py-8 sm:py-10 rounded-[28px]',
        bordered
          ? 'bg-[var(--yw-surface)] border-[1.5px] border-dashed border-[var(--yw-border-strong)]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {illustration ? (
        <div className="mb-5 max-w-[220px] w-full flex items-center justify-center">
          {illustration}
        </div>
      ) : icon ? (
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yw-accent-soft)] text-[var(--yw-accent)] border border-[var(--yw-border)]">
          {icon}
        </div>
      ) : null}

      {eyebrow ? <p className="yw-eyebrow mb-1.5">{eyebrow}</p> : null}

      <h2 className="yw-font-display text-xl sm:text-2xl font-semibold text-[var(--yw-ink)] max-w-md">
        {title}
      </h2>

      {description ? (
        <p className="mt-2 text-sm leading-relaxed text-[var(--yw-ink-muted)] max-w-sm">
          {description}
        </p>
      ) : null}

      {action || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </section>
  );
}
