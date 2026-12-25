'use client';

import * as React from 'react';
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CuteGiftCharm,
  DeleteIcon,
  EnvelopeIcon,
  EyeIcon,
  EyeOffIcon,
  RefreshIcon,
} from '@/components/artwork';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
} from '@/components/ui';
import {
  formatDisplayDateTime,
  getContributorLabel,
  getMonthLabelForContribution,
  parseDatetimeLocalToIso,
} from '@/components/wall/wall-utils';
import {
  getMessageFontMeta,
  getOrnamentMeta,
  getPaperStyleMeta,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import type {
  ApiErrorResponse,
  CreatorContributionDTO,
  ModerationStatus,
} from '@/types/yearwoven';

export interface ModerationTabProps {
  wallId: string;
  contributions: CreatorContributionDTO[];
  onChanged: () => Promise<void>;
}

type StatusFilter = 'all' | ModerationStatus;

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function badgeVariantForStatus(
  status: ModerationStatus
): 'published' | 'pending' | 'hidden' | 'closed' {
  switch (status) {
    case 'published':
      return 'published';
    case 'pending':
      return 'pending';
    case 'hidden':
      return 'hidden';
    case 'removed':
      return 'closed';
  }
}

export function ModerationTab({
  wallId,
  contributions,
  onChanged,
}: ModerationTabProps) {
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all');
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [deletingItem, setDeletingItem] = React.useState<CreatorContributionDTO | null>(null);
  const [openWhenDrafts, setOpenWhenDrafts] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const initial: Record<string, string> = {};
    for (const item of contributions) {
      if (item.open_when_prompt || item.open_when_text) {
        initial[item.id] = toDatetimeLocalValue(item.open_when_reveal_at);
      }
    }
    setOpenWhenDrafts(initial);
  }, [contributions]);

  const counts = React.useMemo(() => {
    return {
      all: contributions.length,
      pending: contributions.filter((c) => c.moderation_status === 'pending').length,
      published: contributions.filter((c) => c.moderation_status === 'published').length,
      hidden: contributions.filter((c) => c.moderation_status === 'hidden').length,
      removed: contributions.filter((c) => c.moderation_status === 'removed').length,
    };
  }, [contributions]);

  const filtered = React.useMemo(() => {
    if (statusFilter === 'all') return contributions;
    return contributions.filter((c) => c.moderation_status === statusFilter);
  }, [contributions, statusFilter]);

  const updateContribution = async (
    contributionId: string,
    payload: {
      moderation_status?: ModerationStatus;
      open_when_reveal_at?: string | null;
      is_anonymous?: boolean;
    },
    successMsg: string
  ) => {
    setBusyId(contributionId);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/walls/${encodeURIComponent(wallId)}/contributions/${encodeURIComponent(
          contributionId
        )}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setError(data.error || 'Could not update this gift.');
        return;
      }

      setFeedback(successMsg);
      await onChanged();
    } catch {
      setError('A network error occurred while updating this gift.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    setBusyId(deletingItem.id);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/walls/${encodeURIComponent(wallId)}/contributions/${encodeURIComponent(
          deletingItem.id
        )}`,
        { method: 'DELETE' }
      );
      const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setError(data.error || 'Could not delete this gift.');
        return;
      }

      setDeletingItem(null);
      setFeedback('Gift note and any attached photos were permanently deleted.');
      await onChanged();
    } catch {
      setError('A network error occurred while deleting this gift.');
    } finally {
      setBusyId(null);
    }
  };

  const filterButtons: ReadonlyArray<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'published', label: 'Published', count: counts.published },
    { id: 'hidden', label: 'Hidden', count: counts.hidden },
    { id: 'removed', label: 'Removed', count: counts.removed },
  ];

  return (
    <div className="space-y-4">
      {error ? (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      ) : null}
      {feedback ? (
        <Alert variant="success" onDismiss={() => setFeedback(null)}>
          {feedback}
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Filter gifts by moderation status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {filterButtons.map((btn) => {
            const active = statusFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(btn.id)}
                className={[
                  'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                  active
                    ? 'bg-[var(--yw-accent)] text-[var(--yw-accent-contrast)] border-[var(--yw-accent)]'
                    : 'bg-[var(--yw-surface)] text-[var(--yw-ink)] border-[var(--yw-border)]',
                ].join(' ')}
              >
                <span>{btn.label}</span>
                <span className="tabular-nums opacity-85">({btn.count})</span>
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          leftIcon={<RefreshIcon size={13} />}
          onClick={() => void onChanged()}
        >
          Refresh
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          eyebrow="Gifts & Moderation"
          title={
            statusFilter === 'all'
              ? 'No gifts on this wall yet'
              : `No ${statusFilter} gifts`
          }
          description={
            statusFilter === 'pending'
              ? 'All submitted gifts have been reviewed.'
              : 'Share your wall link so friends can hang chocolates, plushies, and notes.'
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item) => {
            const author = getContributorLabel(item);
            const monthLabel = getMonthLabelForContribution(item);
            const ornamentMeta = getOrnamentMeta(item.ornament_variant);
            const fontMeta = getMessageFontMeta(item.message_font);
            const paperMeta = getPaperStyleMeta(item.paper_style);
            const isBusy = busyId === item.id;
            const hasOpenWhen = Boolean(item.open_when_prompt || item.open_when_text);

            return (
              <Card key={item.id} variant="default" padding="md" className="space-y-3.5">
                <div className="flex items-start justify-between gap-3 border-b border-[var(--yw-border)] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CuteGiftCharm
                      variant={item.ornament_variant}
                      size={44}
                      className="shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="yw-font-display text-base font-semibold text-[var(--yw-ink)]">
                          {author}
                        </h3>
                        <Badge variant={badgeVariantForStatus(item.moderation_status)}>
                          {item.moderation_status}
                        </Badge>
                        {item.display_name && item.is_anonymous ? (
                          <Badge variant="scheduled" icon={<EyeOffIcon size={11} />}>
                            Name hidden (Secret)
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-[0.72rem] text-[var(--yw-ink-muted)] flex flex-wrap items-center gap-2">
                        <span>{ornamentMeta.label}</span>
                        {monthLabel ? (
                          <span className="inline-flex items-center gap-1">
                            <CalendarIcon size={11} />
                            <span>{monthLabel}</span>
                          </span>
                        ) : null}
                        <span>
                          {fontMeta.label} / {paperMeta.label}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Moderation Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {item.moderation_status === 'pending' ? (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={isBusy}
                      leftIcon={<CheckIcon size={14} />}
                      onClick={() =>
                        updateContribution(
                          item.id,
                          { moderation_status: 'published' },
                          `Approved gift from ${author}. It is now hanging on the wall.`
                        )
                      }
                    >
                      Approve
                    </Button>
                  ) : null}

                  {item.display_name ? (
                    <Button
                      type="button"
                      variant={item.is_anonymous ? 'gold' : 'secondary'}
                      size="sm"
                      disabled={isBusy}
                      leftIcon={
                        item.is_anonymous ? <EyeIcon size={14} /> : <EyeOffIcon size={14} />
                      }
                      onClick={() =>
                        updateContribution(
                          item.id,
                          { is_anonymous: !item.is_anonymous },
                          item.is_anonymous
                            ? `${author}'s name is now visible to visitors on the wall.`
                            : `${author}'s name is now hidden as "Secret" for other visitors (only you see ${author}).`
                        )
                      }
                    >
                      {item.is_anonymous ? 'Show name' : 'Hide name (Secret)'}
                    </Button>
                  ) : null}

                  {item.moderation_status === 'hidden' ||
                  item.moderation_status === 'removed' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      leftIcon={<EyeIcon size={14} />}
                      onClick={() =>
                        updateContribution(
                          item.id,
                          { moderation_status: 'published' },
                          `Restored gift from ${author} to published.`
                        )
                      }
                    >
                      Restore
                    </Button>
                  ) : null}

                  {item.moderation_status === 'published' ||
                  item.moderation_status === 'pending' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      leftIcon={<EyeOffIcon size={14} />}
                      onClick={() =>
                        updateContribution(
                          item.id,
                          { moderation_status: 'hidden' },
                          `Hidden gift from ${author}. It is no longer visible to guests.`
                        )
                      }
                    >
                      Hide gift
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={isBusy}
                    leftIcon={<DeleteIcon size={14} />}
                    onClick={() => setDeletingItem(item)}
                  >
                    Delete
                  </Button>
                </div>

                {/* Styled Note Preview */}
                <div className="space-y-2.5 text-sm">
                  {item.memory_text ? (
                    <div>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
                        {MEMORY_YEAR} Memory
                      </p>
                      <p
                        className={[
                          'mt-0.5 text-[var(--yw-ink)] whitespace-pre-wrap',
                          fontMeta.cssClass,
                        ].join(' ')}
                      >
                        {item.memory_text}
                      </p>
                    </div>
                  ) : null}

                  {item.wish_text ? (
                    <div>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-accent)]">
                        {WISH_YEAR} Wish
                      </p>
                      <p
                        className={[
                          'mt-0.5 text-[var(--yw-ink)] whitespace-pre-wrap',
                          fontMeta.cssClass,
                        ].join(' ')}
                      >
                        {item.wish_text}
                      </p>
                    </div>
                  ) : null}

                  {item.shared_plan_text ? (
                    <div>
                      <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-gold-ink)]">
                        Tiny Plan for {WISH_YEAR}
                      </p>
                      <p className="mt-0.5 leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                        {item.shared_plan_text}
                      </p>
                    </div>
                  ) : null}

                  {item.media && item.media.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.media.map((photo) => (
                        <figure
                          key={photo.id}
                          className="rounded-[12px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] overflow-hidden max-w-[140px]"
                        >
                          <img
                            src={photo.thumb_url || photo.url}
                            alt={photo.alt_text || `Attached photo from ${author}`}
                            className="h-20 w-28 object-cover"
                          />
                          {photo.alt_text ? (
                            <figcaption className="px-2 py-1 text-[0.68rem] text-[var(--yw-ink-muted)] truncate">
                              {photo.alt_text}
                            </figcaption>
                          ) : null}
                        </figure>
                      ))}
                    </div>
                  ) : null}

                  {hasOpenWhen ? (
                    <div className="rounded-[18px] border border-[var(--yw-border-strong)] bg-[var(--yw-bg-subtle)]/65 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--yw-ink)]">
                          <EnvelopeIcon size={13} />
                          <span>Open-When: {item.open_when_prompt}</span>
                        </p>
                        {item.is_open_when_locked ? (
                          <Badge variant="scheduled" icon={<ClockIcon size={11} />}>
                            Locked until {formatDisplayDateTime(item.open_when_reveal_at)}
                          </Badge>
                        ) : (
                          <Badge variant="published">Unlocked</Badge>
                        )}
                      </div>

                      {item.open_when_text ? (
                        <p className="text-sm leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                          {item.open_when_text}
                        </p>
                      ) : null}

                      <div className="space-y-2 pt-2 border-t border-[var(--yw-border)]">
                        <Input
                          label="Open-When unlock date & time"
                          type="datetime-local"
                          value={openWhenDrafts[item.id] ?? ''}
                          onChange={(event) =>
                            setOpenWhenDrafts((prev) => ({
                              ...prev,
                              [item.id]: event.target.value,
                            }))
                          }
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => {
                              const parsed = parseDatetimeLocalToIso(
                                openWhenDrafts[item.id] ?? ''
                              );
                              if (!parsed.ok) {
                                setError(parsed.error);
                                return;
                              }
                              void updateContribution(
                                item.id,
                                { open_when_reveal_at: parsed.iso },
                                parsed.iso
                                  ? 'Updated Open-When unlock date.'
                                  : 'Cleared Open-When lock date; note is now unlocked.'
                              );
                            }}
                          >
                            Save unlock date
                          </Button>
                          {item.open_when_reveal_at ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                setOpenWhenDrafts((prev) => ({ ...prev, [item.id]: '' }));
                                void updateContribution(
                                  item.id,
                                  { open_when_reveal_at: null },
                                  'Cleared Open-When lock date; note is now unlocked.'
                                );
                              }}
                            >
                              Unlock now
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Permanently delete this gift?"
        description="This deletes the note and removes any attached photos from storage. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeletingItem(null)}
              disabled={Boolean(busyId)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={Boolean(busyId)}
              loadingText="Deleting..."
              onClick={confirmDelete}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        {deletingItem ? (
          <p className="text-sm leading-relaxed text-[var(--yw-ink-muted)]">
            You are about to permanently remove the gift from{' '}
            <strong className="font-semibold text-[var(--yw-ink)]">
              {getContributorLabel(deletingItem)}
            </strong>
            . If you might want to restore it later, choose &ldquo;Hide&rdquo; instead.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
