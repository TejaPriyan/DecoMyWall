'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  CuteGiftCharm,
  CuteWrappedGiftIcon,
  EmptyWallIllustration,
  RefreshIcon,
  SparkIcon,
  SurpriseRevealIllustration,
} from '@/components/artwork';
import { PageShell } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  EmptyState,
  LoadingSkeleton,
} from '@/components/ui';
import {
  checkLiveStorageConfigured,
  formatDisplayDateTime,
  getCountdownParts,
  getWallDisplayTitle,
  PinGate,
  WallExperience,
} from '@/components/wall';
import {
  DEFAULT_WALL_SUBTITLE,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import type { ApiErrorResponse, WallAccessResponse } from '@/types/yearwoven';

export interface RevealPageClientProps {
  token: string;
}

type FetchState =
  | { status: 'loading' }
  | { status: 'ready'; data: WallAccessResponse }
  | { status: 'not_found'; message: string }
  | { status: 'unconfigured'; message: string; missingEnv?: string[] }
  | { status: 'error'; message: string };

export function RevealPageClient({ token }: RevealPageClientProps) {
  const [state, setState] = React.useState<FetchState>({ status: 'loading' });
  const [openedWall, setOpenedWall] = React.useState(false);
  const [nowMs, setNowMs] = React.useState<number | null>(null);
  const autoRefetchedRef = React.useRef(false);

  const loadReveal = React.useCallback(async () => {
    try {
      const config = await checkLiveStorageConfigured();
      if (!config.configured) {
        setState({
          status: 'unconfigured',
          message:
            'Supabase is not configured in this environment yet, so reveal links cannot be loaded.',
          missingEnv: config.missingEnv,
        });
        return;
      }

      const response = await fetch(
        `/api/guest/reveal/${encodeURIComponent(token)}`,
        { cache: 'no-store' }
      );
      const body = (await response.json().catch(() => ({}))) as
        | WallAccessResponse
        | ApiErrorResponse;

      if (response.status === 503) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'unconfigured',
          message:
            err.error ||
            'Supabase is not configured in this environment yet, so reveal links cannot be loaded.',
          missingEnv: err.missingEnv,
        });
        return;
      }

      if (response.status === 404) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'not_found',
          message:
            err.error ||
            'This Surprise Reveal link is invalid, expired, or has been revoked by the owner.',
        });
        return;
      }

      if (!response.ok) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'error',
          message:
            err.error ||
            'We could not open this Surprise Reveal right now. Please try again.',
        });
        return;
      }

      setState({ status: 'ready', data: body as WallAccessResponse });
    } catch {
      setState({
        status: 'error',
        message:
          'A network error occurred while checking this Surprise Reveal link. Please try again.',
      });
    }
  }, [token]);

  React.useEffect(() => {
    void loadReveal();
  }, [loadReveal]);

  const revealAtIso =
    state.status === 'ready'
      ? state.data.revealAt ?? state.data.wall.reveal_at
      : null;
  const isWaitingForReveal =
    state.status === 'ready' &&
    (state.data.access === 'unrevealed' || !state.data.isRevealed);

  React.useEffect(() => {
    if (!isWaitingForReveal || !revealAtIso) return;
    const syncClock = () => {
      const now = Date.now();
      setNowMs(now);
      const targetMs = Date.parse(revealAtIso);
      if (
        Number.isFinite(targetMs) &&
        now >= targetMs &&
        !autoRefetchedRef.current
      ) {
        autoRefetchedRef.current = true;
        void loadReveal();
      }
    };
    syncClock();
    const timer = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(timer);
  }, [isWaitingForReveal, revealAtIso, loadReveal]);

  if (state.status === 'loading') {
    return (
      <PageShell fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8">
          <LoadingSkeleton variant="wall" />
        </div>
      </PageShell>
    );
  }

  if (state.status === 'unconfigured') {
    return (
      <PageShell fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8 space-y-4">
          <Alert variant="warning" title="Live storage is not configured yet">
            <p>{state.message}</p>
            {state.missingEnv && state.missingEnv.length > 0 ? (
              <p className="mt-2 text-xs yw-font-mono">
                Missing: {state.missingEnv.join(', ')}
              </p>
            ) : null}
          </Alert>
          <Link
            href="/sample"
            className={buttonClasses({ variant: 'primary', fullWidth: true })}
          >
            Peek sample wall
          </Link>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'not_found') {
    return (
      <PageShell fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8">
          <EmptyState
            illustration={<EmptyWallIllustration title="Reveal link not active" />}
            eyebrow="Reveal Link Unavailable"
            title="We could not open this Surprise Reveal"
            description={state.message}
            action={
              <Link href="/" className={buttonClasses({ variant: 'primary' })}>
                Return to Yearwoven
              </Link>
            }
          />
        </div>
      </PageShell>
    );
  }

  if (state.status === 'error') {
    return (
      <PageShell fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8 space-y-4">
          <Alert variant="error" title="Could not load Surprise Reveal">
            {state.message}
          </Alert>
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() => void loadReveal()}
          >
            Try again
          </Button>
        </div>
      </PageShell>
    );
  }

  const { data } = state;
  const wall = data.wall;
  const wallTitle = getWallDisplayTitle(wall);

  if (data.access === 'requires_pin' || data.requiresPin) {
    return (
      <PageShell theme={wall.theme_key} fullBleed chrome="transparent">
        <div className="px-4 pt-16 pb-8">
          <PinGate
            slug={wall.random_slug}
            recipientName={wall.recipient_display_name}
            wallTitle={wallTitle}
            actionDescription={`Enter the shared PIN to open ${wall.recipient_display_name}'s Surprise Reveal.`}
            onUnlocked={loadReveal}
          />
        </div>
      </PageShell>
    );
  }

  // Sealed countdown BEFORE reveal_at (never leaks contributions)
  if (data.access === 'unrevealed' || !data.isRevealed) {
    const countdown = getCountdownParts(revealAtIso, nowMs);
    const formattedDate = formatDisplayDateTime(revealAtIso);
    const ready = nowMs !== null;
    const hasValidRevealDate = Boolean(revealAtIso && Number.isFinite(Date.parse(revealAtIso)));
    const showCountdown = hasValidRevealDate && (!ready || !countdown.isPast);

    return (
      <PageShell theme={wall.theme_key} fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8">
          <Card
            variant="elevated"
            padding="lg"
            className="text-center space-y-5 bg-[#12332d]/90 border-white/15 text-[#f5f8f4]"
          >
            <div className="mx-auto max-w-[200px]">
              <SurpriseRevealIllustration
                title={`Sealed Yearwoven keepsake waiting for ${wall.recipient_display_name}`}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-center">
                <Badge variant="scheduled" size="md">
                  Wrapped until reveal time
                </Badge>
              </div>
              <p className="yw-eyebrow">
                A Surprise Reveal for {wall.recipient_display_name}
              </p>
              <h1 className="yw-font-display text-2xl sm:text-3xl font-semibold text-[var(--yw-ink)] leading-tight">
                {wallTitle}
              </h1>
              <p className="text-sm leading-relaxed text-[var(--yw-ink-muted)]">
                Friends from your {MEMORY_YEAR} have been hanging chocolates, gifts, and secret wishes for {WISH_YEAR}. Everything stays wrapped until the countdown finishes.
              </p>
            </div>

            {showCountdown ? (
              <div className="rounded-[20px] border border-[var(--yw-gold)]/55 bg-[var(--yw-gold-soft)] p-4 space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yw-gold-ink)]">
                  <ClockIcon size={13} />
                  <span>Unlocks in</span>
                </p>

                <div className="grid grid-cols-4 gap-2" aria-live="polite">
                  {[
                    { label: 'Days', value: countdown.days },
                    { label: 'Hours', value: countdown.hours },
                    { label: 'Mins', value: countdown.minutes },
                    { label: 'Secs', value: countdown.seconds },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-[14px] bg-[#0b2522]/75 border border-white/15 py-2.5 px-1"
                    >
                      <p className="yw-font-display text-xl font-semibold text-[#f5f8f4] tabular-nums">
                        {ready ? String(unit.value).padStart(2, '0') : '--'}
                      </p>
                      <p className="text-[0.62rem] uppercase tracking-[0.08em] text-[#c2d4cd]">
                        {unit.label}
                      </p>
                    </div>
                  ))}
                </div>

                {formattedDate ? (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[var(--yw-ink-muted)]">
                    <CalendarIcon size={12} />
                    <span>Opens on {formattedDate}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <Button
                type="button"
                variant="gold"
                fullWidth
                leftIcon={<RefreshIcon size={16} />}
                onClick={() => void loadReveal()}
              >
                Check if unlocked now
              </Button>
            )}

            <p className="text-xs text-[var(--yw-ink-muted)]">
              Save this link and come back when the reveal time arrives!
            </p>
          </Card>
        </div>
      </PageShell>
    );
  }

  // Celebratory Cute Reveal Ceremony before transitioning into full WallExperience
  if (!openedWall && data.access === 'ok') {
    const count = data.contributions.length;

    return (
      <PageShell theme={wall.theme_key} fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8 yw-pop-in">
          <Card
            variant="elevated"
            padding="lg"
            className="text-center space-y-5 bg-[#12332d]/90 border-[#d2b579]/45 text-[#f5f8f4]"
          >
            <div className="flex items-center justify-center gap-3 pt-1">
              <CuteGiftCharm variant="crystal-bunny" size={64} shining animated />
              <CuteWrappedGiftIcon size={82} />
              <CuteGiftCharm variant="sparkle-bear" size={64} shining animated />
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-center">
                <Badge variant="published" size="md" icon={<SparkIcon size={12} />}>
                  Ready to unwrap!
                </Badge>
              </div>

              <p className="yw-eyebrow">For {wall.recipient_display_name}</p>

              <h1 className="yw-font-display text-2xl sm:text-3xl font-semibold text-[var(--yw-ink)] leading-tight">
                {wallTitle}
              </h1>

              <p className="text-sm leading-relaxed text-[var(--yw-ink-muted)]">
                {wall.relationship_note || DEFAULT_WALL_SUBTITLE}
              </p>

              <p className="text-sm font-semibold text-[var(--yw-gold-ink)]">
                {count === 1
                  ? `1 keepsake gift from ${MEMORY_YEAR} is waiting to be unwrapped!`
                  : `${count} cute gifts from ${MEMORY_YEAR} & wishes for ${WISH_YEAR} are waiting for you!`}
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRightIcon size={17} />}
              onClick={() => setOpenedWall(true)}
            >
              Open your {MEMORY_YEAR} memory wall
            </Button>
          </Card>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell theme={wall.theme_key} fullBleed chrome="transparent">
      <div className="yw-pop-in flex-1 flex flex-col">
        <WallExperience
          data={data}
          onRefresh={loadReveal}
          applyTheme={false}
        />
      </div>
    </PageShell>
  );
}
