'use client';

import * as React from 'react';
import { CheckIcon, CopyIcon } from '@/components/artwork';
import { Button, type ButtonSize, type ButtonVariant } from './Button';

export interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  timeoutMs?: number;
  disabled?: boolean;
  className?: string;
  onCopied?: () => void;
  ariaLabel?: string;
}

function fallbackCopyText(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let succeeded = false;
  try {
    succeeded = document.execCommand('copy');
  } catch {
    succeeded = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return succeeded;
}

export function CopyButton({
  text,
  label = 'Copy link',
  copiedLabel = 'Copied',
  variant = 'secondary',
  size = 'sm',
  fullWidth = false,
  timeoutMs = 2400,
  disabled = false,
  className = '',
  onCopied,
  ariaLabel,
}: CopyButtonProps) {
  const [status, setStatus] = React.useState<'idle' | 'copied' | 'error'>('idle');
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!text) return;

    let ok = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = fallbackCopyText(text);
      }
    } else {
      ok = fallbackCopyText(text);
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    if (ok) {
      setStatus('copied');
      onCopied?.();
    } else {
      setStatus('error');
    }

    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
    }, timeoutMs);
  };

  const displayLabel =
    status === 'copied'
      ? copiedLabel
      : status === 'error'
        ? 'Copy manually'
        : label;

  return (
    <span className={['inline-flex items-center', fullWidth ? 'w-full' : ''].filter(Boolean).join(' ')}>
      <Button
        type="button"
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        disabled={disabled || !text}
        onClick={handleCopy}
        aria-label={ariaLabel}
        leftIcon={
          status === 'copied' ? <CheckIcon size={16} /> : <CopyIcon size={16} />
        }
        className={className}
      >
        {displayLabel}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {status === 'copied'
          ? `${copiedLabel} to clipboard.`
          : status === 'error'
            ? 'Automatic copy failed. Please select and copy manually.'
            : ''}
      </span>
    </span>
  );
}
