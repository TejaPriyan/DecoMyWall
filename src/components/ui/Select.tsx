'use client';

import * as React from 'react';
import { ChevronDownIcon } from '@/components/artwork';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  placeholder?: string;
  options?: SelectOption[];
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id,
    label,
    hideLabel = false,
    hint,
    error,
    placeholder,
    options,
    required,
    containerClassName = '',
    className = '',
    children,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref
) {
  const generatedId = React.useId();
  const selectId = id ?? `yw-select-${generatedId}`;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={['flex flex-col gap-1.5', containerClassName].filter(Boolean).join(' ')}>
      <label
        htmlFor={selectId}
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

      <div className="relative flex items-center">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          style={{ colorScheme: 'inherit' }}
          className={[
            'w-full min-h-[2.75rem] appearance-none rounded-2xl border-[1.5px]',
            'bg-[var(--yw-bg)] text-[var(--yw-ink)]',
            'pl-4 pr-10 py-2 text-sm sm:text-base transition-colors duration-150',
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
        >
          {placeholder ? (
            <option
              value=""
              disabled={required}
              className="bg-[var(--yw-bg)] text-[var(--yw-ink-muted)]"
            >
              {placeholder}
            </option>
          ) : null}
          {options
            ? options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                  className="bg-[var(--yw-bg)] text-[var(--yw-ink)]"
                >
                  {opt.label}
                </option>
              ))
            : children}
        </select>

        <ChevronDownIcon
          size={16}
          className="pointer-events-none absolute right-3 text-[var(--yw-ink-muted)]"
        />
      </div>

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
