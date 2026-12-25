'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  CuteGiftCharm,
  EyeIcon,
  EyeOffIcon,
  FlagIcon,
  LockIcon,
  SlidersIcon,
  SparkIcon,
  StoryCardIcon,
} from '@/components/artwork';
import { Button, buttonClasses, Modal } from '@/components/ui';
import {
  getMessageFontMeta,
  getOrnamentMeta,
  getPaperStyleMeta,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import type { PublicContributionDTO, PublicMediaDTO } from '@/types/yearwoven';
import { OpenWhenCard } from './OpenWhenCard';
import { PhotoGalleryGrid } from './PhotoLightbox';
import {
  formatDisplayDate,
  FROSTED_PINE_MODAL_CLASS,
  getContributorLabel,
  getMonthLabelForContribution,
} from './wall-utils';

export interface GiftUnwrapModalProps {
  contribution: PublicContributionDTO | null;
  recipientName: string;
  slug: string;
  revealAt?: string | null;
  isCreator: boolean;
  isSample?: boolean;
  isAcceptingContributions: boolean;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onSelectPrev?: () => void;
  onSelectNext?: () => void;
  onOpenLightbox: (media: PublicMediaDTO[], startIndex: number, authorLabel: string) => void;
  onReport?: (contribution: PublicContributionDTO) => void;
  onReplyStory?: (contribution: PublicContributionDTO) => void;
  onHangDemoGift?: () => void;
  onToggleSenderSecret?: (contribution: PublicContributionDTO) => void;
  toggleSenderSecretBusy?: boolean;
}

export function GiftUnwrapModal({
  contribution,
  recipientName,
  slug,
  revealAt,
  isCreator,
  isSample = false,
  isAcceptingContributions,
  currentIndex,
  totalCount,
  onClose,
  onSelectPrev,
  onSelectNext,
  onOpenLightbox,
  onReport,
  onReplyStory,
  onHangDemoGift,
  onToggleSenderSecret,
  toggleSenderSecretBusy = false,
}: GiftUnwrapModalProps) {
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!contribution?.is_sealed || !revealAt) return;
    setNowMs(Date.now());
  }, [contribution?.id, contribution?.is_sealed, revealAt]);

  if (!contribution) {
    return (
      <Modal open={false} onClose={onClose} title="Gift note">
        <div />
      </Modal>
    );
  }

  const authorLabel = getContributorLabel(contribution);
  const monthLabel = getMonthLabelForContribution(contribution);
  const ornamentMeta = getOrnamentMeta(contribution.ornament_variant);
  const fontMeta = getMessageFontMeta(contribution.message_font);
  const paperMeta = getPaperStyleMeta(contribution.paper_style);
  const isSealed = Boolean(contribution.is_sealed);

  const hasFutureReveal = Boolean(
    revealAt &&
      Number.isFinite(Date.parse(revealAt)) &&
      nowMs !== null &&
      Date.parse(revealAt) > nowMs
  );
  const revealDateLabel = hasFutureReveal ? formatDisplayDate(revealAt) : '';

  return (
    <Modal
      open={Boolean(contribution)}
      onClose={onClose}
      title={
        isSealed
          ? hasFutureReveal
            ? `Opens ${revealDateLabel}`
            : `Only ${recipientName} can read this`
          : `From ${authorLabel}`
      }
      description={
        isSealed
          ? `${ornamentMeta.label} from ${authorLabel}`
          : `${ornamentMeta.label}${monthLabel ? ` - ${monthLabel}` : ''}`
      }
      size="md"
      className={isSealed ? FROSTED_PINE_MODAL_CLASS : ''}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          {totalCount > 1 && onSelectPrev && onSelectNext ? (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant={isSealed ? 'glass' : 'secondary'}
                size="sm"
                leftIcon={<ArrowLeftIcon size={14} />}
                onClick={onSelectPrev}
                aria-label="Previous gift"
              >
                Prev
              </Button>
              <span className="text-xs font-medium text-[var(--yw-ink-muted)] tabular-nums px-1">
                {currentIndex + 1} / {totalCount}
              </span>
              <Button
                type="button"
                variant={isSealed ? 'glass' : 'secondary'}
                size="sm"
                rightIcon={<ArrowRightIcon size={14} />}
                onClick={onSelectNext}
                aria-label="Next gift"
              >
                Next
              </Button>
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!isSealed && onReplyStory ? (
              <Button
                type="button"
                variant="gold"
                size="sm"
                leftIcon={<StoryCardIcon size={14} />}
                onClick={() => {
                  onClose();
                  onReplyStory(contribution);
                }}
              >
                Reply on Story
              </Button>
            ) : null}

            {!isSealed && !isCreator && onReport ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<FlagIcon size={13} />}
                onClick={() => {
                  onClose();
                  onReport(contribution);
                }}
              >
                Report
              </Button>
            ) : null}

            {!isSealed && isCreator && !isSample && contribution.display_name && onToggleSenderSecret ? (
              <Button
                type="button"
                variant={contribution.is_anonymous ? 'gold' : 'secondary'}
                size="sm"
                loading={toggleSenderSecretBusy}
                loadingText="Saving..."
                leftIcon={
                  contribution.is_anonymous ? (
                    <EyeIcon size={14} />
                  ) : (
                    <EyeOffIcon size={14} />
                  )
                }
                onClick={() => onToggleSenderSecret(contribution)}
              >
                {contribution.is_anonymous ? 'Name: Secret · Show' : 'Hide name (Secret)'}
              </Button>
            ) : null}

            {!isSealed && isCreator && !isSample ? (
              <Link
                href={`/w/${slug}/manage`}
                className={buttonClasses({ variant: 'ghost', size: 'sm' })}
              >
                <SlidersIcon size={14} />
                <span>Moderate</span>
              </Link>
            ) : null}

            <Button
              type="button"
              variant={isSealed ? 'glass' : 'secondary'}
              size="sm"
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      }
    >
      {isSealed ? (
        /* Sleek dark-pine frosted lock modal for sealed gifts */
        <div className="yw-pop-in text-center space-y-5 py-2">
          <div className="relative inline-flex items-center justify-center">
            <div
              style={{
                filter: 'drop-shadow(0 12px 20px rgba(0, 0, 0, 0.35))',
              }}
            >
              <CuteGiftCharm
                variant={contribution.ornament_variant}
                size={92}
                shining={Boolean(ornamentMeta.isShining)}
                animated
              />
            </div>
            <span
              aria-hidden="true"
              className="absolute -bottom-1 -right-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d2b579]/70 bg-[#0b2522] text-[#d2b579] shadow-md"
            >
              <LockIcon size={16} />
            </span>
          </div>

          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#d2b579]/40 bg-[#d2b579]/15 px-3 py-1 text-xs font-semibold text-[#f3dfb1]">
              <LockIcon size={12} />
              <span>
                {hasFutureReveal
                  ? `Sealed until ${revealDateLabel}`
                  : `Secret note for ${recipientName}`}
              </span>
            </p>
            <p className="text-sm leading-relaxed text-[#c2d4cd] max-w-sm mx-auto">
              This friend kept their message wrapped tight for{' '}
              <strong className="font-semibold text-[#f5f8f4]">{recipientName}</strong>.
              {monthLabel ? ` (${monthLabel})` : ''}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            {isSample && onHangDemoGift ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                fullWidth
                rightIcon={<ArrowRightIcon size={16} />}
                onClick={() => {
                  onClose();
                  onHangDemoGift();
                }}
              >
                Hang your own gift
              </Button>
            ) : isAcceptingContributions ? (
              <Link
                href={`/w/${slug}/contribute`}
                className={buttonClasses({
                  variant: 'primary',
                  size: 'md',
                  fullWidth: true,
                })}
              >
                <span>Hang your own gift</span>
                <ArrowRightIcon size={16} />
              </Link>
            ) : null}

            {!isSample ? (
              <div className="flex flex-col items-center gap-1.5 pt-1">
                <Link
                  href={`/auth?next=${encodeURIComponent(`/w/${slug}`)}`}
                  className="text-xs font-semibold text-[#d2b579] underline underline-offset-4 hover:text-[#f5f8f4]"
                >
                  Are you {recipientName}? Sign in to unwrap
                </Link>
                <Link
                  href={`/help?issue=recover_wall&wall=${encodeURIComponent(slug)}`}
                  className="text-[11px] font-medium text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4]"
                >
                  Lost Guest access or stuck? Recover wall
                </Link>
              </div>
            ) : (
              <p className="text-xs text-[#c2d4cd]">
                Switch to &ldquo;Owner View&rdquo; at the top of the sample wall to unwrap every letter!
              </p>
            )}
          </div>
        </div>
      ) : (
        /* Unwrapped stationery letter in contributor's chosen paper & cute font */
        <div
          className={[
            'yw-pop-in rounded-[22px] p-5 sm:p-6 space-y-4',
            paperMeta.cssClass,
          ].join(' ')}
        >
          <div className="flex items-center gap-3.5 border-b border-[var(--yw-border)] pb-3.5">
            <div className="shrink-0">
              <CuteGiftCharm
                variant={contribution.ornament_variant}
                size={62}
                shining={Boolean(ornamentMeta.isShining)}
                animated
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="yw-font-display text-lg font-semibold text-[var(--yw-ink)] leading-snug">
                From {authorLabel}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--yw-ink-muted)]">
                {monthLabel ? (
                  <span className="inline-flex items-center gap-1 font-medium">
                    <CalendarIcon size={12} />
                    <span>{monthLabel}</span>
                  </span>
                ) : null}
                <span>{ornamentMeta.label}</span>
              </div>
            </div>
          </div>

          {contribution.media && contribution.media.length > 0 ? (
            <PhotoGalleryGrid
              media={contribution.media}
              authorLabel={authorLabel}
              onOpenLightbox={onOpenLightbox}
              compact
            />
          ) : null}

          {contribution.memory_text ? (
            <section aria-label={`${MEMORY_YEAR} memory`} className="space-y-1">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--yw-ink-muted)]">
                A moment from {MEMORY_YEAR}
              </p>
              <p
                className={[
                  'text-[var(--yw-ink)] whitespace-pre-wrap',
                  fontMeta.cssClass,
                ].join(' ')}
              >
                {contribution.memory_text}
              </p>
            </section>
          ) : null}

          {contribution.wish_text ? (
            <section
              aria-label={`${WISH_YEAR} wish`}
              className="rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-surface)]/80 px-4 py-3 space-y-1"
            >
              <p className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--yw-accent)]">
                <SparkIcon size={12} />
                <span>Wish for {WISH_YEAR}</span>
              </p>
              <p
                className={[
                  'text-[var(--yw-ink)] whitespace-pre-wrap',
                  fontMeta.cssClass,
                ].join(' ')}
              >
                {contribution.wish_text}
              </p>
            </section>
          ) : null}

          {contribution.shared_plan_text ? (
            <section
              aria-label={`Tiny plan for ${WISH_YEAR}`}
              className="rounded-[16px] border border-[var(--yw-border)] bg-[var(--yw-surface)]/75 px-4 py-3 space-y-1"
            >
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[var(--yw-accent)]">
                Tiny plan for {WISH_YEAR}
              </p>
              <p className="text-sm leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                {contribution.shared_plan_text}
              </p>
            </section>
          ) : null}

          {contribution.open_when_prompt ? (
            <OpenWhenCard
              prompt={contribution.open_when_prompt}
              text={contribution.open_when_text}
              revealAt={contribution.open_when_reveal_at}
              isLocked={contribution.is_open_when_locked}
              authorLabel={authorLabel}
              compact
            />
          ) : null}
        </div>
      )}
    </Modal>
  );
}
