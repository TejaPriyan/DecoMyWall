import * as React from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'gold'
  | 'mint'
  | 'glass';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const BASE_CLASSES =
  'inline-flex items-center justify-center text-center yw-font-display font-semibold select-none rounded-full ' +
  'transition-all duration-150 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--yw-bg)] ' +
  'disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#c74449] text-[#ffffff] ' +
    'border border-[#922a30] border-b-[3px] active:border-b active:translate-y-[2px] ' +
    'hover:bg-[#b63b41] shadow-[0_8px_20px_-8px_rgba(146,42,48,0.55)]',
  gold:
    'bg-[var(--yw-gold)] text-[var(--yw-gold-contrast)] ' +
    'border border-[var(--yw-gold-lip)] border-b-[3px] active:border-b active:translate-y-[2px] ' +
    'hover:bg-[var(--yw-gold-hover)] shadow-[var(--yw-shadow-sm)]',
  mint:
    'bg-[var(--yw-mint)] text-[var(--yw-mint-contrast)] ' +
    'border border-[var(--yw-mint-lip)] border-b-[3px] active:border-b active:translate-y-[2px] ' +
    'hover:bg-[var(--yw-mint-hover)] shadow-[var(--yw-shadow-sm)]',
  secondary:
    'bg-[var(--yw-surface)] text-[var(--yw-ink)] ' +
    'border border-[var(--yw-border-strong)] border-b-[3px] border-b-[var(--yw-secondary-lip)] active:border-b active:translate-y-[2px] ' +
    'hover:bg-[var(--yw-bg-subtle)] shadow-[var(--yw-shadow-xs)]',
  glass:
    'bg-white/10 text-[#f5f8f4] border border-white/20 backdrop-blur-md ' +
    'hover:bg-white/18 hover:border-[#d2b579]/55 active:scale-[0.98] ' +
    'shadow-[0_6px_18px_-8px_rgba(0,0,0,0.45)]',
  ghost:
    'bg-transparent text-[var(--yw-ink)] border border-transparent ' +
    'hover:bg-[var(--yw-bg-subtle)] active:scale-[0.98]',
  danger:
    'bg-[var(--yw-danger)] text-[var(--yw-danger-contrast)] ' +
    'border border-[var(--yw-danger-lip)] border-b-[3px] active:border-b active:translate-y-[2px] ' +
    'hover:bg-[var(--yw-danger-hover)] shadow-[var(--yw-shadow-sm)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[2.25rem] px-3.5 py-1.5 text-sm gap-1.5',
  md: 'min-h-[2.75rem] px-5 py-2.5 text-sm sm:text-base gap-2',
  lg: 'min-h-[3.25rem] px-6 py-3 text-base gap-2.5',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: ButtonStyleOptions = {}): string {
  return [
    BASE_CLASSES,
    fullWidth ? 'w-full whitespace-normal leading-snug' : 'whitespace-nowrap',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

function ButtonSpinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeOpacity="0.25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText,
    leftIcon,
    rightIcon,
    fullWidth = false,
    disabled,
    type = 'button',
    className = '',
    children,
    ...rest
  },
  ref
) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      aria-disabled={isDisabled || undefined}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading ? (
        <>
          <ButtonSpinner />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        <>
          {leftIcon ? <span className="inline-flex shrink-0">{leftIcon}</span> : null}
          {children ? <span>{children}</span> : null}
          {rightIcon ? <span className="inline-flex shrink-0">{rightIcon}</span> : null}
        </>
      )}
    </button>
  );
});
