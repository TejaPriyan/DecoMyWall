'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  EmptyWallIllustration,
  LockIcon,
  SurpriseRevealIllustration,
} from '@/components/artwork';
import { PageShell } from '@/components/layout';
import {
  KeepsakePosterView,
  type PosterContributionItem,
} from '@/components/poster';
import {
  Alert,
  Button,
  buttonClasses,
  EmptyState,
  LoadingSkeleton,
} from '@/components/ui';
import {
  checkLiveStorageConfigured,
  formatDisplayDateTime,
  getWallDisplayTitle,
  PinGate,
} from '@/components/wall';
import type {
  ApiErrorResponse,
  CreatorContributionDTO,
  WallAccessResponse,
} from '@/types/yearwoven';

export interface PosterPageClientProps {
  slug: string;
}

type FetchState =
  | { status: 'loading' }
  | { status: 'ready'; data: WallAccessResponse }
  | { status: 'not_found'; message: string }
  | { status: 'unconfigured'; message: string; missingEnv?: string[] }
  | { status: 'error'; message: string };

export function PosterPageClient({ slug }: PosterPageClientProps) {
  const [state, setState] = React.useState<FetchState>({ status: 'loading' });
  const [includeUnpublished, setIncludeUnpublished] = React.useState(false);
  const [creatorContributions, setCreatorContributions] = React.useState<
    CreatorContributionDTO[] | null
  >(null);
  const [loadingUnpublished, setLoadingUnpublished] = React.useState(false);
  const [unpublishedError, setUnpublishedError] = React.useState<string | null>(null);

  const loadPosterWall = React.useCallback(async () => {
    try {
      const config = await checkLiveStorageConfigured();
      if (!config.configured) {
        setState({
          status: 'unconfigured',
          message:
            'Supabase is not configured in this environment yet, so keepsake posters cannot be loaded.',
          missingEnv: config.missingEnv,
        });
        return;
      }

      const response = await fetch(
        `/api/guest/walls/${encodeURIComponent(slug)}`,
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
            'Supabase is not configured in this environment yet, so keepsake posters cannot be loaded.',
          missingEnv: err.missingEnv,
        });
        return;
      }

      if (response.status === 404) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'not_found',
          message: err.error || 'This memory wall could not be found.',
        });
        return;
      }

      if (!response.ok) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'error',
          message:
            err.error || 'We could not load this keepsake poster right now.',
        });
        return;
      }

      setState({ status: 'ready', data: body as WallAccessResponse });
    } catch {
      setState({
        status: 'error',
        message: 'A network error occurred while preparing this keepsake poster.',
      });
    }
  }, [slug]);

  React.useEffect(() => {
    void loadPosterWall();
  }, [loadPosterWall]);

  const handleToggleIncludeUnpublished = async (next: boolean) => {
    setUnpublishedError(null);

    if (!next) {
      setIncludeUnpublished(false);
      return;
    }

    if (state.status !== 'ready' || !state.data.isCreator) {
      return;
    }

    if (creatorContributions) {
      setIncludeUnpublished(true);
      return;
    }

    setLoadingUnpublished(true);
    try {
      const res = await fetch(
        `/api/walls/${encodeURIComponent(state.data.wall.id)}/contributions`,
        { cache: 'no-store' }
      );
      const body = (await res.json().catch(() => ({}))) as
        | { contributions?: CreatorContributionDTO[] }
        | ApiErrorResponse;

      if (!res.ok) {
        setUnpublishedError(
          (body as ApiErrorResponse).error ||
            'Could not load hidden and pending contributions for this poster.'
        );
        return;
      }

      // Strictly redact locked Open-When message text and exclude removed items even on creator opt-in
      const sanitized = (
        (body as { contributions?: CreatorContributionDTO[] }).contributions ?? []
      )
        .filter((item) => item.moderation_status !== 'removed')
        .map((item) => ({
          ...item,
          open_when_text: item.is_open_when_locked ? null : item.open_when_text,
        }));

      setCreatorContributions(sanitized);
      setIncludeUnpublished(true);
    } catch {
      setUnpublishedError(
        'A network error occurred while loading unpublished contributions.'
      );
    } finally {
      setLoadingUnpublished(false);
    }
  };

  if (state.status === 'loading') {
    return (
      <PageShell maxWidth="lg">
        <LoadingSkeleton variant="wall" />
      </PageShell>
    );
  }

  if (state.status === 'unconfigured') {
    return (
      <PageShell maxWidth="md">
        <div className="py-8 space-y-4">
          <Alert variant="warning" title="Live wall storage is not configured yet">
            <p>{state.message}</p>
            {state.missingEnv && state.missingEnv.length > 0 ? (
              <p className="mt-2 text-xs yw-font-mono">
                Missing: {state.missingEnv.join(', ')}
              </p>
            ) : null}
          </Alert>
          <Link href="/sample" className={buttonClasses({ variant: 'primary' })}>
            Try sample wall keepsake poster
          </Link>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'not_found') {
    return (
      <PageShell maxWidth="md">
        <div className="py-8">
          <EmptyState
            illustration={<EmptyWallIllustration title="Memory wall not found" />}
            eyebrow="Not Found"
            title="This keepsake poster is not available"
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
      <PageShell maxWidth="md">
        <div className="py-8 space-y-4">
          <Alert variant="error" title="Could not load keepsake poster">
            {state.message}
          </Alert>
          <Button type="button" variant="primary" onClick={() => void loadPosterWall()}>
            Try again
          </Button>
        </div>
      </PageShell>
    );
  }

  const { data } = state;
  const wallTitle = getWallDisplayTitle(data.wall);

  if (data.access === 'requires_pin' || data.requiresPin) {
    return (
      <PageShell theme={data.wall.theme_key} maxWidth="md">
        <PinGate
          slug={slug}
          recipientName={data.wall.recipient_display_name}
          wallTitle={wallTitle}
          actionDescription="Enter the wall PIN before opening the printable Keepsake Poster."
          onUnlocked={loadPosterWall}
        />
      </PageShell>
    );
  }

  if (data.access === 'unrevealed') {
    return (
      <PageShell theme={data.wall.theme_key} maxWidth="md">
        <div className="py-8">
          <EmptyState
            illustration={
              <SurpriseRevealIllustration title="Sealed until surprise reveal date" />
            }
            eyebrow="Sealed Surprise Reveal"
            title="This keepsake poster unlocks at the reveal time"
            description={
              data.revealAt
                ? `The wall for ${data.wall.recipient_display_name} is scheduled to unlock on ${formatDisplayDateTime(
                    data.revealAt
                  )}.`
                : `Notes for ${data.wall.recipient_display_name} are sealed until the scheduled reveal time.`
            }
            action={
              <Link
                href={`/w/${slug}`}
                className={buttonClasses({ variant: 'secondary' })}
              >
                Back to wall page
              </Link>
            }
          />
        </div>
      </PageShell>
    );
  }

  if (data.access === 'creator_only') {
    return (
      <PageShell theme={data.wall.theme_key} maxWidth="mobile">
        <div className="py-8">
          <EmptyState
            icon={<LockIcon size={24} />}
            eyebrow="Owner-Only Wall"
            title="Only the wall owner can open this keepsake poster right now"
            description="Sign in as the wall owner or switch visibility in wall settings when ready to share."
            action={
              <Link href="/auth" className={buttonClasses({ variant: 'primary' })}>
                Owner sign in
              </Link>
            }
          />
        </div>
      </PageShell>
    );
  }

  if (
    data.wall.visibility_mode === 'gifts_only' &&
    !data.isCreator &&
    !data.isRecipientRevealView
  ) {
    return (
      <PageShell theme={data.wall.theme_key} maxWidth="mobile">
        <div className="py-8">
          <EmptyState
            icon={<LockIcon size={24} />}
            eyebrow="Secret Gifts Wall"
            title={`Notes on ${wallTitle} are wrapped for ${data.wall.recipient_display_name}`}
            description="Because secret-gift mode is enabled, only the wall owner (or an unlocked recipient reveal link) can print the full Keepsake Poster."
            action={
              <Link
                href={`/w/${slug}`}
                className={buttonClasses({ variant: 'primary' })}
              >
                Return to wall
              </Link>
            }
            secondaryAction={
              <Link
                href={`/auth?next=${encodeURIComponent(`/w/${slug}/poster`)}`}
                className={buttonClasses({ variant: 'secondary' })}
              >
                Owner sign in
              </Link>
            }
          />
        </div>
      </PageShell>
    );
  }

  const posterItems: PosterContributionItem[] =
    data.isCreator && includeUnpublished && creatorContributions
      ? creatorContributions
      : data.contributions;

  return (
    <PageShell theme={data.wall.theme_key} maxWidth="xl">
      <div className="space-y-4">
        {unpublishedError ? (
          <Alert
            variant="error"
            className="yw-no-print"
            onDismiss={() => setUnpublishedError(null)}
          >
            {unpublishedError}
          </Alert>
        ) : null}

        <KeepsakePosterView
          wall={data.wall}
          contributions={posterItems}
          isCreator={data.isCreator}
          includeUnpublished={includeUnpublished}
          onToggleIncludeUnpublished={handleToggleIncludeUnpublished}
          loadingUnpublished={loadingUnpublished}
          backHref={`/w/${data.wall.random_slug}`}
        />
      </div>
    </PageShell>
  );
}
