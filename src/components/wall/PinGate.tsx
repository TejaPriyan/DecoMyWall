'use client';

import * as React from 'react';
import { KeyIcon, LockIcon } from '@/components/artwork';
import { Alert, Button, Card, Input } from '@/components/ui';
import { FIELD_LIMITS } from '@/config/brand';
import type { ApiErrorResponse } from '@/types/yearwoven';

export interface PinGateProps {
  slug: string;
  recipientName: string;
  wallTitle?: string | null;
  actionDescription?: string;
  onUnlocked: () => void | Promise<void>;
}

export function PinGate({
  slug,
  recipientName,
  wallTitle,
  actionDescription = 'Enter the wall PIN shared by the creator to open this memory wall.',
  onUnlocked,
}: PinGateProps) {
  const [pin, setPin] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [retrySeconds, setRetrySeconds] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!retrySeconds || retrySeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRetrySeconds((prev) => (prev && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retrySeconds]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = pin.trim();
    if (cleaned.length < FIELD_LIMITS.pinMin) {
      setError(`Please enter a PIN of at least ${FIELD_LIMITS.pinMin} characters.`);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/guest/walls/${encodeURIComponent(slug)}/verify-pin`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: cleaned }),
        }
      );

      const data = (await response.json().catch(() => ({}))) as
        | { ok?: boolean; unlocked?: boolean }
        | ApiErrorResponse;

      if (!response.ok) {
        const apiError = data as ApiErrorResponse;
        if (response.status === 429) {
          const waitSeconds = apiError.retryAfterSeconds ?? 60;
          setRetrySeconds(waitSeconds);
          setError(
            apiError.error ||
              'Too many incorrect PIN attempts. Please pause before trying again.'
          );
        } else {
          setError(
            apiError.error || 'That PIN did not match. Please check with the wall creator.'
          );
        }
        return;
      }

      setPin('');
      await onUnlocked();
    } catch {
      setError('Could not verify the PIN right now. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8 sm:py-12">
      <Card variant="elevated" padding="lg" className="space-y-5">
        <div className="flex flex-col items-center text-center space-y-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--yw-gold-soft)] text-[var(--yw-gold-ink)] border border-[var(--yw-gold)]/45">
            <LockIcon size={22} />
          </span>
          <div className="space-y-1">
            <p className="yw-eyebrow">PIN-Protected Memory Wall</p>
            <h1 className="yw-font-serif text-2xl font-semibold text-[var(--yw-ink)]">
              {wallTitle?.trim() || `For ${recipientName}`}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--yw-ink-muted)]">
              {actionDescription}
            </p>
          </div>
        </div>

        {error ? (
          <Alert variant="error" title={retrySeconds ? 'Temporarily rate-limited' : 'Unable to unlock'}>
            <p>{error}</p>
            {retrySeconds ? (
              <p className="mt-1 text-xs tabular-nums">
                You can try again in approximately {retrySeconds}{' '}
                {retrySeconds === 1 ? 'second' : 'seconds'}.
              </p>
            ) : null}
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="wall-pin-input"
            name="wallPin"
            label="Wall PIN"
            type="password"
            autoComplete="one-time-code"
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            maxLength={FIELD_LIMITS.pinMax}
            required
            leftAdornment={<KeyIcon size={16} />}
            placeholder="Enter wall PIN"
            hint={`Between ${FIELD_LIMITS.pinMin} and ${FIELD_LIMITS.pinMax} characters.`}
            disabled={submitting || Boolean(retrySeconds)}
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={submitting}
            loadingText="Checking PIN..."
            disabled={Boolean(retrySeconds)}
          >
            Unlock wall
          </Button>
        </form>
      </Card>
    </div>
  );
}
