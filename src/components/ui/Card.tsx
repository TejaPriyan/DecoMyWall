import * as React from 'react';

export type CardVariant = 'default' | 'elevated' | 'bordered' | 'dark' | 'letterpress';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  as?: 'div' | 'article' | 'section' | 'aside' | 'li';
  interactive?: boolean;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default:
    'bg-[var(--yw-surface)] text-[var(--yw-ink)] border-[1.5px] border-[var(--yw-border)] shadow-[var(--yw-shadow-sm)]',
  elevated:
    'bg-[var(--yw-surface-elevated)] text-[var(--yw-ink)] border-[1.5px] border-[var(--yw-border)] shadow-[var(--yw-shadow-md)]',
  bordered:
    'bg-[var(--yw-surface)] text-[var(--yw-ink)] border-2 border-[var(--yw-border-strong)] shadow-[var(--yw-shadow-xs)]',
  dark:
    'yw-card-dark border-[1.5px] shadow-[var(--yw-shadow-md)]',
  letterpress:
    'yw-letterpress-card yw-parchment-card text-[var(--yw-ink)]',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  variant = 'default',
  padding = 'md',
  as: Component = 'div',
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  const classes = [
    'rounded-[26px]',
    VARIANT_CLASSES[variant],
    PADDING_CLASSES[padding],
    interactive
      ? 'transition-all duration-200 hover:border-[var(--yw-border-strong)] hover:shadow-[var(--yw-shadow-md)] hover:-translate-y-0.5'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}
