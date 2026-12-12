'use client';

import * as React from 'react';
import Link from 'next/link';
import { EmptyWallIllustration } from '@/components/artwork';
import { ContributeForm } from '@/components/contribute';
import { PageShell } from '@/components/layout';
import {
  Alert,
  Button,
  buttonClasses,
  EmptyState,
  LoadingSkeleton,
} from '@/components/ui';
import { checkLiveStorageConfigured } from '@/components/wall';
import type { ApiErrorResponse, WallAccessResponse } from '@/types/yearwoven';

export interface ContributePageClientProps {
  slug: string;
}

type FetchState =
  | { status: 'loading' }
  | { status: 'ready'; data: WallAccessResponse }
  | { status: 'not_found'; message: string }
  | { status: 'unconfigured'; message: string; missingEnv?: string[] }
  | { status: 'error'; message: string };

export function ContributePageClient({ slug }: ContributePageClientProps) {
  const [state, setState] = React.useState<FetchState>({ status: 'loading' });

  const loadWall = React.useCallback(async () => {
    try {
      const config = await checkLiveStorageConfigured();
      if (!config.configured) {
        setState({
          status: 'unconfigured',
          message:
            'Supabase is not configured in this environment yet, so contributions cannot be saved.',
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
            'Supabase is not configured in this environment yet, so contributions cannot be saved.',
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
            'This memory wall link was not found. Ask the creator for the latest contributor link.',
        });
        return;
      }

      if (!response.ok) {
        const err = body as ApiErrorResponse;
        setState({
          status: 'error',
          message:
            err.error ||
            'We could not open this contribution form right now. Please try again.',
        });
        return;
      }

      setState({ status: 'ready', data: body as WallAccessResponse });
    } catch {
      setState({
        status: 'error',
        message:
          'A network error occurred while loading this wall. Please check your connection and try again.',
      });
    }
  }, [slug]);

  React.useEffect(() => {
    void loadWall();
  }, [loadWall]);

  if (state.status === 'loading') {
    return (
      <PageShell fullBleed chrome="none">
        <div className="px-4 py-8">
          <LoadingSkeleton variant="form" />
        </div>
      </PageShell>
    );
  }

  if (state.status === 'unconfigured') {
    return (
      <PageShell fullBleed chrome="none">
        <div className="px-4 py-10 space-y-5">
          <Alert variant="warning" title="Live submissions are not configured yet">
            <p>{state.message}</p>
            {state.missingEnv && state.missingEnv.length > 0 ? (
              <p className="mt-2 text-xs yw-font-mono">
                Missing environment variables: {state.missingEnv.join(', ')}
              </p>
            ) : null}
          </Alert>
          <Link href="/" className={buttonClasses({ variant: 'secondary' })}>
            Back to Yearwoven
          </Link>
        </div>
      </PageShell>
    );
  }

  if (state.status === 'not_found') {
    return (
      <PageShell fullBleed chrome="none">
        <div className="px-4 py-10">
          <EmptyState
            illustration={<EmptyWallIllustration title="Memory wall not found" />}
            eyebrow="Link Not Found"
            title="This contributor link is not active"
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
      <PageShell fullBleed chrome="none">
        <div className="px-4 py-10 space-y-4">
          <Alert variant="error" title="Could not open contribution form">
            {state.message}
          </Alert>
          <Button type="button" variant="primary" onClick={() => void loadWall()}>
            Try again
          </Button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell theme={state.data.wall.theme_key} fullBleed chrome="none">
      <ContributeForm data={state.data} slug={slug} onRefresh={loadWall} />
    </PageShell>
  );
}
