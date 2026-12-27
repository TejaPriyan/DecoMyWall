'use client';

import * as React from 'react';
import {
  CheckIcon,
  Cute2027BadgeArt,
  DownloadIcon,
  FireworkIcon,
  LockIcon,
  ShareIcon,
  SparkIcon,
} from '@/components/artwork';
import { Button, CopyButton, Modal } from '@/components/ui';
import { WISH_YEAR } from '@/config/brand';
import {
  buildNewYearInviteCopy,
  getEffectiveNewYearTarget,
  getLocalNewYear2027Iso,
  getNewYearCardHeadline,
} from '@/lib/new-year-2027';
import { renderNewYear2027StoryCanvas } from '@/lib/new-year-2027-canvas';
import {
  buildSafeFileSlug,
  downloadBlobAsPng,
  shareStoryImageBlob,
} from '@/lib/story-share-client';
import type { LayoutKey } from '@/types/yearwoven';
import {
  buildWallAbsoluteUrl,
  formatDisplayDateTime,
  FROSTED_PINE_MODAL_CLASS,
} from './wall-utils';

export interface NewYear2027ModalProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  recipientName: string;
  layoutKey: LayoutKey;
  giftCount: number;
  revealAt: string | null;
  isCreator: boolean;
  isSample?: boolean;
  onTriggerFireworks: () => void;
  onLockForNewYear?: (isoDate: string) => Promise<boolean>;
}

/**
 * Minimal, clutter-free 2027 New Year Countdown, Fireworks & 1-Tap Friend Share Sheet.
 * All image generation runs client-side in the browser (0 ms Vercel CPU).
 */
export function NewYear2027Modal({
  open,
  onClose,
  slug,
  recipientName,
  layoutKey,
  giftCount,
  revealAt,
  isCreator,
  isSample = false,
  onTriggerFireworks,
  onLockForNewYear,
}: NewYear2027ModalProps) {
  const [nowMs, setNowMs] = React.useState<number | null>(null);
  const [clientOrigin, setClientOrigin] = React.useState('');
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [rendering, setRendering] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState<'share' | 'download' | null>(
    null
  );
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [locking, setLocking] = React.useState(false);
  const [lockedJustNow, setLockedJustNow] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setClientOrigin(window.location.origin);
    }
  }, []);

  React.useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [open]);

  const effectiveTarget = React.useMemo(
    () => getEffectiveNewYearTarget(revealAt, nowMs),
    [revealAt, nowMs]
  );

  const ready = nowMs !== null;
  const { countdown, isMidnightReached, source, targetIso } = effectiveTarget;

  const shareUrl = React.useMemo(() => {
    const targetPath = isSample ? '/sample' : `/w/${slug}`;
    return buildWallAbsoluteUrl(targetPath, clientOrigin);
  }, [isSample, slug, clientOrigin]);

  const displayDomain = React.useMemo(
    () =>
      shareUrl.replace(/^https?:\/\//, '').split('/')[0] ||
      'decomywall.mylittlepet.in',
    [shareUrl]
  );

  const headline = React.useMemo(
    () => getNewYearCardHeadline(recipientName, isMidnightReached),
    [recipientName, isMidnightReached]
  );

  const inviteCopy = React.useMemo(
    () =>
      buildNewYearInviteCopy(
        recipientName,
        shareUrl,
        layoutKey,
        isMidnightReached
      ),
    [recipientName, shareUrl, layoutKey, isMidnightReached]
  );

  const buildCard = React.useCallback(
    () =>
      renderNewYear2027StoryCanvas({
        recipientName,
        giftCount,
        headline,
        isMidnightReached,
        shareUrl,
        displayDomain,
        includeQr: !isSample,
      }),
    [
      recipientName,
      giftCount,
      headline,
      isMidnightReached,
      shareUrl,
      displayDomain,
      isSample,
    ]
  );

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRendering(true);
    setStatusMessage(null);
    void buildCard()
      .then(({ dataUrl }) => {
        if (!cancelled) setPreviewUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, buildCard]);

  const fileSlug = buildSafeFileSlug(recipientName, 'new-year');
  const filename = `deco-my-wall-${fileSlug}-${WISH_YEAR}.png`;

  const handleShareCard = async () => {
    setBusyAction('share');
    setStatusMessage(null);
    try {
      const { blob } = await buildCard();
      const result = await shareStoryImageBlob({
        blob,
        filename,
        title: headline,
        text: inviteCopy,
        linkToCopy: shareUrl,
      });
      if (result.outcome === 'shared') {
        setStatusMessage(
          result.linkCopied
            ? 'Shared & link copied for your friends!'
            : 'Opened your share sheet!'
        );
      } else if (result.outcome === 'downloaded') {
        setStatusMessage(
          result.linkCopied
            ? 'Saved 2027 card & copied your wall link!'
            : 'Saved your 2027 card PNG!'
        );
      }
    } catch {
      setStatusMessage('Could not create the 2027 card right now.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadCard = async () => {
    setBusyAction('download');
    setStatusMessage(null);
    try {
      const { blob } = await buildCard();
      downloadBlobAsPng(blob, filename);
      setStatusMessage('Saved your 2027 card PNG!');
    } catch {
      setStatusMessage('Could not save the 2027 card right now.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLockMidnight = async () => {
    if (!onLockForNewYear || locking) return;
    setLocking(true);
    setStatusMessage(null);
    try {
      const ok = await onLockForNewYear(getLocalNewYear2027Iso());
      if (ok) {
        setLockedJustNow(true);
        onTriggerFireworks();
        setStatusMessage(`Locked until Jan 1, ${WISH_YEAR} at 12:00 AM!`);
      } else {
        setStatusMessage('Could not save midnight lock right now.');
      }
    } finally {
      setLocking(false);
    }
  };

  const formattedTarget = formatDisplayDateTime(targetIso);
  const canOfferMidnightLock =
    isCreator &&
    !isSample &&
    Boolean(onLockForNewYear) &&
    !revealAt &&
    !lockedJustNow &&
    !isMidnightReached;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`New Year ${WISH_YEAR}`}
      size="sm"
      className={FROSTED_PINE_MODAL_CLASS}
    >
      <div className="space-y-4 text-center">
        {/* Cute 2027 artwork + minimal countdown */}
        <div className="rounded-[24px] border border-[#e4ca90]/35 bg-[#08271f]/85 px-4 pt-3 pb-4 space-y-3 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.65)]">
          <div className="flex justify-center">
            <Cute2027BadgeArt compact />
          </div>

          {isMidnightReached ? (
            <div className="space-y-1">
              <p className="yw-font-display text-lg font-bold text-[#ffe599]">
                Happy New Year {WISH_YEAR}!
              </p>
              <p className="text-xs text-[#cde0d7]">
                {giftCount > 0
                  ? `${giftCount} ${giftCount === 1 ? 'gift' : 'gifts'} ready to unwrap`
                  : `Time to celebrate ${WISH_YEAR}`}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-2" aria-live="polite">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hours', value: countdown.hours },
                  { label: 'Mins', value: countdown.minutes },
                  { label: 'Secs', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-[16px] border border-white/14 bg-white/[0.07] py-2 px-1"
                  >
                    <p className="yw-font-display text-lg font-bold text-[#fff9f2] tabular-nums leading-tight">
                      {ready ? String(unit.value).padStart(2, '0') : '--'}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.08em] text-[#b9d0c6]">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#b9d0c6]">
                {source === 'reveal_at' && formattedTarget
                  ? `Opens ${formattedTarget}`
                  : giftCount > 0
                    ? `${giftCount} ${giftCount === 1 ? 'gift' : 'gifts'} waiting for midnight`
                    : `Midnight · Jan 1, ${WISH_YEAR}`}
              </p>
            </div>
          )}

          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              onClick={onTriggerFireworks}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e4ca90]/45 bg-[#e4ca90]/14 px-3 py-1 text-xs font-semibold yw-font-display text-[#f5e3b3] hover:bg-[#e4ca90]/24 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <FireworkIcon size={13} />
              <span>Launch fireworks</span>
            </button>
          </div>
        </div>

        {/* Clean Cute 2027 Share Card Preview */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative w-[166px] aspect-[9/16] overflow-hidden rounded-[22px] border border-[#e4ca90]/45 bg-[#08271f] shadow-[0_18px_36px_-12px_rgba(0,0,0,0.65)]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Cute ${WISH_YEAR} New Year card for ${recipientName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-3 text-xs text-[#c2d4cd]">
                Preparing {WISH_YEAR} card...
              </div>
            )}
            {rendering ? (
              <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-[#f3dfb1]">
                Updating...
              </span>
            ) : null}
          </div>

          <div className="w-full space-y-2">
            <Button
              type="button"
              variant="primary"
              size="md"
              fullWidth
              loading={busyAction === 'share'}
              loadingText="Preparing card..."
              disabled={busyAction !== null}
              leftIcon={<ShareIcon size={15} />}
              onClick={() => void handleShareCard()}
            >
              Share {WISH_YEAR} Card to Friends
            </Button>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="glass"
                size="sm"
                fullWidth
                loading={busyAction === 'download'}
                loadingText="Saving..."
                disabled={busyAction !== null}
                leftIcon={<DownloadIcon size={14} />}
                onClick={() => void handleDownloadCard()}
              >
                Save PNG
              </Button>
              <CopyButton
                text={inviteCopy}
                label="Copy Invite"
                copiedLabel="Copied!"
                variant="gold"
                size="sm"
                fullWidth
              />
            </div>

            {statusMessage ? (
              <p
                role="status"
                className="text-xs font-medium text-[#79d8ba] inline-flex items-center justify-center gap-1"
              >
                <SparkIcon size={12} />
                <span>{statusMessage}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* Optional 1-tap midnight lock for wall owners (only shown if not locked yet) */}
        {canOfferMidnightLock ? (
          <div className="pt-2 border-t border-white/12">
            <button
              type="button"
              disabled={locking}
              onClick={() => void handleLockMidnight()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-[#e4ca90]/35 bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold yw-font-display text-[#f3dfb1] hover:bg-white/[0.1] transition-colors disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <LockIcon size={13} />
              <span>
                {locking
                  ? 'Saving midnight lock...'
                  : `Lock notes until Jan 1, ${WISH_YEAR} (12:00 AM)`}
              </span>
            </button>
          </div>
        ) : lockedJustNow || (isCreator && source === 'reveal_at' && !isMidnightReached) ? (
          <p className="pt-2 border-t border-white/12 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#79d8ba]">
            <CheckIcon size={12} />
            <span>Midnight reveal lock is ON</span>
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
