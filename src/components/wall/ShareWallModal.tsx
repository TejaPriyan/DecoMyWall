'use client';

import * as React from 'react';
import {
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
          ? 'Share the wall so friends can see the gifts and add one of their own — only you can unwrap the secret notes inside.'
          : 'Share the wall so friends can see the scene, read published notes, and add one of their own.'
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
          <Alert variant="info" title="PIN protection is enabled">
            Share the wall PIN separately so friends can unlock the wall.
          </Alert>
        ) : null}

        {shareFeedback ? (
          <Alert variant="success" onDismiss={() => setShareFeedback(null)}>
            {shareFeedback}
          </Alert>
        ) : null}

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
            Wall link to share
          </p>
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
            <a
              href={`/w/${wall.random_slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--yw-accent)] hover:underline px-2 py-1"
            >
              <span>Open</span>
              <ExternalLinkIcon size={12} />
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)]">
            Direct gift-form link (optional)
          </p>
          <p className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-3 py-2 text-xs yw-font-mono break-all text-[var(--yw-ink)]">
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

        <SharePreviewBanner
          recipientName={wall.recipient_display_name}
          slug={wall.random_slug}
          layoutKey={wall.layout_key}
          topperKey={wall.topper_key}
          tone="paper"
        />

        {onOpenNewYear2027 ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            fullWidth
            leftIcon={<FireworkIcon size={15} />}
            onClick={onOpenNewYear2027}
          >
            New Year 2027 Countdown &amp; Cute Card
          </Button>
        ) : null}

        {onOpenWallPhotoStory ? (
          <div className="rounded-2xl border border-[#d2b579]/55 bg-[#0b2522] p-3.5 text-[#f5f8f4] space-y-2.5">
            <div className="flex items-center gap-3">
              {snapshot3DDataUrl ? (
                <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-xl border border-[#e4ca90]/60 bg-[#081a17] shadow-md">
                  <img
                    src={snapshot3DDataUrl}
                    alt={`3D preview of ${wall.recipient_display_name}'s wall`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 rounded-full bg-black/75 px-1.5 py-0.5 text-[8px] font-bold text-[#ffe599]">
                    3D
                  </span>
                </div>
              ) : null}
              <div className="space-y-0.5 min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold yw-font-display text-[#f3dfb1]">
                  <StoryCardIcon size={15} className="text-[#e4ca90] shrink-0" />
                  <span>
                    {giftCount > 0
                      ? `Cute AI, 3D & 2D Story / Reel Card (${giftCount} ${giftCount === 1 ? 'gift' : 'gifts'})`
                      : 'Cute AI, 3D & 2D Story / Reel Card (9:16)'}
                  </span>
                </p>
                <p className="text-[11px] leading-relaxed text-[#c2d4cd]">
                  Pick our cute AI artwork, your real 3D wall PNG, or 2D art in 9:16 Story &amp; Reel size — secret notes stay hidden.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="gold"
              size="sm"
              fullWidth
              leftIcon={<StoryCardIcon size={14} />}
              onClick={onOpenWallPhotoStory}
            >
              {giftCount > 0
                ? `Create Cute AI / 3D / 2D Story Card`
                : 'Create Cute AI / 3D / 2D Story Card'}
            </Button>
          </div>
        ) : null}

        <InstagramStorySharePanel
          recipientName={wall.recipient_display_name}
          slug={wall.random_slug}
          layoutKey={wall.layout_key}
          tone="paper"
        />

        <QRCodeCard
          url={wallUrl}
          title="Scan to view this wall"
          subtitle={`Friends can view ${wall.recipient_display_name}'s ${scene} and hang a gift`}
          filename={`yearwoven-${wall.recipient_display_name}-qr`}
          size={164}
          showUrl={false}
          compact
        />

        <div className="space-y-3 border-t border-[var(--yw-border)] pt-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--yw-ink)]">
                Message for friends / group chat
              </p>
              <CopyButton text={contributorMessage} label="Copy message" />
            </div>
            <p className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3 text-xs leading-relaxed text-[var(--yw-ink)]">
              {contributorMessage}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--yw-ink)]">
                Reveal message for {wall.recipient_display_name}
              </p>
              <CopyButton text={recipientMessage} label="Copy message" />
            </div>
            <p className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3 text-xs leading-relaxed text-[var(--yw-ink)]">
              {recipientMessage}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
