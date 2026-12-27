'use client';

import * as React from 'react';
import {
  ChevronDownIcon,
  ExternalLinkIcon,
  FireworkIcon,
  ShareIcon,
  StoryCardIcon,
} from '@/components/artwork';
import {
  Alert,
  Button,
  CopyButton,
  Modal,
  QRCodeCard,
} from '@/components/ui';
import {
  contributorInvite,
  contributorInviteText,
  getSceneShareLabel,
  recipientReveal,
} from '@/config/brand';
import type { LayoutKey, PublicWallDTO, TopperKey } from '@/types/yearwoven';
import { SharePreviewBanner } from './SharePreviewBanner';
import { InstagramStorySharePanel } from './InstagramStorySharePanel';
import { buildWallAbsoluteUrl } from './wall-utils';

export interface ShareWallModalProps {
  open: boolean;
  onClose: () => void;
  wall: Pick<
    PublicWallDTO,
    'recipient_display_name' | 'title' | 'random_slug' | 'has_pin' | 'visibility_mode'
  > & {
    layout_key?: LayoutKey;
    topper_key?: TopperKey;
  };
  revealUrl?: string | null;
  giftCount?: number;
  snapshot3DDataUrl?: string | null;
  onOpenWallPhotoStory?: () => void;
  onOpenNewYear2027?: () => void;
}

export function ShareWallModal({
  open,
  onClose,
  wall,
  revealUrl,
  giftCount = 0,
  snapshot3DDataUrl = null,
  onOpenWallPhotoStory,
  onOpenNewYear2027,
}: ShareWallModalProps) {
  const [shareFeedback, setShareFeedback] = React.useState<string | null>(null);
  const [clientOrigin, setClientOrigin] = React.useState('');
  const [canNativeShare, setCanNativeShare] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setClientOrigin(window.location.origin);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      setCanNativeShare(true);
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
  const targetRevealUrl = revealUrl || wallUrl;

  const scene = getSceneShareLabel(wall.layout_key);
  const contributorLead = contributorInviteText(
    wall.recipient_display_name,
    wall.layout_key
  );
  const contributorMessage = contributorInvite(
    wall.recipient_display_name,
    wallUrl,
    wall.layout_key
  );
  const recipientMessage = recipientReveal(targetRevealUrl);

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `Deco ${wall.recipient_display_name}'s ${scene} — Wish me a New Year!`,
        text: contributorLead,
        url: wallUrl,
      });
      setShareFeedback('Opened your device share sheet.');
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Share ${wall.recipient_display_name}'s Wall`}
      description={
        wall.visibility_mode === 'gifts_only'
          ? 'Friends hang gifts with no sign-up — secret notes stay private for you.'
          : 'Friends can view the wall and add their own gift with no sign-up.'
      }
      size="md"
      footer={
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-4">
        {wall.has_pin ? (
          <Alert variant="info" title="PIN lock is ON">
            Share the PIN separately so friends can unlock the wall.
          </Alert>
        ) : null}

        {shareFeedback ? (
          <Alert variant="success" onDismiss={() => setShareFeedback(null)}>
            {shareFeedback}
          </Alert>
        ) : null}

        {/* Primary Wall Link + Copy / Share */}
        <div className="space-y-2">
          <p className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3 py-2 text-xs yw-font-mono break-all text-[var(--yw-ink)]">
            {wallUrl}
          </p>
          <div className="flex flex-wrap gap-2">
            <CopyButton
              text={wallUrl}
              label="Copy wall link"
              variant="primary"
            />
            {canNativeShare ? (
              <Button
                type="button"
                variant="gold"
                size="sm"
                leftIcon={<ShareIcon size={14} />}
                onClick={handleNativeShare}
              >
                Share wall
              </Button>
            ) : null}
            <CopyButton text={contributorMessage} label="Copy invite" />
          </div>
        </div>

        {/* Clean 2-Card Story & 2027 Shortcuts */}
        {onOpenNewYear2027 || onOpenWallPhotoStory ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {onOpenNewYear2027 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth
                leftIcon={<FireworkIcon size={15} />}
                onClick={onOpenNewYear2027}
              >
                2027 New Year Card
              </Button>
            ) : null}

            {onOpenWallPhotoStory ? (
              <Button
                type="button"
                variant="gold"
                size="sm"
                fullWidth
                leftIcon={<StoryCardIcon size={14} />}
                onClick={onOpenWallPhotoStory}
              >
                {giftCount > 0
                  ? `Insta Story (${giftCount} ${giftCount === 1 ? 'gift' : 'gifts'})`
                  : 'Insta Story Card'}
              </Button>
            ) : null}
          </div>
        ) : null}

        {snapshot3DDataUrl && onOpenWallPhotoStory ? (
          <button
            type="button"
            onClick={onOpenWallPhotoStory}
            className="w-full flex items-center gap-3 rounded-2xl border border-[#d2b579]/45 bg-[#0b2522] p-2.5 text-left text-[#f5f8f4] hover:brightness-110 transition-all"
          >
            <img
              src={snapshot3DDataUrl}
              alt={`3D preview of ${wall.recipient_display_name}'s wall`}
              className="h-14 w-10 shrink-0 rounded-lg border border-[#e4ca90]/55 object-cover"
            />
            <span className="text-xs font-semibold yw-font-display text-[#f3dfb1]">
              Share your 3D wall photo on Instagram Story
            </span>
          </button>
        ) : null}

        {/* Collapsible secondary share tools (keeps modal crisp & uncluttered) */}
        <details className="group rounded-2xl border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)]/50 overflow-hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold yw-font-display text-[var(--yw-ink)] select-none [&::-webkit-details-marker]:hidden">
            <span>More options (QR code, preview &amp; direct links)</span>
            <ChevronDownIcon
              size={14}
              className="shrink-0 text-[var(--yw-ink-muted)] transition-transform group-open:rotate-180"
            />
          </summary>

          <div className="border-t border-[var(--yw-border)] p-3.5 space-y-4">
            <SharePreviewBanner
              recipientName={wall.recipient_display_name}
              slug={wall.random_slug}
              layoutKey={wall.layout_key}
              topperKey={wall.topper_key}
              tone="paper"
            />

            <InstagramStorySharePanel
              recipientName={wall.recipient_display_name}
              slug={wall.random_slug}
              layoutKey={wall.layout_key}
              tone="paper"
            />

            <QRCodeCard
              url={wallUrl}
              title="Scan to view this wall"
              subtitle={`View ${wall.recipient_display_name}'s ${scene}`}
              filename={`yearwoven-${wall.recipient_display_name}-qr`}
              size={156}
              showUrl={false}
              compact
            />

            <div className="space-y-2 border-t border-[var(--yw-border)] pt-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
                Direct gift-form link (optional)
              </p>
              <p className="rounded-[12px] border border-[var(--yw-border)] bg-[var(--yw-surface)] px-3 py-2 text-xs yw-font-mono break-all text-[var(--yw-ink)]">
                {contributeUrl}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton text={contributeUrl} label="Copy gift-form link" />
                <a
                  href={`/w/${wall.random_slug}/contribute`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yw-accent)] hover:underline px-2 py-1"
                >
                  <span>Preview form</span>
                  <ExternalLinkIcon size={12} />
                </a>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[var(--yw-border)] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--yw-ink)]">
                  Reveal message for {wall.recipient_display_name}
                </p>
                <CopyButton text={recipientMessage} label="Copy message" />
              </div>
              <p className="rounded-[12px] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-2.5 text-xs leading-relaxed text-[var(--yw-ink)]">
                {recipientMessage}
              </p>
            </div>
          </div>
        </details>
      </div>
    </Modal>
  );
}
