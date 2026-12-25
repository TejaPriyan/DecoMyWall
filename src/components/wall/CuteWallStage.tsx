'use client';

import * as React from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CuteGiftCharm,
  CuteSceneBackdrop,
  LockIcon,
  SCENE_FLOOR_GIFT_SLOTS,
  SCENE_GIFT_SLOTS,
  SparkIcon,
} from '@/components/artwork';
import { getOrnamentMeta, isFloorGiftVariant } from '@/config/brand';
import type {
  LayoutKey,
  PublicContributionDTO,
  ThemeKey,
  TopperKey,
} from '@/types/yearwoven';
import { getContributorLabel, getShortSenderTag } from './wall-utils';

export const GIFTS_PER_STAGE_PAGE = 12;
export const FLOOR_GIFTS_PER_STAGE_PAGE = 4;

export interface CuteWallStageProps {
  layoutKey: LayoutKey;
  topperKey?: TopperKey | null;
  mood?: ThemeKey;
  seamless?: boolean;
  replayKey?: number;
  recipientName: string;
  contributions: PublicContributionDTO[];
  selectedId?: string | null;
  /** Controlled 0-based page index (optional; uses internal state if omitted). */
  page?: number;
  onPageChange?: (nextPage: number) => void;
  onSelectGift: (contribution: PublicContributionDTO) => void;
  emptyAction?: React.ReactNode;
  emptyEyebrow?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  hideEmptyOverlay?: boolean;
}

export function CuteWallStage({
  layoutKey,
  topperKey = 'star',
  mood,
  seamless = false,
  replayKey = 0,
  recipientName,
  contributions,
  selectedId,
  page: controlledPage,
  onPageChange,
  onSelectGift,
  emptyAction,
  emptyEyebrow,
  emptyTitle,
  emptyDescription,
  hideEmptyOverlay = false,
}: CuteWallStageProps) {
  const [internalPage, setInternalPage] = React.useState(0);

  const { hangingContributions, floorContributions } = React.useMemo(() => {
    const hang: PublicContributionDTO[] = [];
    const floor: PublicContributionDTO[] = [];
    for (const item of contributions) {
      if (isFloorGiftVariant(item.ornament_variant)) {
        floor.push(item);
      } else {
        hang.push(item);
      }
    }
    return { hangingContributions: hang, floorContributions: floor };
  }, [contributions]);

  const totalPages = Math.max(
    1,
    Math.ceil(hangingContributions.length / GIFTS_PER_STAGE_PAGE),
    Math.ceil(floorContributions.length / FLOOR_GIFTS_PER_STAGE_PAGE)
  );
  const currentPage = controlledPage ?? internalPage;
  const safePage = Math.max(0, Math.min(currentPage, totalPages - 1));

  const setPage = React.useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(next, totalPages - 1));
      if (controlledPage === undefined) {
        setInternalPage(clamped);
      }
      onPageChange?.(clamped);
    },
    [controlledPage, onPageChange, totalPages]
  );

  React.useEffect(() => {
    if (currentPage > totalPages - 1) {
      setPage(Math.max(0, totalPages - 1));
    }
  }, [currentPage, totalPages, setPage]);

  const pageHangGifts = React.useMemo(() => {
    const start = safePage * GIFTS_PER_STAGE_PAGE;
    return hangingContributions.slice(start, start + GIFTS_PER_STAGE_PAGE);
  }, [hangingContributions, safePage]);

  const pageFloorGifts = React.useMemo(() => {
    const start = safePage * FLOOR_GIFTS_PER_STAGE_PAGE;
    return floorContributions.slice(start, start + FLOOR_GIFTS_PER_STAGE_PAGE);
  }, [floorContributions, safePage]);

  const slots = SCENE_GIFT_SLOTS[layoutKey] ?? SCENE_GIFT_SLOTS.wish_tree;
  const floorSlots =
    SCENE_FLOOR_GIFT_SLOTS[layoutKey] ?? SCENE_FLOOR_GIFT_SLOTS.wish_tree;
  const hasVisibleGifts = pageHangGifts.length > 0 || pageFloorGifts.length > 0;

  return (
    <section
      aria-label={`Interactive gift stage for ${recipientName}`}
      className="relative w-full"
    >
      <CuteSceneBackdrop
        layoutKey={layoutKey}
        topperKey={topperKey ?? 'star'}
        mood={mood}
        seamless={seamless}
        showTopper
        priority
        className="w-full aspect-[3/4]"
      >
        {/* Mid-height circular frosted page chevrons flanking the scene */}
        {totalPages > 1 ? (
          <>
            <button
              type="button"
              onClick={() => setPage(safePage === 0 ? totalPages - 1 : safePage - 1)}
              aria-label="Previous gifts"
              className="absolute left-1 top-[42%] -translate-y-1/2 z-30 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-[#f5f8f4] backdrop-blur-md shadow-lg transition-all hover:bg-black/65 hover:border-[#e4ca90]/70 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <ArrowLeftIcon size={15} />
            </button>

            <button
              type="button"
              onClick={() => setPage((safePage + 1) % totalPages)}
              aria-label="Next gifts"
              className="absolute right-1 top-[42%] -translate-y-1/2 z-30 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-[#f5f8f4] backdrop-blur-md shadow-lg transition-all hover:bg-black/65 hover:border-[#e4ca90]/70 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <ArrowRightIcon size={15} />
            </button>

            {/* Subtle minimal dots (zero "Page 1 of 6" clutter) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0.5 z-20 flex items-center justify-center gap-1.5"
            >
              {Array.from({ length: Math.min(totalPages, 9) }, (_, idx) => {
                const active = idx === safePage % Math.min(totalPages, 9);
                return (
                  <span
                    key={idx}
                    className={[
                      'rounded-full transition-all',
                      active
                        ? 'h-1.5 w-4 bg-[#f2d99b] shadow-xs'
                        : 'h-1.5 w-1.5 bg-white/35',
                    ].join(' ')}
                  />
                );
              })}
            </div>
          </>
        ) : null}

        {/* Up to 12 hanging gifts + up to 4 grounded under-scene gift boxes (pills stay flat 0deg) */}
        {hasVisibleGifts ? (
          <div key={`stage-${layoutKey}-${safePage}-${replayKey}`} className="absolute inset-0 z-20">
            {pageHangGifts.map((gift, idx) => {
              const slot = slots[idx] ?? slots[idx % slots.length];
              const isSelected = gift.id === selectedId;
              const senderShort = getShortSenderTag(gift);
              const fullAuthor = getContributorLabel(gift);
              const meta = getOrnamentMeta(gift.ornament_variant);

              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => onSelectGift(gift)}
                  aria-label={
                    gift.is_sealed
                      ? `${meta.label} from ${fullAuthor}, wrapped secret gift. Tap for details.`
                      : `Unwrap ${meta.label} from ${fullAuthor}`
                  }
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={[
                    'group absolute inline-flex flex-col items-center rounded-2xl p-0.5 transition-transform duration-200',
                    'hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] focus-visible:ring-offset-1 focus-visible:ring-offset-black/40',
                    isSelected ? 'z-30 scale-110' : 'z-20',
                  ].join(' ')}
                >
                  <span
                    className="yw-gift-drop flex flex-col items-center"
                    style={
                      {
                        '--yw-drop-delay': `${idx * 50}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <span
                      className="block"
                      style={{
                        transform: `rotate(${slot.tilt}deg)`,
                        filter: 'drop-shadow(0 5px 8px rgba(4, 15, 22, 0.34))',
                      }}
                    >
                      <CuteGiftCharm
                        variant={gift.ornament_variant}
                        size={48}
                        shining={Boolean(meta.isShining)}
                        selected={isSelected}
                        animated
                      />
                    </span>

                    <span
                      className={[
                        'yw-name-pill -mt-0.5 inline-flex items-center gap-1 max-w-[82px] sm:max-w-[94px] rounded-full px-1.5 py-[2px] text-[0.6rem] sm:text-[0.64rem] font-semibold leading-tight shadow-sm transition-colors',
                        isSelected
                          ? '!bg-[#c74449] !text-white !border-[#ffe4b5]/80'
                          : 'group-hover:border-[#e4ca90]/75',
                      ].join(' ')}
                    >
                      {gift.is_sealed ? (
                        <LockIcon
                          size={8}
                          className="shrink-0 text-[#f3d997]"
                        />
                      ) : null}
                      <span className="truncate">{senderShort}</span>
                    </span>
                  </span>
                </button>
              );
            })}

            {/* Grounded wrapped gift boxes resting under the Tree / Wall / House */}
            {pageFloorGifts.map((gift, floorIdx) => {
              const slot = floorSlots[floorIdx] ?? floorSlots[floorIdx % floorSlots.length];
              const isSelected = gift.id === selectedId;
              const senderShort = getShortSenderTag(gift);
              const fullAuthor = getContributorLabel(gift);
              const meta = getOrnamentMeta(gift.ornament_variant);

              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => onSelectGift(gift)}
                  aria-label={
                    gift.is_sealed
                      ? `${meta.label} placed under the scene from ${fullAuthor}, wrapped secret gift. Tap for details.`
                      : `Unwrap ${meta.label} placed under the scene from ${fullAuthor}`
                  }
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={[
                    'group absolute inline-flex flex-col items-center rounded-2xl p-0.5 transition-transform duration-200',
                    'hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] focus-visible:ring-offset-1 focus-visible:ring-offset-black/40',
                    isSelected ? 'z-30 scale-110' : 'z-25',
                  ].join(' ')}
                >
                  <span
                    className="yw-gift-drop flex flex-col items-center"
                    style={
                      {
                        '--yw-drop-delay': `${(pageHangGifts.length + floorIdx) * 45}ms`,
                      } as React.CSSProperties
                    }
                  >
                    <span
                      className="block"
                      style={{
                        filter: 'drop-shadow(0 6px 8px rgba(4, 15, 22, 0.42))',
                      }}
                    >
                      <CuteGiftCharm
                        variant={gift.ornament_variant}
                        size={54}
                        shining={Boolean(meta.isShining)}
                        selected={isSelected}
                        animated={false}
                      />
                    </span>

                    <span
                      className={[
                        'yw-name-pill -mt-1 inline-flex items-center gap-1 max-w-[82px] sm:max-w-[94px] rounded-full px-1.5 py-[2px] text-[0.6rem] sm:text-[0.64rem] font-semibold leading-tight shadow-sm transition-colors',
                        isSelected
                          ? '!bg-[#c74449] !text-white !border-[#ffe4b5]/80'
                          : 'group-hover:border-[#e4ca90]/75',
                      ].join(' ')}
                    >
                      {gift.is_sealed ? (
                        <LockIcon
                          size={8}
                          className="shrink-0 text-[#f3d997]"
                        />
                      ) : null}
                      <span className="truncate">{senderShort}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : !hideEmptyOverlay ? (
          <div className="absolute inset-x-4 bottom-5 z-20 rounded-[22px] border border-white/15 bg-black/55 px-4 py-4 text-center text-[#f5f8f4] shadow-xl backdrop-blur-md space-y-2">
            <p className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#e4ca90]">
              <SparkIcon size={12} />
              <span>{emptyEyebrow ?? 'Ready to decorate'}</span>
            </p>
            <p className="yw-font-display text-base font-semibold text-[#f5f8f4]">
              {emptyTitle ?? `No gifts hanging for ${recipientName} yet`}
            </p>
            <p className="text-xs leading-relaxed text-[#c2d4cd]">
              {emptyDescription ??
                'Hang the very first free shining gift, wrapped present box, chocolate, or note!'}
            </p>
            {emptyAction ? <div className="pt-1">{emptyAction}</div> : null}
          </div>
        ) : null}
      </CuteSceneBackdrop>
    </section>
  );
}
