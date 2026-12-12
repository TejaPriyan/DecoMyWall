'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@/components/artwork';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  hideCloseButton?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'sm:max-w-[420px]',
  md: 'sm:max-w-[460px]',
  lg: 'sm:max-w-xl',
  xl: 'sm:max-w-3xl',
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function acquireBodyScrollLock(): () => void {
  const body = document.body;
  const count = Number(body.dataset.ywScrollLocks || '0');
  if (count === 0) {
    body.dataset.ywPrevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
  }
  body.dataset.ywScrollLocks = String(count + 1);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = Number(body.dataset.ywScrollLocks || '1');
    const next = Math.max(0, current - 1);
    if (next === 0) {
      body.style.overflow = body.dataset.ywPrevOverflow ?? '';
      delete body.dataset.ywScrollLocks;
      delete body.dataset.ywPrevOverflow;
    } else {
      body.dataset.ywScrollLocks = String(next);
    }
  };
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  hideCloseButton = false,
  footer,
  children,
  className = '',
}: ModalProps) {
  const titleId = React.useId();
  const descriptionId = React.useId();
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  const previousActiveRef = React.useRef<HTMLElement | null>(null);
  const onCloseRef = React.useRef(onClose);
  const closeOnEscapeRef = React.useRef(closeOnEscape);
  const [mounted, setMounted] = React.useState(false);

  onCloseRef.current = onClose;
  closeOnEscapeRef.current = closeOnEscape;

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open || !mounted) return;

    previousActiveRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const releaseScrollLock = acquireBodyScrollLock();

    const focusTimer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (dialog.contains(document.activeElement)) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        dialog.focus();
      }
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && closeOnEscapeRef.current) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      releaseScrollLock();
      const prev = previousActiveRef.current;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [open, mounted]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[50] flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
      role="presentation"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (closeOnBackdrop) {
            onClose();
          }
        }}
        className="fixed inset-0 bg-[var(--yw-overlay)] backdrop-blur-[3px]"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={[
          'relative z-10 w-full rounded-t-[30px] sm:rounded-[30px] border-[1.5px] border-[var(--yw-border)]',
          'bg-[var(--yw-surface-elevated)] text-[var(--yw-ink)] shadow-[var(--yw-shadow-lg)]',
          'max-h-[90vh] flex flex-col overflow-hidden yw-pop-in',
          'focus-visible:outline-none',
          SIZE_CLASSES[size],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Mobile sheet grip pill */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5" aria-hidden="true">
          <span className="h-1.5 w-11 rounded-full bg-[var(--yw-border-strong)]/70" />
        </div>

        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[var(--yw-border)]">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="yw-font-display text-lg sm:text-xl font-semibold text-[var(--yw-ink)] leading-snug"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1 text-sm leading-relaxed text-[var(--yw-ink-muted)]"
              >
                {description}
              </p>
            ) : null}
          </div>

          {!hideCloseButton ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)]/70 text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] hover:bg-[var(--yw-bg-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]"
            >
              <CloseIcon size={17} />
            </button>
          ) : null}
        </div>

        <div className="px-5 sm:px-6 py-4 sm:py-5 overflow-y-auto flex-1">{children}</div>

        {footer ? (
          <div className="px-5 sm:px-6 py-4 border-t border-[var(--yw-border)] bg-[var(--yw-bg-subtle)]/45 flex flex-wrap items-center justify-end gap-2.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
