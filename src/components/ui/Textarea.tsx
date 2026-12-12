'use client';

import * as React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  showCount?: boolean;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    id,
    label,
    hideLabel = false,
    hint,
    error,
    showCount,
    maxLength,
    required,
    rows = 4,
    value,
    defaultValue,
    onChange,
    containerClassName = '',
    className = '',
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref
) {
  const generatedId = React.useId();
  const textareaId = id ?? `yw-textarea-${generatedId}`;
  const hintId = hint ? `${textareaId}-hint` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const shouldShowCount = showCount ?? Boolean(maxLength);
  const countId = shouldShowCount ? `${textareaId}-count` : undefined;

  const isControlled = value !== undefined;
  const [uncontrolledLength, setUncontrolledLength] = React.useState<number>(() =>
    typeof defaultValue === 'string' || typeof defaultValue === 'number'
      ? String(defaultValue).length
      : 0
  );

  const currentLength = isControlled
    ? typeof value === 'string' || typeof value === 'number'
      ? String(value).length
      : 0
    : uncontrolledLength;

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!isControlled) {
      setUncontrolledLength(event.target.value.length);
    }
    onChange?.(event);
  };

  const describedBy = [ariaDescribedBy, hintId, errorId, countId].filter(Boolean).join(' ') || undefined;
  const isNearLimit = Boolean(maxLength && currentLength >= Math.floor(maxLength * 0.9));

  return (
    <div className={['flex flex-col gap-1.5', containerClassName].filter(Boolean).join(' ')}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={textareaId}
          className={
            hideLabel
              ? 'sr-only'
              : 'text-sm font-medium text-[var(--yw-ink)] inline-flex items-center gap-1'
          }
        >
          <span>{label}</span>
          {required ? (
            <span aria-hidden="true" className="text-[var(--yw-danger)] font-semibold">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only"> (required)</span> : null}
        </label>

        {shouldShowCount ? (
          <span
            id={countId}
            className={[
              'text-xs tabular-nums',
              isNearLimit ? 'font-semibold text-[var(--yw-warning)]' : 'text-[var(--yw-ink-muted)]',
            ].join(' ')}
            aria-live={isNearLimit ? 'polite' : 'off'}
          >
            {maxLength ? `${currentLength} / ${maxLength}` : `${currentLength} characters`}
          </span>
        ) : null}
      </div>

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        maxLength={maxLength}
        required={required}
        onChange={handleChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          'w-full rounded-2xl border-[1.5px] bg-[var(--yw-surface)] text-[var(--yw-ink)]',
          'placeholder:text-[var(--yw-ink-muted)] placeholder:opacity-85',
          'px-4 py-3 text-sm sm:text-base leading-relaxed resize-y transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)] focus-visible:border-[var(--yw-focus-ring)]',
          'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-[var(--yw-bg-subtle)]',
          error
            ? 'border-[var(--yw-danger)] focus-visible:ring-[var(--yw-danger)]'
            : 'border-[var(--yw-border-strong)] hover:border-[var(--yw-ink-muted)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />

      {hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-[var(--yw-ink-muted)]">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--yw-danger)] flex items-start gap-1.5"
        >
          <span className="font-semibold" aria-hidden="true">
            Error:
          </span>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
});
