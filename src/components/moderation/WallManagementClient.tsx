'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AddIcon,
  ArrowLeftIcon,
  CheckIcon,
  ClockIcon,
  DeleteIcon,
  ExternalLinkIcon,
  EyeOffIcon,
  FlagIcon,
  LockIcon,
  PrintIcon,
  ShareIcon,
  ShieldIcon,
  SlidersIcon,
  UnlockIcon,
  WallGridIcon,
  WarningIcon,
} from '@/components/artwork';
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  Tabs,
} from '@/components/ui';
import { getWallDisplayTitle } from '@/components/wall/wall-utils';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  ApiErrorResponse,
  CreatorContributionDTO,
  ReportWithContribution,
  VisibilityMode,
  WallInviteSummary,
  WallSummary,
} from '@/types/yearwoven';
import { ModerationTab } from './ModerationTab';
import { ReportsTab } from './ReportsTab';
import { SettingsTab } from './SettingsTab';
import { ShareDangerTab } from './ShareDangerTab';

export interface WallManagementClientProps {
  slug: string;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'unconfigured'; message: string; missingEnv?: string[] }
  | { status: 'unauthenticated'; message: string }
  | { status: 'forbidden'; message: string }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      wall: WallSummary;
      invites: WallInviteSummary[];
      contributions: CreatorContributionDTO[];
      reports: ReportWithContribution[];
    };

export function WallManagementClient({ slug }: WallManagementClientProps) {
  const router = useRouter();
  const [state, setState] = React.useState<LoadState>({ status: 'loading' });
  const [activeTab, setActiveTab] = React.useState<string>('moderation');
  const [quickPrivacyBusy, setQuickPrivacyBusy] =
    React.useState<VisibilityMode | null>(null);
  const [hideNamesBusy, setHideNamesBusy] = React.useState(false);
  const [quickFeedback, setQuickFeedback] = React.useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState('');
  const [deletingWall, setDeletingWall] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const loadAll = React.useCallback(
    async (knownWallId?: string) => {
      try {
        let targetWallId = knownWallId;

        if (!targetWallId) {
          const listRes = await fetch('/api/walls', { cache: 'no-store' });
          const listBody = (await listRes.json().catch(() => ({}))) as
            | { walls?: WallSummary[] }
            | ApiErrorResponse;

          if (listRes.status === 503) {
            const err = listBody as ApiErrorResponse;
            setState({
              status: 'unconfigured',
              message:
                err.error ||
                'Supabase is not configured in this environment yet.',
              missingEnv: err.missingEnv,
            });
            return;
          }

          if (listRes.status === 401) {
            setState({
              status: 'unauthenticated',
              message:
                'Sign in with your creator email link to moderate contributions and manage wall settings.',
            });
            return;
          }

          if (!listRes.ok) {
            setState({
              status: 'error',
              message:
                (listBody as ApiErrorResponse).error ||
                'Unable to load your walls right now.',
            });
            return;
          }

          const walls = (listBody as { walls?: WallSummary[] }).walls ?? [];
          const matched = walls.find((w) => w.random_slug === slug);
          if (!matched) {
            setState({
              status: 'forbidden',
              message:
                'You are signed in, but this memory wall does not belong to your account (or the link has changed).',
            });
            return;
          }
          targetWallId = matched.id;
        }

        const [wallRes, contribRes, reportsRes] = await Promise.all([
          fetch(`/api/walls/${encodeURIComponent(targetWallId)}`, {
            cache: 'no-store',
          }),
          fetch(`/api/walls/${encodeURIComponent(targetWallId)}/contributions`, {
            cache: 'no-store',
          }),
          fetch(`/api/walls/${encodeURIComponent(targetWallId)}/reports`, {
            cache: 'no-store',
          }),
        ]);

        if (
          wallRes.status === 401 ||
          contribRes.status === 401 ||
          reportsRes.status === 401
        ) {
          setState({
            status: 'unauthenticated',
            message: 'Your session has expired. Please sign in again.',
          });
          return;
        }

        if (wallRes.status === 403 || wallRes.status === 404) {
          setState({
            status: 'forbidden',
            message: 'Only the wall creator can manage this memory wall.',
          });
          return;
        }

        const failedRes = !wallRes.ok
          ? wallRes
          : !contribRes.ok
            ? contribRes
            : !reportsRes.ok
              ? reportsRes
              : null;

        if (failedRes) {
          const errPayload = (await failedRes.json().catch(() => ({}))) as ApiErrorResponse;
          setState({
            status: 'error',
            message:
              errPayload.error ||
              'Could not load all management details for this wall. Please try refreshing.',
          });
          return;
        }

        const wallJson = (await wallRes.json()) as {
          wall: WallSummary;
          invites: WallInviteSummary[];
        };
        const contribJson = (await contribRes.json()) as {
          contributions: CreatorContributionDTO[];
        };
        const reportsJson = (await reportsRes.json()) as {
          reports: ReportWithContribution[];
        };

        setState({
          status: 'ready',
          wall: wallJson.wall,
          invites: wallJson.invites ?? [],
          contributions: contribJson.contributions ?? [],
          reports: reportsJson.reports ?? [],
        });
      } catch {
        setState({
          status: 'error',
          message:
            'A network error prevented loading wall management data. Please try again.',
        });
      }
    },
    [slug]
  );

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (state.status === 'loading') {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="dashboard" />
      </div>
    );
  }

  if (state.status === 'unconfigured') {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <Alert variant="warning" title="Backend configuration needed">
          <p>{state.message}</p>
          {state.missingEnv && state.missingEnv.length > 0 ? (
            <p className="mt-2 text-xs yw-font-mono">
              Missing: {state.missingEnv.join(', ')}
            </p>
          ) : null}
        </Alert>
      </div>
    );
  }

  if (state.status === 'unauthenticated') {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={<LockIcon size={24} />}
          eyebrow="Creator Sign-In Required"
          title="Sign in to manage this memory wall"
          description={state.message}
          action={
            <Link
              href={`/auth?next=${encodeURIComponent(`/w/${slug}/manage`)}`}
              className={buttonClasses({ variant: 'primary' })}
            >
              Sign in with email link
            </Link>
          }
          secondaryAction={
            <Link
              href={`/w/${slug}`}
              className={buttonClasses({ variant: 'secondary' })}
            >
              View public wall
            </Link>
          }
        />
      </div>
    );
  }

  if (state.status === 'forbidden') {
    return (
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={<ShieldIcon size={24} />}
          eyebrow="Creator Access Only"
          title="You do not have permission to manage this wall"
          description={state.message}
          action={
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: 'primary' })}
            >
              Go to my dashboard
            </Link>
          }
          secondaryAction={
            <Link
              href={`/w/${slug}`}
              className={buttonClasses({ variant: 'secondary' })}
            >
              Return to memory wall
            </Link>
          }
        />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="mx-auto max-w-xl py-8 space-y-4">
        <Alert variant="error" title="Could not load wall management">
          {state.message}
        </Alert>
        <div className="flex gap-3">
          <Button type="button" variant="primary" onClick={() => void loadAll()}>
            Try again
          </Button>
          <Link
            href="/dashboard"
            className={buttonClasses({ variant: 'secondary' })}
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { wall, invites, contributions, reports } = state;
  const pendingCount = contributions.filter(
    (c) => c.moderation_status === 'pending'
  ).length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const refreshWallData = async () => {
    await loadAll(wall.id);
  };

  const handleQuickHideNames = async (allowSessionRetry = true) => {
    const nextValue = !Boolean(wall.hide_sender_names_from_visitors);
    setHideNamesBusy(true);
    setQuickFeedback(null);

    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hide_sender_names_from_visitors: nextValue }),
      });

      if (response.status === 401 && allowSessionRetry) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data: refreshed } = await supabase.auth
            .refreshSession()
            .catch(() => ({ data: { session: null } }));
          if (refreshed.session?.user) {
            await handleQuickHideNames(false);
            return;
          }
        }
      }

      const data = (await response.json().catch(() => ({}))) as
        | { wall?: WallSummary }
        | ApiErrorResponse;

      if (!response.ok) {
        setQuickFeedback({
          kind: 'error',
          message:
            (data as ApiErrorResponse).error ||
            'Could not update sender name visibility right now.',
        });
        return;
      }

      if ((data as { wall?: WallSummary }).wall) {
        setState((prev) =>
          prev.status === 'ready'
            ? { ...prev, wall: (data as { wall: WallSummary }).wall }
            : prev
        );
      }

      await loadAll(wall.id);

      setQuickFeedback({
        kind: 'success',
        message: nextValue
          ? 'All sender names are now hidden as "Secret" for visitors (you still see every name). Tap "Show name" on any individual gift below to reveal specific people!'
          : 'All sender names are now visible on your wall (you can still tap "Hide name (Secret)" on any individual gift).',
      });
    } catch {
      setQuickFeedback({
        kind: 'error',
        message: 'A network error occurred while updating sender name visibility.',
      });
    } finally {
      setHideNamesBusy(false);
    }
  };

  const handleQuickVisibility = async (
    nextMode: VisibilityMode,
    allowSessionRetry = true
  ) => {
    if (wall.visibility_mode === nextMode) return;
    setQuickPrivacyBusy(nextMode);
    setQuickFeedback(null);

    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visibility_mode: nextMode }),
      });

      if (response.status === 401 && allowSessionRetry) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data: refreshed } = await supabase.auth
            .refreshSession()
            .catch(() => ({ data: { session: null } }));
          if (refreshed.session?.user) {
            await handleQuickVisibility(nextMode, false);
            return;
          }
        }
      }

      const data = (await response.json().catch(() => ({}))) as
        | { wall?: WallSummary }
        | ApiErrorResponse;

      if (!response.ok) {
        setQuickFeedback({
          kind: 'error',
          message:
            (data as ApiErrorResponse).error ||
            'Could not update wall visibility right now.',
        });
        return;
      }

      if ((data as { wall?: WallSummary }).wall) {
        setState((prev) =>
          prev.status === 'ready'
            ? { ...prev, wall: (data as { wall: WallSummary }).wall }
            : prev
        );
      }

      const messages: Record<VisibilityMode, string> = {
        gifts_only:
          'Secret notes are now ON — friends see hanging gifts, only you can read the notes.',
        link_can_view:
          'Wall is now Open — everyone with the link can read published notes.',
        creator_only:
          'Wall is now Hidden — only you can view this wall while signed in.',
        recipient_reveal:
          'Surprise Reveal mode is active — notes stay sealed until your reveal date.',
      };
      setQuickFeedback({ kind: 'success', message: messages[nextMode] });
    } catch {
      setQuickFeedback({
        kind: 'error',
        message: 'A network error occurred while updating wall visibility.',
      });
    } finally {
      setQuickPrivacyBusy(null);
    }
  };

  const handleDeleteWall = async (allowSessionRetry = true) => {
    setDeletingWall(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'DELETE',
      });

      if (response.status === 401 && allowSessionRetry) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data: refreshed } = await supabase.auth
            .refreshSession()
            .catch(() => ({ data: { session: null } }));
          if (refreshed.session?.user) {
            await handleDeleteWall(false);
            return;
          }
        }
      }

      const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setDeleteError(data.error || 'Could not delete this wall right now.');
        return;
      }

      setDeleteModalOpen(false);
      router.push('/dashboard');
      router.refresh();
    } catch {
      setDeleteError('A network error occurred while deleting this wall.');
    } finally {
      setDeletingWall(false);
    }
  };

  const openDeleteModal = () => {
    setDeleteConfirmText('');
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const deleteMatches =
    deleteConfirmText.trim().toLowerCase() ===
    wall.recipient_display_name.trim().toLowerCase();

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--yw-accent)] hover:underline"
        >
          <ArrowLeftIcon size={15} />
          <span>Back to all walls</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/w/${wall.random_slug}`}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <ExternalLinkIcon size={14} />
            <span>View Wall</span>
          </Link>
          <Link
            href={`/w/${wall.random_slug}/contribute`}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <AddIcon size={14} />
            <span>Add a Note</span>
          </Link>
          <Link
            href={`/w/${wall.random_slug}/poster`}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <PrintIcon size={14} />
            <span>Keepsake Poster</span>
          </Link>
          <Button
            type="button"
            variant="danger"
            size="sm"
            leftIcon={<DeleteIcon size={14} />}
            onClick={openDeleteModal}
          >
            Delete Wall
          </Button>
        </div>
      </div>

      {/* Wall Management Summary Card */}
      <Card variant="elevated" padding="md" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="yw-eyebrow">Creator Management Console</p>
              <Badge variant={wall.status === 'active' ? 'published' : 'closed'}>
                {wall.status === 'active' ? 'Accepting notes' : wall.status}
              </Badge>
              {wall.visibility_mode === 'gifts_only' ? (
                <Badge variant="scheduled" icon={<LockIcon size={12} />}>
                  Secret notes ON
                </Badge>
              ) : wall.visibility_mode === 'link_can_view' ? (
                <Badge variant="published" icon={<UnlockIcon size={12} />}>
                  Open to everyone
                </Badge>
              ) : wall.visibility_mode === 'creator_only' ? (
                <Badge variant="hidden" icon={<EyeOffIcon size={12} />}>
                  Hidden (Only you)
                </Badge>
              ) : (
                <Badge variant="scheduled" icon={<ClockIcon size={12} />}>
                  Surprise reveal
                </Badge>
              )}
              {wall.hide_sender_names_from_visitors ? (
                <Badge variant="scheduled" icon={<EyeOffIcon size={12} />}>
                  Names hidden
                </Badge>
              ) : null}
              {wall.has_pin ? (
                <Badge variant="neutral" icon={<LockIcon size={12} />}>
                  PIN enabled
                </Badge>
              ) : null}
              {wall.approval_mode === 'creator_approval' ? (
                <Badge variant="pending">Approval required</Badge>
              ) : null}
            </div>
            <h1 className="yw-font-serif text-2xl sm:text-3xl font-semibold text-[var(--yw-ink)]">
              {getWallDisplayTitle(wall)}
            </h1>
            <p className="text-sm text-[var(--yw-ink-muted)]">
              For <strong className="font-semibold text-[var(--yw-ink)]">{wall.recipient_display_name}</strong>
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-[var(--yw-radius-md)] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3.5 py-2 text-center">
              <dt className="text-[0.68rem] font-medium uppercase tracking-[0.1em] text-[var(--yw-ink-muted)]">
                Published
              </dt>
              <dd className="yw-font-serif text-xl font-semibold text-[var(--yw-ink)] tabular-nums">
                {wall.published_count}
              </dd>
            </div>
            <div className="rounded-[var(--yw-radius-md)] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3.5 py-2 text-center">
              <dt className="text-[0.68rem] font-medium uppercase tracking-[0.1em] text-[var(--yw-ink-muted)]">
                Pending
              </dt>
              <dd className="yw-font-serif text-xl font-semibold text-[var(--yw-ink)] tabular-nums">
                {pendingCount}
              </dd>
            </div>
            <div className="rounded-[var(--yw-radius-md)] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3.5 py-2 text-center">
              <dt className="text-[0.68rem] font-medium uppercase tracking-[0.1em] text-[var(--yw-ink-muted)]">
                Open Reports
              </dt>
              <dd className="yw-font-serif text-xl font-semibold text-[var(--yw-ink)] tabular-nums">
                {openReportsCount}
              </dd>
            </div>
          </dl>
        </div>

        {/* Instant 1-Tap Visibility Switcher right inside Manage */}
        <div className="border-t border-[var(--yw-border)] pt-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--yw-ink-muted)]">
              Quick privacy switch — hide or open this wall anytime
            </p>
          </div>

          {quickFeedback ? (
            <Alert
              variant={quickFeedback.kind}
              onDismiss={() => setQuickFeedback(null)}
            >
              {quickFeedback.message}
            </Alert>
          ) : null}

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            role="group"
            aria-label="Quick wall visibility switcher"
          >
            {(
              [
                {
                  mode: 'gifts_only' as VisibilityMode,
                  label: 'Secret notes (Hide notes)',
                  hint: 'Friends see gifts, only you read notes',
                  Icon: LockIcon,
                },
                {
                  mode: 'link_can_view' as VisibilityMode,
                  label: 'Open wall (Everyone)',
                  hint: 'Anyone with the link can read notes',
                  Icon: UnlockIcon,
                },
                {
                  mode: 'creator_only' as VisibilityMode,
                  label: 'Hide whole wall',
                  hint: 'Only you can view while editing',
                  Icon: EyeOffIcon,
                },
              ] as const
            ).map(({ mode, label, hint, Icon }) => {
              const active = wall.visibility_mode === mode;
              const busy = quickPrivacyBusy === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  disabled={quickPrivacyBusy !== null}
                  onClick={() => void handleQuickVisibility(mode)}
                  className={[
                    'flex items-start gap-2.5 rounded-[16px] border-2 px-3 py-2.5 text-left transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                    active
                      ? 'border-[var(--yw-accent)] bg-[var(--yw-accent-soft)]'
                      : 'border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] hover:border-[var(--yw-border-strong)]',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                      active
                        ? 'bg-[var(--yw-accent)] text-white'
                        : 'bg-[var(--yw-surface)] text-[var(--yw-ink-muted)] border border-[var(--yw-border)]',
                    ].join(' ')}
                  >
                    {active ? <CheckIcon size={12} /> : <Icon size={12} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[var(--yw-ink)] leading-snug">
                      {busy ? 'Updating...' : label}
                    </span>
                    <span className="block text-[0.7rem] text-[var(--yw-ink-muted)] leading-snug">
                      {hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={Boolean(wall.hide_sender_names_from_visitors)}
            disabled={hideNamesBusy}
            onClick={() => void handleQuickHideNames()}
            className={[
              'w-full flex items-start gap-2.5 rounded-[16px] border-2 px-3 py-2.5 text-left transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
              wall.hide_sender_names_from_visitors
                ? 'border-[var(--yw-accent)] bg-[var(--yw-accent-soft)]'
                : 'border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] hover:border-[var(--yw-border-strong)]',
            ].join(' ')}
          >
            <span
              className={[
                'mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                wall.hide_sender_names_from_visitors
                  ? 'bg-[var(--yw-accent)] text-white'
                  : 'bg-[var(--yw-surface)] text-[var(--yw-ink-muted)] border border-[var(--yw-border)]',
              ].join(' ')}
            >
              {wall.hide_sender_names_from_visitors ? (
                <CheckIcon size={12} />
              ) : (
                <EyeOffIcon size={12} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-[var(--yw-ink)] leading-snug">
                {hideNamesBusy
                  ? 'Updating...'
                  : wall.hide_sender_names_from_visitors
                    ? 'Hide sender names: ON (Friends see "Secret")'
                    : 'Hide sender names (Friends see "Secret")'}
              </span>
              <span className="block text-[0.7rem] text-[var(--yw-ink-muted)] leading-snug">
                Other users see gifts labeled &quot;Secret&quot; — only you (the wall creator) see who sent each gift
              </span>
            </span>
          </button>
        </div>
      </Card>

      {/* Four Management Tabs */}
      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="Wall management sections"
        variant="underline"
        items={[
          {
            id: 'moderation',
            label: 'Contributions & Moderation',
            icon: <WallGridIcon size={15} />,
            badge: pendingCount > 0 ? `${pendingCount} pending` : contributions.length,
            content: (
              <ModerationTab
                wallId={wall.id}
                contributions={contributions}
                onChanged={refreshWallData}
              />
            ),
          },
          {
            id: 'reports',
            label: 'Reports',
            icon: <FlagIcon size={15} />,
            badge: openReportsCount > 0 ? openReportsCount : undefined,
            content: (
              <ReportsTab
                wallId={wall.id}
                reports={reports}
                onChanged={refreshWallData}
              />
            ),
          },
          {
            id: 'settings',
            label: 'Wall Settings & Privacy',
            icon: <SlidersIcon size={15} />,
            content: (
              <SettingsTab
                wall={wall}
                onUpdated={(updated) => {
                  setState((prev) =>
                    prev.status === 'ready' ? { ...prev, wall: updated } : prev
                  );
                }}
                onRequestDeleteWall={openDeleteModal}
              />
            ),
          },
          {
            id: 'share',
            label: 'Share, Links & Danger Zone',
            icon: <ShareIcon size={15} />,
            content: (
              <ShareDangerTab
                wall={wall}
                invites={invites}
                onWallUpdated={(updated, slugChanged) => {
                  setState((prev) =>
                    prev.status === 'ready' ? { ...prev, wall: updated } : prev
                  );
                  if (slugChanged && updated.random_slug !== slug) {
                    router.replace(`/w/${updated.random_slug}/manage`);
                  }
                }}
                onInvitesChanged={refreshWallData}
                onWallDeleted={() => {
                  router.push('/dashboard');
                }}
              />
            ),
          },
        ]}
      />

      <Modal
        open={deleteModalOpen}
        onClose={() => {
          if (!deletingWall) setDeleteModalOpen(false);
        }}
        title={`Delete ${wall.recipient_display_name}'s wall?`}
        description="This permanently removes the wall, every gift note, and all uploaded photos from storage."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteModalOpen(false)}
              disabled={deletingWall}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={!deleteMatches}
              loading={deletingWall}
              loadingText="Deleting..."
              onClick={() => void handleDeleteWall()}
            >
              Permanently delete
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {deleteError ? (
            <Alert variant="error" onDismiss={() => setDeleteError(null)}>
              {deleteError}
            </Alert>
          ) : null}
          <Alert variant="warning">
            <span className="inline-flex items-start gap-1.5">
              <WarningIcon size={14} className="mt-0.5 shrink-0" />
              <span>
                This action cannot be reversed. Download a Keepsake Poster first if you want a backup copy.
              </span>
            </span>
          </Alert>
          <Input
            label={`Type "${wall.recipient_display_name}" to confirm`}
            value={deleteConfirmText}
            onChange={(event) => setDeleteConfirmText(event.target.value)}
            placeholder={wall.recipient_display_name}
          />
        </div>
      </Modal>
    </div>
  );
}
