import * as React from 'react';
import {
  CheckIcon,
  CloseIcon,
  InfoIcon,
  ReportIcon,
  WarningIcon,
} from '@/components/artwork';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  {
    container: string;
    iconColor: string;
    prefix: string;
    role: 'status' | 'alert';
    DefaultIcon: React.ComponentType<{ size?: number }>;
  }
> = {
  info: {
    container: 'bg-[var(--yw-info-soft)] border-[var(--yw-info)]/35 text-[var(--yw-ink)]',
    iconColor: 'text-[var(--yw-info)]',
    prefix: 'Information',
    role: 'status',
    DefaultIcon: InfoIcon,
  },
  success: {
    container: 'bg-[var(--yw-success-soft)] border-[var(--yw-success)]/35 text-[var(--yw-ink)]',
    iconColor: 'text-[var(--yw-success)]',
    prefix: 'Success',
    role: 'status',
    DefaultIcon: CheckIcon,
  },
  warning: {
    container: 'bg-[var(--yw-warning-soft)] border-[var(--yw-warning)]/40 text-[var(--yw-ink)]',
    iconColor: 'text-[var(--yw-warning)]',
    prefix: 'Notice',
    role: 'alert',
    DefaultIcon: WarningIcon,
  },
  error: {
    container: 'bg-[var(--yw-danger-soft)] border-[var(--yw-danger)]/40 text-[var(--yw-ink)]',
    iconColor: 'text-[var(--yw-danger)]',
    prefix: 'Error',
    role: 'alert',
    DefaultIcon: ReportIcon,
  },
};

export function Alert({
  variant = 'info',
  title,
  icon,
  action,
  onDismiss,
  className = '',
  children,
  ...rest
}: AlertProps) {
  const config = VARIANT_CONFIG[variant];
  const DefaultIcon = config.DefaultIcon;

  return (
    <div
      role={config.role}
      aria-live={config.role === 'alert' ? 'assertive' : 'polite'}
      className={[
        'rounded-[22px] border-[1.5px] px-4 py-3.5 text-sm leading-relaxed',
        'flex items-start gap-3',
        config.container,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <span className={['mt-0.5 inline-flex shrink-0', config.iconColor].join(' ')}>
        {icon ?? <DefaultIcon size={18} />}
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        {title ? (
          <p className="yw-font-display font-semibold text-[var(--yw-ink)]">{title}</p>
        ) : (
          <span className="sr-only">{config.prefix}: </span>
        )}
        {children ? <div className="text-[var(--yw-ink)]/90">{children}</div> : null}
        {action ? <div className="pt-2">{action}</div> : null}
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] hover:bg-[var(--yw-surface)]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]"
        >
          <CloseIcon size={16} />
        </button>
      ) : null}
    </div>
  );
}
