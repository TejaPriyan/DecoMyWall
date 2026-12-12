'use client';

import * as React from 'react';

export interface ToggleProps {
  id?: string;
  name?: string;
  label: string;
  description?: string;
  hint?: string;
  error?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  showStateLabel?: boolean;
  onLabel?: string;
  offLabel?: string;
  className?: string;
}

export function Toggle({
  id,
  name,
  label,
  description,
  hint,
  error,
  checked,
  onChange,
  disabled = false,
  showStateLabel = true,
  onLabel = 'On',
  offLabel = 'Off',
  className = '',
}: ToggleProps) {
  const generatedId = React.useId();
  const switchId = id ?? `yw-toggle-${generatedId}`;
  const labelId = `${switchId}-label`;
  const helpText = description ?? hint;
  const hintId = helpText ? `${switchId}-hint` : undefined;
  const errorId = error ? `${switchId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5 min-w-0">
          <label
            id={labelId}
            htmlFor={switchId}
            className={[
              'text-sm font-medium text-[var(--yw-ink)] select-none',
              disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
            ].join(' ')}
          >
            {label}
          </label>
          {helpText ? (
            <p id={hintId} className="text-xs leading-relaxed text-[var(--yw-ink-muted)]">
              {helpText}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          {showStateLabel ? (
            <span
              aria-hidden="true"
              className="text-xs font-medium text-[var(--yw-ink-muted)] min-w-[1.75rem] text-right"
            >
              {checked ? onLabel : offLabel}
            </span>
          ) : null}

          <button
            id={switchId}
            type="button"
            role="switch"
            aria-checked={checked}
            aria-labelledby={labelId}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            disabled={disabled}
            onClick={handleToggle}
            className={[
              'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--yw-bg)]',
              disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer',
              checked
                ? 'bg-[var(--yw-accent)] border-[var(--yw-accent)]'
                : 'bg-[var(--yw-bg-subtle)] border-[var(--yw-border-strong)]',
            ].join(' ')}
          >
            <span
              aria-hidden="true"
              className={[
                'pointer-events-none inline-block h-4 w-4 rounded-full shadow-sm transition-transform duration-150',
                checked
                  ? 'translate-x-5 bg-[var(--yw-accent-contrast)]'
                  : 'translate-x-0.5 bg-[var(--yw-ink-muted)]',
              ].join(' ')}
            />
          </button>

          {name ? (
            <input type="hidden" name={name} value={checked ? 'true' : 'false'} />
          ) : null}
        </div>
      </div>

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
}
