'use client';

import * as React from 'react';
import {
  DeleteIcon,
  ExternalLinkIcon,
  GiftIcon,
  RefreshIcon,
  WarningIcon,
} from '@/components/artwork';
import {
  Alert,
  Badge,
  Button,
  Card,
  CopyButton,
  Input,
  Modal,
  QRCodeCard,
} from '@/components/ui';
import {
  buildWallAbsoluteUrl,
  formatDisplayDateTime,
} from '@/components/wall/wall-utils';
import { contributorInvite, recipientReveal } from '@/config/brand';
import type {
  ApiErrorResponse,
  WallInviteSummary,
  WallSummary,
} from '@/types/yearwoven';

export interface ShareDangerTabProps {
  wall: WallSummary;
  invites: WallInviteSummary[];
  onWallUpdated: (updated: WallSummary, slugChanged?: boolean) => void;
  onInvitesChanged: () => Promise<void>;
  onWallDeleted: () => void;
}

export function ShareDangerTab({
  wall,
  invites,
  onWallUpdated,
  onInvitesChanged,
  onWallDeleted,
}: ShareDangerTabProps) {
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [latestRevealUrl, setLatestRevealUrl] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  const [regenModalOpen, setRegenModalOpen] = React.useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState('');
  const [clientOrigin, setClientOrigin] = React.useState('');

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setClientOrigin(window.location.origin);
    }
  }, []);

  const wallUrl = React.useMemo(
    () => buildWallAbsoluteUrl(`/w/${wall.random_slug}`, clientOrigin),
    [wall.random_slug, clientOrigin]
  );
  const contributeUrl = React.useMemo(
    () => buildWallAbsoluteUrl(`/w/${wall.random_slug}/contribute`, clientOrigin),
    [wall.random_slug, clientOrigin]
  );

  const contributorTemplate = contributorInvite(
    wall.recipient_display_name,
    wallUrl,
    wall.layout_key
  );
  const recipientTemplate = recipientReveal(latestRevealUrl || wallUrl);

  const activeRevealInvites = invites.filter(
    (inv) => inv.role === 'recipient_reveal' && inv.is_active
  );

  const handleGenerateRevealLink = async () => {
    setBusyAction('create-reveal');
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/walls/${encodeURIComponent(wall.id)}/invites`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: 'recipient_reveal',
            revoke_existing: true,
          }),
        }
      );

      const data = (await response.json().catch(() => ({}))) as
        | { revealPath?: string | null; token?: string }
        | ApiErrorResponse;

      if (!response.ok) {
        setError(
          (data as ApiErrorResponse).error || 'Could not generate a Surprise Reveal link.'
        );
        return;
      }

      const path =
        (data as { revealPath?: string | null; token?: string }).revealPath ||
        ((data as { token?: string }).token
          ? `/reveal/${(data as { token: string }).token}`
          : null);

      if (path) {
        setLatestRevealUrl(buildWallAbsoluteUrl(path, clientOrigin || undefined));
      }
      setFeedback(
        'Generated a fresh Surprise Reveal link. Copy it now — for security, the secret token is only shown once.'
      );
      await onInvitesChanged();
    } catch {
      setError('A network error occurred while creating the reveal link.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    setBusyAction(`revoke-${inviteId}`);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/walls/${encodeURIComponent(wall.id)}/invites/${encodeURIComponent(
          inviteId
        )}`,
        { method: 'DELETE' }
      );
      const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setError(data.error || 'Could not revoke this reveal link.');
        return;
      }

      setLatestRevealUrl(null);
      setFeedback('Surprise Reveal link revoked immediately.');
      await onInvitesChanged();
    } catch {
      setError('A network error occurred while revoking the reveal link.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRegenerateSlug = async () => {
    setBusyAction('regen-slug');
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regenerate_slug: true }),
      });

      const data = (await response.json().catch(() => ({}))) as
        | { wall?: WallSummary }
        | ApiErrorResponse;

      if (!response.ok || !(data as { wall?: WallSummary }).wall) {
        setError((data as ApiErrorResponse).error || 'Could not regenerate the wall link.');
        return;
      }

      setRegenModalOpen(false);
      setFeedback('Wall link regenerated. The previous link and QR code no longer work.');
      onWallUpdated((data as { wall: WallSummary }).wall, true);
    } catch {
      setError('A network error occurred while regenerating the wall link.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteWall = async () => {
    setBusyAction('delete-wall');
    setError(null);

    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'DELETE',
      });

      const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setError(data.error || 'Could not delete this wall.');
        return;
      }

      setDeleteModalOpen(false);
      onWallDeleted();
    } catch {
      setError('A network error occurred while deleting this wall.');
    } finally {
      setBusyAction(null);
    }
  };

  const deleteMatches =
    deleteConfirmText.trim().toLowerCase() ===
    wall.recipient_display_name.trim().toLowerCase();

  return (
    <div className="space-y-5">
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

      <Card variant="default" padding="md" className="space-y-4">
        <div className="space-y-1">
          <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
            Share links &amp; QR code
          </h3>
          <p className="text-xs text-[var(--yw-ink-muted)] leading-relaxed">
            Share the wall so friends can see the scene, then choose to hang a chocolate, plushie, or note — no account needed.
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
              Wall link to share
            </p>
            <p className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3 py-2 text-xs yw-font-mono break-all text-[var(--yw-ink)]">
              {wallUrl}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={wallUrl}
                label="Copy wall link"
                variant="primary"
              />
              <a
                href={`/w/${wall.random_slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yw-accent)] hover:underline px-2 py-1"
              >
                <span>Open wall</span>
                <ExternalLinkIcon size={12} />
              </a>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
              Direct gift-form link (optional)
            </p>
            <p className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3 py-2 text-xs yw-font-mono break-all text-[var(--yw-ink)]">
              {contributeUrl}
            </p>
            <CopyButton text={contributeUrl} label="Copy gift-form link" />
          </div>
        </div>

        <QRCodeCard
          url={wallUrl}
          title={`QR for ${wall.recipient_display_name}`}
          subtitle="Scan to view the wall, then hang a gift"
          filename={`yearwoven-${wall.recipient_display_name}-qr`}
          size={176}
          showUrl={false}
          compact
        />

        <div className="space-y-3 pt-2 border-t border-[var(--yw-border)]">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--yw-ink)]">
                Copyable contributor invitation
              </p>
              <CopyButton text={contributorTemplate} label="Copy text" />
            </div>
            <p className="rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3 text-xs leading-relaxed text-[var(--yw-ink)]">
              {contributorTemplate}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--yw-ink)]">
                Copyable recipient reveal message
              </p>
              <CopyButton text={recipientTemplate} label="Copy text" />
            </div>
            <p className="rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3 text-xs leading-relaxed text-[var(--yw-ink)]">
              {recipientTemplate}
            </p>
          </div>
        </div>
      </Card>

      {/* Dedicated Surprise Reveal Link */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="space-y-1">
          <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)] inline-flex items-center gap-2">
            <GiftIcon size={18} className="text-[var(--yw-accent)]" />
            <span>Dedicated Surprise Reveal link</span>
          </h3>
          <p className="text-xs text-[var(--yw-ink-muted)] leading-relaxed">
            Give {wall.recipient_display_name} a special `/reveal/...` link that opens all secret gifts once unlocked.
          </p>
        </div>

        <Button
          type="button"
          variant="gold"
          fullWidth
          loading={busyAction === 'create-reveal'}
          loadingText="Generating..."
          onClick={() => void handleGenerateRevealLink()}
        >
          {activeRevealInvites.length > 0
            ? 'Generate new reveal link'
            : 'Create reveal link'}
        </Button>

        {latestRevealUrl ? (
          <Alert variant="success" title="Save this Surprise Reveal link now">
            <p className="text-xs mb-2">
              Copy and save this link before leaving — the secret token is shown only once.
            </p>
            <p className="rounded-[12px] border border-[var(--yw-border)] bg-[var(--yw-surface)] px-3 py-2 text-xs yw-font-mono break-all text-[var(--yw-ink)] mb-2">
              {latestRevealUrl}
            </p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={latestRevealUrl} label="Copy reveal link" variant="primary" />
              <a
                href={latestRevealUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yw-accent)] hover:underline px-2 py-1"
              >
                <span>Open reveal</span>
                <ExternalLinkIcon size={12} />
              </a>
            </div>
          </Alert>
        ) : null}

        {invites.length > 0 ? (
          <ul className="divide-y divide-[var(--yw-border)] rounded-[16px] border border-[var(--yw-border)]">
            {invites.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--yw-ink)]">
                      {invite.role === 'recipient_reveal'
                        ? 'Surprise Reveal Link'
                        : 'Contributor Link'}
                    </span>
                    <Badge variant={invite.is_active ? 'published' : 'hidden'}>
                      {invite.is_active ? 'Active' : 'Revoked'}
                    </Badge>
                  </div>
                  <p className="text-[0.7rem] text-[var(--yw-ink-muted)]">
                    Created {formatDisplayDateTime(invite.created_at)}
                  </p>
                </div>

                {invite.is_active ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={busyAction === `revoke-${invite.id}`}
                    onClick={() => void handleRevokeInvite(invite.id)}
                  >
                    Revoke
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      {/* Danger Zone */}
      <Card
        variant="bordered"
        padding="md"
        className="space-y-4 border-[var(--yw-danger)]/45"
      >
        <div className="flex items-center gap-2 text-[var(--yw-danger)]">
          <WarningIcon size={17} />
          <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
            Link rotation &amp; danger zone
          </h3>
        </div>

        <div className="space-y-2 pb-4 border-b border-[var(--yw-border)]">
          <p className="text-sm font-semibold text-[var(--yw-ink)]">
            Regenerate wall link (revoke current link)
          </p>
          <p className="text-xs leading-relaxed text-[var(--yw-ink-muted)]">
            Creates a brand-new random share URL and immediately stops the previous link and QR code from working.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<RefreshIcon size={14} />}
            onClick={() => setRegenModalOpen(true)}
          >
            Regenerate link
          </Button>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[var(--yw-ink)]">
            Delete this memory wall permanently
          </p>
          <p className="text-xs leading-relaxed text-[var(--yw-ink-muted)]">
            Permanently deletes this wall, every gift note, all uploaded photos from private storage, invite links, and reports.
          </p>
          <Button
            type="button"
            variant="danger"
            size="sm"
            leftIcon={<DeleteIcon size={14} />}
            onClick={() => {
              setDeleteConfirmText('');
              setDeleteModalOpen(true);
            }}
          >
            Delete wall
          </Button>
        </div>
      </Card>

      <Modal
        open={regenModalOpen}
        onClose={() => setRegenModalOpen(false)}
        title="Regenerate this wall link?"
        description="The current share URL and any QR codes printed from it will stop working immediately."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRegenModalOpen(false)}
              disabled={busyAction === 'regen-slug'}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={busyAction === 'regen-slug'}
              loadingText="Regenerating..."
              onClick={() => void handleRegenerateSlug()}
            >
              Replace link
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[var(--yw-ink-muted)]">
          All existing gifts and photos stay safe on this wall, and you will be redirected to the new management URL.
        </p>
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={`Delete ${wall.recipient_display_name}'s wall?`}
        description="This permanently removes the wall, all notes, and all uploaded photos from storage."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteModalOpen(false)}
              disabled={busyAction === 'delete-wall'}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={!deleteMatches}
              loading={busyAction === 'delete-wall'}
              loadingText="Deleting..."
              onClick={() => void handleDeleteWall()}
            >
              Permanently delete
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Alert variant="warning">
            This action cannot be reversed. Download a Keepsake Poster first if you want a backup copy.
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
