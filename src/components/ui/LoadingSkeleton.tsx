import * as React from 'react';

export interface SkeletonBlockProps {
  className?: string;
}

export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return (
    <div
      aria-hidden="true"
      className={['yw-skeleton rounded-[var(--yw-radius-sm)]', className]
        .filter(Boolean)
        .join(' ')}
    />
  );
}

export type LoadingSkeletonVariant = 'card' | 'grid' | 'wall' | 'dashboard' | 'list' | 'form';

export interface LoadingSkeletonProps {
  variant?: LoadingSkeletonVariant;
  count?: number;
  label?: string;
  className?: string;
}

export function LoadingSkeleton({
  variant = 'card',
  count = 3,
  label = 'Loading content',
  className = '',
}: LoadingSkeletonProps) {
  const items = Array.from({ length: count }, (_, idx) => idx);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={['w-full', className].filter(Boolean).join(' ')}
    >
      <span className="sr-only">{label}</span>

      {variant === 'card' ? (
        <div className="rounded-[var(--yw-radius-lg)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-6 space-y-4">
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-7 w-2/3" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-5/6" />
        </div>
      ) : null}

      {variant === 'grid' || variant === 'dashboard' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div
              key={item}
              className="rounded-[var(--yw-radius-lg)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <SkeletonBlock className="h-5 w-24 rounded-full" />
                <SkeletonBlock className="h-5 w-16 rounded-full" />
              </div>
              <SkeletonBlock className="h-7 w-3/4" />
              <SkeletonBlock className="h-4 w-full" />
              <div className="pt-3 border-t border-[var(--yw-border)] flex gap-2">
                <SkeletonBlock className="h-9 w-24" />
                <SkeletonBlock className="h-9 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {variant === 'wall' ? (
        <div className="space-y-6">
          <div className="rounded-[var(--yw-radius-xl)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-6 sm:p-8 space-y-4">
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="h-10 w-1/2 max-w-md" />
            <SkeletonBlock className="h-4 w-2/3 max-w-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <div
                key={item}
                className="rounded-[var(--yw-radius-lg)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-5 space-y-3"
              >
                <SkeletonBlock className="h-4 w-20 rounded-full" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-11/12" />
                <SkeletonBlock className="h-4 w-4/5" />
                <SkeletonBlock className="h-3 w-28 mt-2" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {variant === 'list' ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item}
              className="rounded-[var(--yw-radius-md)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-4 flex items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <SkeletonBlock className="h-5 w-1/3" />
                <SkeletonBlock className="h-4 w-2/3" />
              </div>
              <SkeletonBlock className="h-8 w-20 rounded-full shrink-0" />
            </div>
          ))}
        </div>
      ) : null}

      {variant === 'form' ? (
        <div className="rounded-[var(--yw-radius-lg)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-6 space-y-5 max-w-2xl">
          <SkeletonBlock className="h-7 w-1/2" />
          {items.map((item) => (
            <div key={item} className="space-y-2">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-11 w-full" />
            </div>
          ))}
          <SkeletonBlock className="h-11 w-40" />
        </div>
      ) : null}
    </div>
  );
}
