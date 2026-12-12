'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { EmptyWallIllustration } from '@/components/artwork';
import { PageShell } from '@/components/layout';
import {
  Alert,
  Button,
  buttonClasses,
  EmptyState,
  LoadingSkeleton,
} from '@/components/ui';
import { checkLiveStorageConfigured, WallExperience } from '@/components/wall';
import type { ApiErrorResponse, WallAccessResponse } from '@/types/yearwoven';

export interface WallPageClientProps {
  slug: string;
}

type FetchState =
  | { status: 'loading' }
  | { status: 'ready'; data: WallAccessResponse }
  | { status: 'not_found'; message: string }
  | { status: 'unconfigured'; message: string; missingEnv?: string[] }
  | { status: 'error'; message: string };

export function WallPageClient({ slug }: WallPageClientProps) {
  const searchParams = useSearchParams();
  const revealParam = searchParams.get('reveal');
  const [state, setState] = React.useState<FetchState>({ status: 'loading' });

  const loadWall = React.useCallback(async () => {
    try {
      const config = await checkLiveStorageConfigured();
      if (!config.configured) {
        setState({
          status: 'unconfigured',
          message:
            'Supabase is not configured in this environment yet, so live walls cannot be loaded.',
          missingEnv: config.missingEnv,
        });
        return;
      }

      const qs = revealParam ? `?reveal=${encodeURIComponent(revealParam)}` : '';
      const response = await fetch(
        `/api/guest/walls/${encodeURIComponent(slug)}${qs}`,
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
            'Supabase is not configured in this environment yet, so live walls cannot be loaded.',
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
            'This memory wall link was not found. It may have been mistyped, regenerated, or deleted.',
        });
        return;
      }

      if (!response.ok) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'error',
          message:
            err.error || 'We could not load this memory wall right now. Please try again.',
        });
        return;
      }

      setState({ status: 'ready', data: body as WallAccessResponse });
    } catch {
      setState({
        status: 'error',
        message:
          'A network error occurred while opening this memory wall. Please check your connection and try again.',
      });
    }
  }, [slug, revealParam]);

  React.useEffect(() => {
    void loadWall();
  }, [loadWall]);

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
        <div className="px-4 pt-20 pb-8 space-y-5">
          <Alert variant="warning" title="Live wall storage is not configured yet">
            <p>{state.message}</p>
            {state.missingEnv && state.missingEnv.length > 0 ? (
              <p className="mt-2 text-xs yw-font-mono">
                Missing environment variables: {state.missingEnv.join(', ')}
              </p>
            ) : null}
          </Alert>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/sample"
              className={buttonClasses({ variant: 'primary' })}
            >
              Explore the sample wall
            </Link>
            <Link href="/" className={buttonClasses({ variant: 'secondary' })}>
              Back to home
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'not_found') {
    return (
      <PageShell fullBleed chrome="transparent">
        <div className="px-4 pt-20 pb-8">
          <EmptyState
            illustration={<EmptyWallIllustration title="Memory wall not found" />}
            eyebrow="Wall Not Found"
            title="We could not find this memory wall"
            description={state.message}
            action={
              <Link href="/" className={buttonClasses({ variant: 'primary' })}>
                Return to Yearwoven
              </Link>
            }
            secondaryAction={
              <Link
                href="/sample"
                className={buttonClasses({ variant: 'secondary' })}
              >
                See a sample wall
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
          <Alert variant="error" title="Unable to open memory wall">
            {state.message}
          </Alert>
          <div className="flex gap-3">
            <Button type="button" variant="primary" onClick={() => void loadWall()}>
              Try again
            </Button>
            <Link href="/" className={buttonClasses({ variant: 'secondary' })}>
              Back to home
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      theme={state.data.wall.theme_key}
      fullBleed
      chrome="transparent"
    >
      <WallExperience
        data={state.data}
        onRefresh={loadWall}
        applyTheme={false}
      />
    </PageShell>
  );
}
