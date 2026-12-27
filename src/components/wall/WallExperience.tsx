'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AddIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  ConstellationIcon,
  Cute2027BadgeArt,
  DeleteIcon,
  EmptyWallIllustration,
  EyeOffIcon,
  FireworkIcon,
  ListIcon,
  LockIcon,
  MusicNoteIcon,
  PlayTriangleIcon,
  PrintIcon,
  ShareIcon,
  SlidersIcon,
  SparkIcon,
  StoryCardIcon,
  TreeIcon,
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
  Modal,
} from '@/components/ui';
import { KeepsakePosterView } from '@/components/poster';
import dynamic from 'next/dynamic';
import {
  getOrnamentMeta,
  isFloorGiftVariant,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import {
  getSceneStageTitle,
  getWallAtmosphere,
  WALL_ATMOSPHERE_LIST,
} from '@/config/wall-atmospheres';
import { AmbientMusicBoxPlayer } from '@/lib/audio/ambient-music';
import {
  formatCompactNewYearPill,
  getEffectiveNewYearTarget,
} from '@/lib/new-year-2027';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type {
  ApiErrorResponse,
  LayoutKey,
  PublicContributionDTO,
  PublicMediaDTO,
  PublicWallDTO,
  ThemeKey,
  VisibilityMode,
  WallAccessResponse,
  WallViewMode,
} from '@/types/yearwoven';
import { AccessibleListView } from './AccessibleListView';
import {
  CuteWallStage,
  FLOOR_GIFTS_PER_STAGE_PAGE,
  GIFTS_PER_STAGE_PAGE,
} from './CuteWallStage';
import { DemoGiftModal } from './DemoGiftModal';
import { GiftReplyStoryModal } from './GiftReplyStoryModal';
import { GiftUnwrapModal } from './GiftUnwrapModal';
import { NewYear2027Modal } from './NewYear2027Modal';
import { NewYearFireworksOverlay } from './NewYearFireworksOverlay';
import { PhotoLightbox, type PhotoLightboxState } from './PhotoLightbox';
import { PinGate } from './PinGate';
import { ReportContributionModal } from './ReportContributionModal';
import { RewindTimeline } from './RewindTimeline';
import { ShareWallModal } from './ShareWallModal';
import { SurpriseRevealBanner } from './SurpriseRevealBanner';
import { TinyPlansPanel } from './TinyPlansPanel';
import { ViewDimensionToggle, useViewDimension } from './ViewDimensionToggle';
import { WallAtmosphereOverlay } from './WallAtmosphereOverlay';
import { WallFilterBar } from './WallFilterBar';
import { WallPhotoStoryModal } from './WallPhotoStoryModal';
import { SupportNotificationsBanner } from '@/components/support/SupportNotificationsBanner';
import type { SceneGiftItem } from './three/types';
import {
  computeMonthlyCounts,
  formatDisplayDateTime,
  FROSTED_PINE_MODAL_CLASS,
  getContributorLabel,
  getCountdownParts,
  getShortSenderTag,
  getWallDisplayTitle,
  INITIAL_WALL_FILTERS,
  matchesWallFilters,
  type WallFilterState,
} from './wall-utils';

const ThreeWallStage = dynamic(
  () => import('./ThreeWallStage').then((m) => m.ThreeWallStage),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="w-full aspect-[3/4] flex items-center justify-center"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-[#e4ca90] backdrop-blur-md">
          <SparkIcon size={13} />
          <span>Loading 3D scene...</span>
        </span>
      </div>
    ),
  }
);

export interface WallExperienceProps {
  data?: WallAccessResponse;
  wall?: PublicWallDTO;
  contributions?: PublicContributionDTO[];
  isSample?: boolean;
  /** Initial sample perspective when isSample is true ('friend' = sealed notes, 'owner' = unwrap all) */
  initialSampleMode?: 'friend' | 'owner';
  onRefresh?: () => void | Promise<void>;
  initialViewMode?: WallViewMode;
  applyTheme?: boolean;
}

const SCENE_SWITCHER: ReadonlyArray<{
  id: LayoutKey;
  label: string;
  Icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'memory_wall', label: 'Wall', Icon: WallGridIcon },
  { id: 'wish_tree', label: 'Tree', Icon: TreeIcon },
  { id: 'constellation', label: 'House', Icon: ConstellationIcon },
];

function UnrevealedWallView({
  recipientName,
  wallTitle,
  revealAt,
  isAcceptingContributions,
  slug,
}: {
  recipientName: string;
  wallTitle: string;
  revealAt: string | null;
  isAcceptingContributions: boolean;
  slug: string;
}) {
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!revealAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [revealAt]);

  const ready = nowMs !== null;
  const countdown = getCountdownParts(revealAt, nowMs);
  const formattedDate = formatDisplayDateTime(revealAt);
  const hasValidReveal = Boolean(revealAt && Number.isFinite(Date.parse(revealAt)));
  const showCountdown = hasValidReveal && (!ready || !countdown.isPast);

  return (
    <div className="px-4 pt-20 pb-8">
      <Card
        variant="elevated"
        padding="md"
        className="text-center space-y-5 bg-[#12332d]/90 border-white/15 text-[#f5f8f4]"
      >
        <div className="mx-auto max-w-[230px] flex justify-center">
          <Cute2027BadgeArt compact />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d2b579]">
            Sealed Surprise Reveal
          </p>
          <h1 className="yw-font-display text-2xl font-semibold text-[#f5f8f4]">
            {wallTitle}
          </h1>
          <p className="text-sm text-[#c2d4cd] leading-relaxed">
            Sweet {MEMORY_YEAR} memories and {WISH_YEAR} wishes are waiting for{' '}
            <strong className="font-semibold text-[#f5f8f4]">{recipientName}</strong>.
            Every gift stays wrapped until the countdown finishes.
          </p>
        </div>

        {showCountdown ? (
          <div className="rounded-[20px] border border-[#d2b579]/45 bg-[#0b2522]/75 p-4 space-y-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#d2b579]">
              <ClockIcon size={13} />
              <span>Unlocks in</span>
            </p>
            <div className="grid grid-cols-4 gap-2" aria-live="polite">
              {[
                { label: 'Days', value: countdown.days },
                { label: 'Hours', value: countdown.hours },
                { label: 'Mins', value: countdown.minutes },
                { label: 'Secs', value: countdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-[14px] bg-white/10 border border-white/15 py-2 px-1"
                >
                  <p className="yw-font-display text-lg font-semibold text-[#f5f8f4] tabular-nums">
                    {ready ? String(unit.value).padStart(2, '0') : '--'}
                  </p>
                  <p className="text-[0.62rem] uppercase tracking-[0.08em] text-[#c2d4cd]">
                    {unit.label}
                  </p>
                </div>
              ))}
            </div>
            {formattedDate ? (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#c2d4cd]">
                <CalendarIcon size={12} />
                <span>Opens {formattedDate}</span>
              </p>
            ) : null}
          </div>
        ) : null}

        {isAcceptingContributions ? (
          <Link
            href={`/w/${slug}/contribute`}
            className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true })}
          >
            <span>Hang a gift for {recipientName}</span>
            <ArrowRightIcon size={16} />
          </Link>
        ) : null}
      </Card>
    </div>
  );
}

export function WallExperience({
  data,
  wall: wallProp,
  contributions: contributionsProp,
  isSample = false,
  initialSampleMode = 'friend',
  onRefresh,
  initialViewMode,
  applyTheme = false,
}: WallExperienceProps) {
  const resolvedData: WallAccessResponse | null = React.useMemo(() => {
    if (data) return data;
    if (!wallProp) return null;
    const list = contributionsProp ?? [];
    return {
      access: 'ok',
      requiresPin: false,
      isCreator: false,
      isRecipientRevealView: false,
      isRevealed: wallProp.is_revealed,
      revealAt: wallProp.reveal_at,
      wall: wallProp,
      contributions: list,
      counts: {
        total: list.length,
        memories: list.filter((c) => Boolean(c.memory_text)).length,
        wishes: list.filter((c) => Boolean(c.wish_text)).length,
        plans: list.filter((c) => Boolean(c.shared_plan_text)).length,
        openWhen: list.filter((c) => Boolean(c.open_when_prompt)).length,
        photos: list.reduce((sum, c) => sum + (c.media?.length ?? 0), 0),
      },
    };
  }, [data, wallProp, contributionsProp]);

  const wall = resolvedData?.wall ?? null;

  // Interactive Sample Playground state
  const [sampleMode, setSampleMode] = React.useState<'friend' | 'owner'>(
    initialSampleMode
  );
  const [demoGifts, setDemoGifts] = React.useState<PublicContributionDTO[]>([]);
  const [demoModalOpen, setDemoModalOpen] = React.useState(false);
  const [demoToast, setDemoToast] = React.useState<string | null>(null);

  const rawContributions = React.useMemo(() => {
    const base = resolvedData?.contributions ?? [];
    if (!isSample) return base;
    return [...demoGifts, ...base];
  }, [resolvedData, isSample, demoGifts]);

  const contributions = React.useMemo(() => {
    if (!isSample || sampleMode === 'owner') return rawContributions;
    return rawContributions.map((item) => ({
      ...item,
      is_sealed: true,
      memory_text: null,
      wish_text: null,
      shared_plan_text: null,
      open_when_prompt: null,
      open_when_text: null,
      open_when_reveal_at: null,
      media: [],
    }));
  }, [rawContributions, isSample, sampleMode]);

  const [sceneLayout, setSceneLayout] = React.useState<LayoutKey>(
    initialViewMode && initialViewMode !== 'list'
      ? initialViewMode
      : wall?.layout_key ?? 'wish_tree'
  );
  const [activeMood, setActiveMood] = React.useState<ThemeKey>(
    wall?.theme_key ?? 'midnight-lantern'
  );
  const [bgPickerOpen, setBgPickerOpen] = React.useState(false);
  const [savingMood, setSavingMood] = React.useState(false);
  const [replayKey, setReplayKey] = React.useState(0);
  const [musicPlaying, setMusicPlaying] = React.useState(false);
  const musicPlayerRef = React.useRef<AmbientMusicBoxPlayer | null>(null);

  React.useEffect(() => {
    if (wall?.theme_key) {
      setActiveMood(wall.theme_key);
    }
  }, [wall?.id, wall?.theme_key]);

  React.useEffect(() => {
    return () => {
      musicPlayerRef.current?.dispose();
      musicPlayerRef.current = null;
    };
  }, []);

  const handleToggleMusic = React.useCallback(() => {
    if (!musicPlayerRef.current) {
      musicPlayerRef.current = new AmbientMusicBoxPlayer();
    }
    if (musicPlaying) {
      musicPlayerRef.current.stop();
      setMusicPlaying(false);
    } else {
      const started = musicPlayerRef.current.start();
      setMusicPlaying(started);
    }
  }, [musicPlaying]);

  const handleSelectMood = React.useCallback(
    async (nextMood: ThemeKey) => {
      setActiveMood(nextMood);
      if (!wall || isSample || !resolvedData?.isCreator || wall.theme_key === nextMood) {
        return;
      }
      setSavingMood(true);
      try {
        const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme_key: nextMood }),
        });
        if (response.ok) {
          await onRefresh?.();
        }
      } catch {
        // Keep optimistic local mood active even if offline
      } finally {
        setSavingMood(false);
      }
    },
    [wall, isSample, resolvedData?.isCreator, onRefresh]
  );

  const {
    mode: stageDimension,
    setMode: setStageDimension,
    webglFailed,
    handleWebGLUnavailable,
  } = useViewDimension('3d');
  const [stagePage, setStagePage] = React.useState(0);
  const [filters, setFilters] = React.useState<WallFilterState>(INITIAL_WALL_FILTERS);
  const [rewindDrawerOpen, setRewindDrawerOpen] = React.useState(
    initialViewMode === 'list'
  );
  const [selectedGiftId, setSelectedGiftId] = React.useState<string | null>(null);
  const [lightboxState, setLightboxState] = React.useState<PhotoLightboxState | null>(null);
  const [reportingContribution, setReportingContribution] =
    React.useState<PublicContributionDTO | null>(null);
  const [replyStoryContribution, setReplyStoryContribution] =
    React.useState<PublicContributionDTO | null>(null);
  const router = useRouter();
  const [shareOpen, setShareOpen] = React.useState(false);
  const [wallPhotoStoryOpen, setWallPhotoStoryOpen] = React.useState(false);
  const [newYearOpen, setNewYearOpen] = React.useState(false);
  const [fireworksBurstKey, setFireworksBurstKey] = React.useState(0);
  const [newYearNowMs, setNewYearNowMs] = React.useState<number | null>(null);
  const hadMidnightBeforeRef = React.useRef<boolean | null>(null);

  const activeRevealAt = resolvedData?.revealAt ?? wall?.reveal_at ?? null;

  React.useEffect(() => {
    setNewYearNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNewYearNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const newYearTarget = React.useMemo(
    () => getEffectiveNewYearTarget(activeRevealAt, newYearNowMs),
    [activeRevealAt, newYearNowMs]
  );

  const compactNewYearLabel = React.useMemo(
    () =>
      formatCompactNewYearPill(
        newYearTarget.countdown,
        newYearNowMs !== null,
        newYearTarget.isMidnightReached
      ),
    [newYearTarget.countdown, newYearNowMs, newYearTarget.isMidnightReached]
  );

  // Auto-launch gentle fireworks once if midnight strikes while the user is watching the wall
  React.useEffect(() => {
    if (newYearNowMs === null) return;
    if (hadMidnightBeforeRef.current === false && newYearTarget.isMidnightReached) {
      setFireworksBurstKey((prev) => prev + 1);
    }
    hadMidnightBeforeRef.current = newYearTarget.isMidnightReached;
  }, [newYearNowMs, newYearTarget.isMidnightReached]);

  const handleLockForNewYear = React.useCallback(
    async (isoDate: string): Promise<boolean> => {
      if (!wall || isSample) return false;
      try {
        const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reveal_at: isoDate }),
        });
        if (!response.ok) return false;
        await onRefresh?.();
        return true;
      } catch {
        return false;
      }
    },
    [wall, isSample, onRefresh]
  );
  const [captured3DSnapshot, setCaptured3DSnapshot] = React.useState<{
    dataUrl: string;
    layout: LayoutKey;
  } | null>(null);

  const handleRequest3DSceneForStory = React.useCallback(
    (targetLayout: LayoutKey) => {
      if (!webglFailed && stageDimension !== '3d') {
        setStageDimension('3d');
      }
      if (sceneLayout !== targetLayout) {
        setSceneLayout(targetLayout);
      }
    },
    [webglFailed, stageDimension, setStageDimension, sceneLayout]
  );

  React.useEffect(() => {
    if (!shareOpen && !wallPhotoStoryOpen) return;
    if (typeof document === 'undefined' || stageDimension !== '3d') return;

    const tryCapture = () => {
      try {
        const threeCanvas = document.querySelector(
          'canvas[data-three-stage-canvas="true"]'
        ) as HTMLCanvasElement | null;
        if (threeCanvas && threeCanvas.width > 0 && threeCanvas.height > 0) {
          const dataUrl = threeCanvas.toDataURL('image/png');
          if (dataUrl && dataUrl.startsWith('data:image/png') && dataUrl.length > 1000) {
            setCaptured3DSnapshot({ dataUrl, layout: sceneLayout });
          }
        }
      } catch {
        // Keep previous snapshot or fall back to 2D if WebGL readback fails
      }
    };

    // Capture immediately if canvas is already rendered, then re-capture after scene/layout frames settle
    tryCapture();
    const t1 = window.setTimeout(tryCapture, 180);
    const t2 = window.setTimeout(tryCapture, 520);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [shareOpen, wallPhotoStoryOpen, stageDimension, sceneLayout, activeMood, stagePage]);
  const [ownerToolsOpen, setOwnerToolsOpen] = React.useState(false);
  const [samplePosterOpen, setSamplePosterOpen] = React.useState(false);
  const [ownerPrivacyBusy, setOwnerPrivacyBusy] =
    React.useState<VisibilityMode | null>(null);
  const [ownerActionFeedback, setOwnerActionFeedback] = React.useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState('');
  const [deletingWall, setDeletingWall] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const [hideNamesBusy, setHideNamesBusy] = React.useState(false);
  const [toggleGiftSecretBusy, setToggleGiftSecretBusy] = React.useState(false);

  const handleToggleContributionSecret = React.useCallback(
    async (contribution: PublicContributionDTO) => {
      if (!wall || isSample) return;
      setToggleGiftSecretBusy(true);
      try {
        const response = await fetch(
          `/api/walls/${encodeURIComponent(wall.id)}/contributions/${encodeURIComponent(
            contribution.id
          )}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_anonymous: !contribution.is_anonymous }),
          }
        );
        if (response.ok) {
          await onRefresh?.();
        }
      } catch {
        // Ignore transient network errors
      } finally {
        setToggleGiftSecretBusy(false);
      }
    },
    [wall, isSample, onRefresh]
  );

  const handleQuickHideNamesToggle = React.useCallback(async () => {
    if (!wall || isSample) return;
    const nextValue = !Boolean(wall.hide_sender_names_from_visitors);
    setHideNamesBusy(true);
    setOwnerActionFeedback(null);
    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hide_sender_names_from_visitors: nextValue }),
      });
      const payload = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setOwnerActionFeedback({
          kind: 'error',
          message:
            payload.error || 'Could not update sender name visibility right now.',
        });
        return;
      }
      await onRefresh?.();
      setOwnerActionFeedback({
        kind: 'success',
        message: nextValue
          ? 'Sender names are now hidden from other visitors (they see "Secret"), while you still see every name.'
          : 'Sender names are now visible to visitors on your wall.',
      });
    } catch {
      setOwnerActionFeedback({
        kind: 'error',
        message: 'Network error while saving sender name privacy.',
      });
    } finally {
      setHideNamesBusy(false);
    }
  }, [wall, isSample, onRefresh]);

  const handleQuickVisibilityChange = React.useCallback(
    async (nextMode: VisibilityMode, allowSessionRetry = true) => {
      if (!wall || isSample) return;
      if (wall.visibility_mode === nextMode) return;

      setOwnerPrivacyBusy(nextMode);
      setOwnerActionFeedback(null);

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
              await handleQuickVisibilityChange(nextMode, false);
              return;
            }
          }
        }

        const payload = (await response.json().catch(() => ({}))) as ApiErrorResponse;
        if (!response.ok) {
          setOwnerActionFeedback({
            kind: 'error',
            message:
              payload.error ||
              'Could not update wall privacy right now. Please try again.',
          });
          return;
        }

        await onRefresh?.();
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
        setOwnerActionFeedback({
          kind: 'success',
          message: messages[nextMode],
        });
      } catch {
        setOwnerActionFeedback({
          kind: 'error',
          message: 'A network error occurred while updating wall privacy.',
        });
      } finally {
        setOwnerPrivacyBusy(null);
      }
    },
    [wall, isSample, onRefresh]
  );

  const handleDeleteWall = React.useCallback(
    async (allowSessionRetry = true) => {
      if (!wall || isSample) return;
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

        const payload = (await response.json().catch(() => ({}))) as ApiErrorResponse;
        if (!response.ok) {
          setDeleteError(payload.error || 'Could not delete this wall right now.');
          return;
        }

        setDeleteModalOpen(false);
        setOwnerToolsOpen(false);
        router.push('/dashboard');
        router.refresh();
      } catch {
        setDeleteError('A network error occurred while deleting this wall.');
      } finally {
        setDeletingWall(false);
      }
    },
    [wall, isSample, router]
  );

  React.useEffect(() => {
    if (!initialViewMode && wall?.layout_key) {
      setSceneLayout(wall.layout_key);
    }
  }, [wall?.id, wall?.layout_key, initialViewMode]);

  const monthlyCounts = React.useMemo(
    () => computeMonthlyCounts(contributions),
    [contributions]
  );

  const filteredContributions = React.useMemo(
    () => contributions.filter((item) => matchesWallFilters(item, filters)),
    [contributions, filters]
  );

  const { hangingContributions, floorContributions } = React.useMemo(() => {
    const hang: PublicContributionDTO[] = [];
    const floor: PublicContributionDTO[] = [];
    for (const item of filteredContributions) {
      if (isFloorGiftVariant(item.ornament_variant)) {
        floor.push(item);
      } else {
        hang.push(item);
      }
    }
    return { hangingContributions: hang, floorContributions: floor };
  }, [filteredContributions]);

  const totalPages = Math.max(
    1,
    Math.ceil(hangingContributions.length / GIFTS_PER_STAGE_PAGE),
    Math.ceil(floorContributions.length / FLOOR_GIFTS_PER_STAGE_PAGE)
  );
  const safePage = Math.max(0, Math.min(stagePage, totalPages - 1));

  const mapToSceneGift = React.useCallback((gift: PublicContributionDTO): SceneGiftItem => {
    const meta = getOrnamentMeta(gift.ornament_variant);
    const fullAuthor = getContributorLabel(gift);
    return {
      id: gift.id,
      label: getShortSenderTag(gift),
      ariaLabel: gift.is_sealed
        ? `${meta.label} from ${fullAuthor}, wrapped secret gift. Tap for details.`
        : `Unwrap ${meta.label} from ${fullAuthor}`,
      ornamentVariant: gift.ornament_variant,
      isSealed: Boolean(gift.is_sealed),
      isShining: Boolean(meta.isShining),
    };
  }, []);

  const pageThreeGifts = React.useMemo<SceneGiftItem[]>(() => {
    const start = safePage * GIFTS_PER_STAGE_PAGE;
    return hangingContributions
      .slice(start, start + GIFTS_PER_STAGE_PAGE)
      .map(mapToSceneGift);
  }, [hangingContributions, safePage, mapToSceneGift]);

  const pageThreeFloorGifts = React.useMemo<SceneGiftItem[]>(() => {
    const start = safePage * FLOOR_GIFTS_PER_STAGE_PAGE;
    return floorContributions
      .slice(start, start + FLOOR_GIFTS_PER_STAGE_PAGE)
      .map(mapToSceneGift);
  }, [floorContributions, safePage, mapToSceneGift]);

  React.useEffect(() => {
    if (stagePage > totalPages - 1) {
      setStagePage(Math.max(0, totalPages - 1));
    }
  }, [stagePage, totalPages]);

  const selectedIndex = React.useMemo(() => {
    if (!selectedGiftId) return -1;
    return filteredContributions.findIndex((c) => c.id === selectedGiftId);
  }, [filteredContributions, selectedGiftId]);

  const selectedContribution =
    selectedIndex >= 0 ? filteredContributions[selectedIndex] : null;

  const hasAnyUnsealed = React.useMemo(
    () => contributions.some((c) => !c.is_sealed),
    [contributions]
  );

  const handleOpenLightbox = React.useCallback(
    (media: PublicMediaDTO[], startIndex: number, authorLabel: string) => {
      setLightboxState({ media, index: startIndex, authorLabel });
    },
    []
  );

  const wrapPine = (content: React.ReactNode) => {
    if (!applyTheme) {
      return (
        <div
          data-yw-wall-mood={activeMood}
          data-yw-wall-scene={sceneLayout}
          className="relative flex-1 flex flex-col w-full text-[#f5f8f4]"
        >
          {content}
        </div>
      );
    }
    return (
      <div
        data-yw-wall-mood={activeMood}
        data-yw-wall-scene={sceneLayout}
        className="yw-pine-canvas relative flex-1 flex flex-col w-full rounded-[28px] overflow-hidden text-[#f5f8f4]"
      >
        {content}
      </div>
    );
  };

  if (!resolvedData || !wall || resolvedData.access === 'not_found') {
    return wrapPine(
      <div className="px-4 pt-20 pb-8">
        <EmptyState
          illustration={<EmptyWallIllustration title="Memory wall not found" />}
          eyebrow="Wall Not Found"
          title="We could not find this memory wall"
          description={
            resolvedData?.message ||
            'This link may be misspelled, refreshed by the owner, or deleted.'
          }
          action={
            <Link href="/" className={buttonClasses({ variant: 'primary' })}>
              Return to Deco My Wall
            </Link>
          }
          secondaryAction={
            <Link href="/sample" className={buttonClasses({ variant: 'glass' })}>
              Try sample wall
            </Link>
          }
        />
      </div>
    );
  }

  const wallTitle = getWallDisplayTitle(wall);

  if (resolvedData.access === 'requires_pin' || resolvedData.requiresPin) {
    return wrapPine(
      <div className="px-4 pt-16 pb-8">
        <PinGate
          slug={wall.random_slug}
          recipientName={wall.recipient_display_name}
          wallTitle={wallTitle}
          onUnlocked={async () => {
            if (onRefresh) {
              await onRefresh();
            } else {
              window.location.reload();
            }
          }}
        />
      </div>
    );
  }

  if (resolvedData.access === 'creator_only') {
    return wrapPine(
      <div className="px-4 pt-20 pb-8">
        <EmptyState
          icon={<LockIcon size={24} />}
          eyebrow="Owner-Only Wall"
          title={`${wallTitle} is tucked away privately`}
          description={
            resolvedData.message ||
            'The owner set this wall to Creator Only while setting up or reviewing notes.'
          }
          action={
            <Link href="/auth" className={buttonClasses({ variant: 'primary' })}>
              Owner sign in
            </Link>
          }
          secondaryAction={
            wall.is_accepting_contributions ? (
              <Link
                href={`/w/${wall.random_slug}/contribute`}
                className={buttonClasses({ variant: 'glass' })}
              >
                Hang a gift
              </Link>
            ) : undefined
          }
        />
      </div>
    );
  }

  if (resolvedData.access === 'unrevealed') {
    return wrapPine(
      <UnrevealedWallView
        recipientName={wall.recipient_display_name}
        wallTitle={wallTitle}
        revealAt={resolvedData.revealAt ?? wall.reveal_at}
        isAcceptingContributions={wall.is_accepting_contributions}
        slug={wall.random_slug}
      />
    );
  }

  if (resolvedData.access === 'closed' && contributions.length === 0) {
    return wrapPine(
      <div className="px-4 pt-20 pb-8">
        <EmptyState
          illustration={<EmptyWallIllustration title="Wall archived or closed" />}
          eyebrow="Wall Closed"
          title={`${wallTitle} is no longer open`}
          description={
            resolvedData.message ||
            'This memory wall has been closed or archived by its owner.'
          }
          action={
            <Link href="/" className={buttonClasses({ variant: 'glass' })}>
              Back to Deco My Wall
            </Link>
          }
        />
      </div>
    );
  }

  const effectiveIsOwner = isSample ? sampleMode === 'owner' : resolvedData.isCreator;
  const hasActiveFilter =
    filters.month !== 'all' ||
    filters.contentType !== 'all' ||
    filters.search.trim().length > 0;
  const stageTitle = getSceneStageTitle(wall.recipient_display_name, sceneLayout);
  const currentMoodMeta = getWallAtmosphere(activeMood);

  return wrapPine(
    <div
      className={[
        'relative flex-1 flex flex-col justify-between min-h-[100dvh] overflow-x-clip',
        applyTheme ? 'pt-5 pb-4' : 'pt-[58px] pb-4',
      ].join(' ')}
    >
      {/* Full-bleed seamless sky atmosphere, moon/aurora & drifting snow across entire screen */}
      <WallAtmosphereOverlay
        mood={activeMood}
        layoutKey={sceneLayout}
        is3dActive={stageDimension === '3d'}
      />

      {/* Clean Single-Screen DecoMyTree Top Overlay */}
      <header className="relative px-3.5 text-center space-y-1.5 z-20">
        {isSample ? (
          <div className="flex justify-center">
            <div
              role="group"
              aria-label="Switch sample wall perspective"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/35 p-0.5 backdrop-blur-md"
            >
              <button
                type="button"
                aria-pressed={sampleMode === 'friend'}
                onClick={() => {
                  setSampleMode('friend');
                  setFilters((prev) =>
                    prev.contentType === 'all' ? prev : { ...prev, contentType: 'all' }
                  );
                }}
                className={[
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                  sampleMode === 'friend'
                    ? 'bg-[#c74449] text-white shadow-sm'
                    : 'text-[#d2e0dc] hover:text-white',
                ].join(' ')}
              >
                <LockIcon size={10} />
                <span>Friend View</span>
              </button>
              <button
                type="button"
                aria-pressed={sampleMode === 'owner'}
                onClick={() => setSampleMode('owner')}
                className={[
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                  sampleMode === 'owner'
                    ? 'bg-[#d2b579] text-[#0c1a24] shadow-sm'
                    : 'text-[#d2e0dc] hover:text-white',
                ].join(' ')}
              >
                <UnlockIcon size={10} />
                <span>Owner View</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Crisp title ("Teja's tree") + circular ambient music toggle */}
        <div className="relative flex items-center justify-center px-10">
          <h1 className="yw-font-display text-[1.6rem] sm:text-[1.8rem] font-semibold tracking-tight text-[#f8fbfa] leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] truncate">
            {stageTitle}
          </h1>

          <button
            type="button"
            aria-label="Ambient winter music"
            aria-pressed={musicPlaying}
            title={musicPlaying ? 'Mute ambient music' : 'Play cozy music'}
            onClick={handleToggleMusic}
            className={[
              'absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
              musicPlaying
                ? 'border-[#ebd399] bg-[#ebd399]/22 text-[#fff5dc] shadow-[0_0_18px_rgba(235,211,153,0.35)]'
                : 'border-white/30 bg-black/30 text-[#eef4f2] hover:border-[#ebd399]/75 hover:bg-black/45',
            ].join(' ')}
          >
            <span className={musicPlaying ? 'yw-music-spin inline-flex' : 'inline-flex'}>
              <MusicNoteIcon size={16} />
            </span>
          </button>
        </div>

        {/* Clean gift count + Replay pill + Cute minimal 2027 countdown pill */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#d6e4e0]">
          <span className="font-semibold text-[#f8fbfa] tabular-nums drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]">
            {filteredContributions.length}{' '}
            {filteredContributions.length === 1 ? 'gift' : 'gifts'}
          </span>

          {filteredContributions.length > 0 ? (
            <button
              type="button"
              onClick={() => setReplayKey((prev) => prev + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-[#ebd399]/55 bg-black/30 px-2.5 py-0.5 text-[0.72rem] font-semibold text-[#f5e3b3] backdrop-blur-md transition-all hover:border-[#ebd399] hover:bg-black/45 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <PlayTriangleIcon size={10} />
              <span>Replay</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setFireworksBurstKey((prev) => prev + 1);
              setNewYearOpen(true);
            }}
            aria-label={`Open New Year ${WISH_YEAR} countdown and share card`}
            className="inline-flex items-center gap-1 rounded-full border border-[#ff8aa6]/65 bg-gradient-to-r from-[#ff4b6e]/30 via-[#e9b44c]/28 to-[#79d8ba]/24 px-2.5 py-0.5 text-[0.72rem] font-semibold yw-font-display text-[#fff5d6] tabular-nums backdrop-blur-md shadow-[0_4px_14px_-4px_rgba(255,75,110,0.45)] transition-all hover:border-[#ffe599] hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
          >
            <FireworkIcon size={11} className="text-[#ffe599] shrink-0" />
            <span>{compactNewYearLabel}</span>
          </button>
        </div>

        {/* Single-row compact controls: Wall|Tree|House + 3D|2D + BG Mood + List (zero orphan 2nd row) */}
        <div className="flex flex-nowrap items-center justify-center gap-1.5 pt-0.5 overflow-x-auto no-scrollbar">
          <div
            role="group"
            aria-label="Switch scene style"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-black/32 p-0.5 backdrop-blur-md"
          >
            {SCENE_SWITCHER.map(({ id, label, Icon }) => {
              const active = sceneLayout === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSceneLayout(id)}
                  className={[
                    'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.7rem] font-semibold transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                    active
                      ? 'bg-white/20 text-[#f8fbfa] border border-[#ebd399]/70 shadow-xs'
                      : 'text-[#d0dfdb] hover:text-white border border-transparent',
                  ].join(' ')}
                >
                  <Icon size={11} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <ViewDimensionToggle
            mode={stageDimension}
            onChange={setStageDimension}
            disabled3d={webglFailed}
            size="xs"
            className="shrink-0"
          />

          {/* Compact circular Background & Tree Mood picker trigger */}
          <button
            type="button"
            aria-expanded={bgPickerOpen}
            aria-label={`Change background and tree mood (${currentMoodMeta.label})`}
            title={`Background: ${currentMoodMeta.label}`}
            onClick={() => setBgPickerOpen((prev) => !prev)}
            className={[
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
              bgPickerOpen
                ? 'border-[#ebd399] bg-white/20 shadow-xs'
                : 'border-white/20 bg-black/35 hover:border-[#ebd399]/70',
            ].join(' ')}
          >
            <span
              aria-hidden="true"
              className="h-4 w-4 rounded-full border border-white/60 shadow-inner"
              style={{
                background: `linear-gradient(135deg, ${currentMoodMeta.previewSwatches[0]} 0%, ${currentMoodMeta.previewSwatches[1]} 55%, ${currentMoodMeta.previewSwatches[2]} 100%)`,
              }}
            />
          </button>

          {/* Compact List icon button keeping all controls neatly on 1 row */}
          <button
            type="button"
            onClick={() => setRewindDrawerOpen(true)}
            aria-label="Open accessible gift list and 2026 Rewind"
            title="Gift list & Rewind"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/35 text-[#d7e5e0] hover:text-white hover:border-[#ebd399]/70 backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
          >
            <ListIcon size={13} />
          </button>
        </div>

        {/* Collapsible 5-mood Background & Tree Color selector tray */}
        {bgPickerOpen ? (
          <div
            role="group"
            aria-label="Choose wall background and tree color mood"
            className="mx-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-white/18 bg-black/45 px-2 py-1 backdrop-blur-lg shadow-lg yw-pop-in"
          >
            {WALL_ATMOSPHERE_LIST.map((moodItem) => {
              const selected = activeMood === moodItem.key;
              return (
                <button
                  key={moodItem.key}
                  type="button"
                  disabled={savingMood}
                  aria-pressed={selected}
                  onClick={() => void handleSelectMood(moodItem.key)}
                  className={[
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold yw-font-display transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                    selected
                      ? 'bg-[#ebd399] text-[#0c1a24] shadow-xs'
                      : 'text-[#dce8e4] hover:bg-white/12 hover:text-white',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full border border-white/55 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${moodItem.previewSwatches[0]} 0%, ${moodItem.previewSwatches[2]} 100%)`,
                    }}
                  />
                  <span>{moodItem.shortLabel}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {demoToast ? (
          <div className="text-left pt-1">
            <Alert
              variant="success"
              title="Demo gift hung!"
              onDismiss={() => setDemoToast(null)}
            >
              {demoToast}
            </Alert>
          </div>
        ) : null}

        {hasActiveFilter ? (
          <div className="flex items-center justify-center gap-2 pt-0.5">
            <span className="text-[0.72rem] text-[#ebd399]">
              Filtered view active ({filteredContributions.length} of {contributions.length})
            </span>
            <button
              type="button"
              onClick={() => setFilters(INITIAL_WALL_FILTERS)}
              className="text-[0.72rem] font-semibold text-[#f5f8f4] underline underline-offset-2"
            >
              Reset
            </button>
          </div>
        ) : null}
      </header>

      {/* Optional compact Surprise Reveal Banner */}
      {resolvedData.revealAt || wall.reveal_at ? (
        <div className="relative px-4 pt-1.5 z-20">
          <SurpriseRevealBanner
            recipientName={wall.recipient_display_name}
            revealAt={resolvedData.revealAt ?? wall.reveal_at}
            isRevealed={resolvedData.isRevealed}
            isCreator={resolvedData.isCreator}
            isRecipientRevealView={resolvedData.isRecipientRevealView}
            visibilityMode={wall.visibility_mode}
          />
        </div>
      ) : null}

      {/* Owner-only in-app support update notification (never fetched for friends/visitors) */}
      {resolvedData.isCreator && !isSample ? (
        <div className="relative px-4 pt-1.5 z-20">
          <SupportNotificationsBanner
            context="wall"
            currentWallSlug={wall.random_slug}
          />
        </div>
      ) : null}

      {/* Full-Bleed Seamless Center Scene Stage: 3D (default) or classic 2D */}
      <div className="relative z-10 flex-1 flex items-center justify-center w-full py-0.5">
        <div className="w-full max-w-[420px] mx-auto">
          {(() => {
            const emptyEyebrow = hasActiveFilter
              ? 'Filtered view'
              : resolvedData.isCreator && !isSample
                ? 'Waiting for friends'
                : undefined;
            const emptyTitle = hasActiveFilter
              ? 'No matching gifts'
              : resolvedData.isCreator && !isSample
                ? 'No gifts hanging yet'
                : undefined;
            const emptyDescription = hasActiveFilter
              ? 'Clear your filters to see all gifts on this wall.'
              : resolvedData.isCreator && !isSample
                ? 'Share your link with friends so they can hang free shining gifts, chocolates, and secret notes!'
                : undefined;
            const emptyAction = hasActiveFilter ? (
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={() => setFilters(INITIAL_WALL_FILTERS)}
              >
                Show all gifts
              </Button>
            ) : isSample ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setDemoModalOpen(true)}
              >
                Hang a free gift
              </Button>
            ) : resolvedData.isCreator ? (
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={() => setShareOpen(true)}
              >
                Share with friends
              </Button>
            ) : wall.is_accepting_contributions ? (
              <Link
                href={`/w/${wall.random_slug}/contribute`}
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                Hang the first gift
              </Link>
            ) : undefined;

            if (stageDimension === '3d') {
              return (
                <ThreeWallStage
                  layoutKey={sceneLayout}
                  topperKey={wall.topper_key ?? 'star'}
                  mood={activeMood}
                  seamless
                  replayKey={replayKey}
                  hideTopControls
                  recipientName={wall.recipient_display_name}
                  gifts={pageThreeGifts}
                  floorGifts={pageThreeFloorGifts}
                  selectedId={selectedGiftId}
                  totalPages={totalPages}
                  currentPage={safePage}
                  onPageChange={setStagePage}
                  onSelectGift={(giftId) => setSelectedGiftId(giftId)}
                  onWebGLUnavailable={handleWebGLUnavailable}
                  enableWheelZoom
                  className="w-full aspect-[3/4]"
                  emptyEyebrow={emptyEyebrow}
                  emptyTitle={emptyTitle}
                  emptyDescription={emptyDescription}
                  emptyAction={emptyAction}
                  hideEmptyOverlay={!hasActiveFilter}
                />
              );
            }

            return (
              <CuteWallStage
                layoutKey={sceneLayout}
                topperKey={wall.topper_key ?? 'star'}
                mood={activeMood}
                seamless
                replayKey={replayKey}
                recipientName={wall.recipient_display_name}
                contributions={filteredContributions}
                selectedId={selectedGiftId}
                page={safePage}
                onPageChange={setStagePage}
                onSelectGift={(gift) => setSelectedGiftId(gift.id)}
                emptyEyebrow={emptyEyebrow}
                emptyTitle={emptyTitle}
                emptyDescription={emptyDescription}
                emptyAction={emptyAction}
                hideEmptyOverlay={!hasActiveFilter}
              />
            );
          })()}
        </div>
      </div>

      {/* Clean DecoMyTree Floating Bottom Actions (fits neatly on 1 phone screen) */}
      <footer className="relative px-4 pt-1 pb-1 space-y-2 text-center z-20">
        {resolvedData.isCreator && !isSample ? (
          <>
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRightIcon size={17} />}
              onClick={() => setShareOpen(true)}
              className="yw-cta-breathe"
            >
              Share my wall
            </Button>

            <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-xs">
              <button
                type="button"
                onClick={() => setWallPhotoStoryOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-[#ebd399] underline underline-offset-4 hover:text-[#ffffff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] rounded"
              >
                <StoryCardIcon size={12} />
                <span>Insta Story</span>
              </button>
              <span aria-hidden="true" className="text-white/30">
                &middot;
              </span>
              <button
                type="button"
                onClick={() => setOwnerToolsOpen(true)}
                className="font-semibold text-[#f5f8f4] underline underline-offset-4 hover:text-[#ebd399] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] rounded"
              >
                Manage &amp; Poster
              </button>
              <span aria-hidden="true" className="text-white/30">
                &middot;
              </span>
              <button
                type="button"
                onClick={() => setRewindDrawerOpen(true)}
                className="inline-flex items-center gap-1 font-medium text-[#d2e0dc] hover:text-[#f5f8f4] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] rounded"
              >
                <span>Rewind &amp; List</span>
                <ChevronDownIcon size={13} />
              </button>
            </div>
          </>
        ) : (
          <>
            {isSample ? (
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                rightIcon={<ArrowRightIcon size={17} />}
                onClick={() => setDemoModalOpen(true)}
                className="yw-cta-breathe"
              >
                Hang a gift
              </Button>
            ) : wall.is_accepting_contributions ? (
              <Link
                href={`/w/${wall.random_slug}/contribute`}
                className={buttonClasses({
                  variant: 'primary',
                  size: 'lg',
                  fullWidth: true,
                  className: 'yw-cta-breathe',
                })}
              >
                <span>Hang a gift</span>
                <ArrowRightIcon size={17} />
              </Link>
            ) : (
              <p className="text-xs font-medium text-[#d2e0dc]">
                Submissions on this wall are currently closed.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-xs">
              <Link
                href="/create"
                className="font-semibold text-[#f5f8f4] underline underline-offset-4 hover:text-[#ebd399] transition-colors"
              >
                Create my {sceneLayout === 'wish_tree' ? 'tree' : sceneLayout === 'constellation' ? 'house' : 'wall'}
              </Link>
              {wall.visibility_mode === 'gifts_only' && !isSample ? (
                <>
                  <span aria-hidden="true" className="text-white/30">
                    &middot;
                  </span>
                  <Link
                    href={`/auth?next=${encodeURIComponent(`/w/${wall.random_slug}`)}`}
                    className="font-semibold text-[#ebd399] underline underline-offset-4 hover:text-[#f5f8f4] transition-colors"
                  >
                    Owner sign in
                  </Link>
                </>
              ) : null}
              {isSample ? (
                <>
                  <span aria-hidden="true" className="text-white/30">
                    &middot;
                  </span>
                  <button
                    type="button"
                    onClick={() => setWallPhotoStoryOpen(true)}
                    className="inline-flex items-center gap-1 font-semibold text-[#ebd399] underline underline-offset-4 hover:text-[#f5f8f4] transition-colors"
                  >
                    <StoryCardIcon size={12} />
                    <span>Story Card</span>
                  </button>
                </>
              ) : null}
              <span aria-hidden="true" className="text-white/30">
                &middot;
              </span>
              <button
                type="button"
                onClick={() => setRewindDrawerOpen(true)}
                className="inline-flex items-center gap-1 font-medium text-[#d2e0dc] hover:text-[#f5f8f4] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] rounded"
              >
                <span>Rewind &amp; List</span>
                <ChevronDownIcon size={13} />
              </button>
            </div>
          </>
        )}
      </footer>

      {/* Gift Unwrap / Frosted Dark-Pine Lock Modal */}
      <GiftUnwrapModal
        contribution={selectedContribution}
        recipientName={wall.recipient_display_name}
        slug={wall.random_slug}
        revealAt={resolvedData.revealAt ?? wall.reveal_at}
        isCreator={resolvedData.isCreator && !isSample}
        isSample={isSample}
        isAcceptingContributions={wall.is_accepting_contributions}
        currentIndex={selectedIndex}
        totalCount={filteredContributions.length}
        onClose={() => setSelectedGiftId(null)}
        onSelectPrev={() => {
          if (filteredContributions.length <= 1) return;
          const baseIdx = selectedIndex >= 0 ? selectedIndex : 0;
          const prevIdx =
            (baseIdx - 1 + filteredContributions.length) %
            filteredContributions.length;
          setSelectedGiftId(filteredContributions[prevIdx].id);
          setStagePage(Math.floor(prevIdx / GIFTS_PER_STAGE_PAGE));
        }}
        onSelectNext={() => {
          if (filteredContributions.length <= 1) return;
          const baseIdx = selectedIndex >= 0 ? selectedIndex : 0;
          const nextIdx = (baseIdx + 1) % filteredContributions.length;
          setSelectedGiftId(filteredContributions[nextIdx].id);
          setStagePage(Math.floor(nextIdx / GIFTS_PER_STAGE_PAGE));
        }}
        onOpenLightbox={handleOpenLightbox}
        onReport={setReportingContribution}
        onReplyStory={setReplyStoryContribution}
        onHangDemoGift={isSample ? () => setDemoModalOpen(true) : undefined}
        onToggleSenderSecret={
          resolvedData.isCreator && !isSample
            ? (contrib) => void handleToggleContributionSecret(contrib)
            : undefined
        }
        toggleSenderSecretBusy={toggleGiftSecretBusy}
      />

      <GiftReplyStoryModal
        open={Boolean(replyStoryContribution)}
        onClose={() => setReplyStoryContribution(null)}
        contribution={replyStoryContribution}
        recipientName={wall.recipient_display_name}
        slug={wall.random_slug}
        layoutKey={wall.layout_key}
        isSample={isSample}
      />

      {/* 2026 Rewind, Search/Filter, Tiny Plans & Accessible List Drawer */}
      <Modal
        open={rewindDrawerOpen}
        onClose={() => setRewindDrawerOpen(false)}
        title={`${MEMORY_YEAR} Rewind & Gift List`}
        description={`Browse ${wall.recipient_display_name}'s gifts month by month or read them in accessible list order.`}
        size="md"
        className={FROSTED_PINE_MODAL_CLASS}
        footer={
          <div className="flex items-center justify-between gap-2 w-full">
            {isSample ? (
              <Button
                type="button"
                variant="glass"
                size="sm"
                leftIcon={<PrintIcon size={14} />}
                onClick={() => {
                  setRewindDrawerOpen(false);
                  setSamplePosterOpen(true);
                }}
              >
                Keepsake Poster
              </Button>
            ) : effectiveIsOwner || wall.visibility_mode === 'link_can_view' ? (
              <Link
                href={`/w/${wall.random_slug}/poster`}
                className={buttonClasses({ variant: 'glass', size: 'sm' })}
              >
                <PrintIcon size={14} />
                <span>Keepsake Poster</span>
              </Link>
            ) : (
              <div />
            )}

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setRewindDrawerOpen(false)}
            >
              Back to scene
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {contributions.length > 0 ? (
            <>
              <RewindTimeline
                monthlyCounts={monthlyCounts}
                selectedMonth={filters.month}
                onSelectMonth={(month) => {
                  setFilters((prev) => ({ ...prev, month }));
                  setStagePage(0);
                }}
                totalCount={contributions.length}
              />

              <WallFilterBar
                filters={filters}
                onChange={(next) => {
                  setFilters(next);
                  setStagePage(0);
                }}
                totalCount={contributions.length}
                filteredCount={filteredContributions.length}
                allowContentFilter={hasAnyUnsealed}
              />
            </>
          ) : null}

          {hasAnyUnsealed ? (
            <TinyPlansPanel
              contributions={contributions}
              recipientName={wall.recipient_display_name}
            />
          ) : null}

          {filteredContributions.length > 0 ? (
            <AccessibleListView
              contributions={filteredContributions}
              recipientName={wall.recipient_display_name}
              onOpenLightbox={handleOpenLightbox}
              onReport={setReportingContribution}
              onSelectGift={(item) => {
                setRewindDrawerOpen(false);
                setSelectedGiftId(item.id);
              }}
            />
          ) : (
            <EmptyState
              eyebrow="No Matches"
              title="No gifts match these filters"
              description="Clear your month or keyword filter to see all hanging gifts."
              action={
                <Button
                  type="button"
                  variant="glass"
                  size="sm"
                  onClick={() => setFilters(INITIAL_WALL_FILTERS)}
                >
                  Reset filters
                </Button>
              }
            />
          )}
        </div>
      </Modal>

      {/* Owner Tools Sheet (only for authenticated wall owner on live walls) */}
      {resolvedData.isCreator && !isSample ? (
        <>
          <Modal
            open={ownerToolsOpen}
            onClose={() => {
              setOwnerToolsOpen(false);
              setOwnerActionFeedback(null);
            }}
            title="Manage Wall & Privacy"
            description={`Controls for ${wall.recipient_display_name}'s ${MEMORY_YEAR} wall.`}
            size="sm"
            className={FROSTED_PINE_MODAL_CLASS}
          >
            <div className="space-y-4">
              {/* Instant 1-Tap Wall Privacy Switcher */}
              <div className="space-y-2 rounded-[20px] border border-white/15 bg-black/25 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e4ca90]">
                    Wall visibility
                  </p>
                  <Badge variant="scheduled" size="sm" showDefaultIcon={false}>
                    {wall.visibility_mode === 'gifts_only'
                      ? 'Secret notes ON'
                      : wall.visibility_mode === 'link_can_view'
                        ? 'Open to everyone'
                        : wall.visibility_mode === 'creator_only'
                          ? 'Hidden (Only you)'
                          : 'Surprise reveal'}
                  </Badge>
                </div>

                {ownerActionFeedback ? (
                  <Alert
                    variant={ownerActionFeedback.kind}
                    onDismiss={() => setOwnerActionFeedback(null)}
                  >
                    {ownerActionFeedback.message}
                  </Alert>
                ) : null}

                <div className="space-y-1.5" role="group" aria-label="Change who can read notes on this wall">
                  {(
                    [
                      {
                        mode: 'gifts_only' as VisibilityMode,
                        title: 'Secret notes ON (Hide from friends)',
                        desc: 'Friends see hanging gifts, only you read the notes inside.',
                        Icon: LockIcon,
                      },
                      {
                        mode: 'link_can_view' as VisibilityMode,
                        title: 'Open wall (Everyone can read)',
                        desc: 'Anyone with the link can open and read every published note.',
                        Icon: UnlockIcon,
                      },
                      {
                        mode: 'creator_only' as VisibilityMode,
                        title: 'Hide whole wall (Only me)',
                        desc: 'Completely hidden from guests until you open it again.',
                        Icon: EyeOffIcon,
                      },
                    ] as const
                  ).map(({ mode, title: optTitle, desc, Icon }) => {
                    const active = wall.visibility_mode === mode;
                    const busy = ownerPrivacyBusy === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        disabled={ownerPrivacyBusy !== null}
                        onClick={() => void handleQuickVisibilityChange(mode)}
                        className={[
                          'w-full rounded-[16px] border px-3 py-2.5 text-left transition-all',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                          active
                            ? 'border-[#e4ca90] bg-[#d2b579]/18 text-[#f5f8f4]'
                            : 'border-white/12 bg-white/[0.04] text-[#c2d4cd] hover:border-white/30 hover:bg-white/[0.08]',
                        ].join(' ')}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={[
                              'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                              active
                                ? 'border-[#e4ca90]/70 bg-[#d2b579]/25 text-[#f3dfb1]'
                                : 'border-white/15 bg-white/10 text-[#c2d4cd]',
                            ].join(' ')}
                          >
                            {active ? <CheckIcon size={13} /> : <Icon size={13} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="yw-font-display text-xs font-semibold text-[#f5f8f4] leading-snug">
                              {busy ? 'Saving...' : optTitle}
                            </p>
                            <p className="text-[11px] leading-relaxed text-[#c2d4cd]">
                              {desc}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Quick 1-tap toggle: Hide sender names from visitors ("Secret") while creator sees real names */}
                <button
                  type="button"
                  aria-pressed={Boolean(wall.hide_sender_names_from_visitors)}
                  disabled={hideNamesBusy}
                  onClick={() => void handleQuickHideNamesToggle()}
                  className={[
                    'mt-2 w-full rounded-[16px] border px-3 py-2.5 text-left transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                    wall.hide_sender_names_from_visitors
                      ? 'border-[#e4ca90] bg-[#d2b579]/18 text-[#f5f8f4]'
                      : 'border-white/12 bg-white/[0.04] text-[#c2d4cd] hover:border-white/30 hover:bg-white/[0.08]',
                  ].join(' ')}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={[
                        'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                        wall.hide_sender_names_from_visitors
                          ? 'border-[#e4ca90]/70 bg-[#d2b579]/25 text-[#f3dfb1]'
                          : 'border-white/15 bg-white/10 text-[#c2d4cd]',
                      ].join(' ')}
                    >
                      {wall.hide_sender_names_from_visitors ? (
                        <CheckIcon size={13} />
                      ) : (
                        <EyeOffIcon size={13} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="yw-font-display text-xs font-semibold text-[#f5f8f4] leading-snug">
                        {hideNamesBusy
                          ? 'Saving...'
                          : wall.hide_sender_names_from_visitors
                            ? 'Hide sender names: ON (Friends see "Secret")'
                            : 'Hide sender names from other visitors'}
                      </p>
                      <p className="text-[11px] leading-relaxed text-[#c2d4cd]">
                        Friends see gifts labeled &quot;Secret&quot; — only you (the wall creator) see who sent each gift.
                      </p>
                    </div>
                  </div>
                </button>
              </div>

              <div className="space-y-2">
                <Link
                  href={`/w/${wall.random_slug}/manage`}
                  onClick={() => setOwnerToolsOpen(false)}
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'md',
                    fullWidth: true,
                  })}
                >
                  <SlidersIcon size={16} />
                  <span>Full Settings &amp; Moderation</span>
                </Link>

                <Link
                  href={`/w/${wall.random_slug}/poster`}
                  onClick={() => setOwnerToolsOpen(false)}
                  className={buttonClasses({
                    variant: 'glass',
                    size: 'md',
                    fullWidth: true,
                  })}
                >
                  <PrintIcon size={16} />
                  <span>Keepsake Poster &amp; SVG</span>
                </Link>

                <Button
                  type="button"
                  variant="gold"
                  size="md"
                  fullWidth
                  leftIcon={<StoryCardIcon size={16} />}
                  onClick={() => {
                    setOwnerToolsOpen(false);
                    setWallPhotoStoryOpen(true);
                  }}
                >
                  {contributions.length > 0
                    ? `Share Wall Photo (${contributions.length} ${
                        contributions.length === 1 ? 'gift' : 'gifts'
                      })`
                    : 'Share Wall Photo on Insta'}
                </Button>

                <Button
                  type="button"
                  variant="glass"
                  size="md"
                  fullWidth
                  leftIcon={<ShareIcon size={16} />}
                  onClick={() => {
                    setOwnerToolsOpen(false);
                    setShareOpen(true);
                  }}
                >
                  Share Link &amp; QR Code
                </Button>

                <Button
                  type="button"
                  variant="glass"
                  size="md"
                  fullWidth
                  leftIcon={<SparkIcon size={16} />}
                  onClick={() => {
                    setOwnerToolsOpen(false);
                    if (filteredContributions.length > 0) {
                      setSelectedGiftId(filteredContributions[0].id);
                    } else {
                      setRewindDrawerOpen(true);
                    }
                  }}
                >
                  Unwrap Gifts
                </Button>

                <Link
                  href={`/w/${wall.random_slug}/contribute`}
                  onClick={() => setOwnerToolsOpen(false)}
                  className={buttonClasses({
                    variant: 'ghost',
                    size: 'md',
                    fullWidth: true,
                  })}
                >
                  <AddIcon size={16} />
                  <span>Hang a Gift Myself</span>
                </Link>
              </div>

              {/* Direct Delete Wall option inside Manage */}
              <div className="border-t border-white/15 pt-3">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  fullWidth
                  leftIcon={<DeleteIcon size={15} />}
                  onClick={() => {
                    setOwnerToolsOpen(false);
                    setDeleteConfirmText('');
                    setDeleteError(null);
                    setDeleteModalOpen(true);
                  }}
                >
                  Delete this wall permanently
                </Button>
              </div>
            </div>
          </Modal>

          <Modal
            open={deleteModalOpen}
            onClose={() => {
              if (!deletingWall) setDeleteModalOpen(false);
            }}
            title={`Delete ${wall.recipient_display_name}'s wall?`}
            description="This permanently removes the wall, every gift note, and all uploaded photos."
            size="sm"
            className={FROSTED_PINE_MODAL_CLASS}
            footer={
              <>
                <Button
                  type="button"
                  variant="glass"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deletingWall}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={
                    deleteConfirmText.trim().toLowerCase() !==
                    wall.recipient_display_name.trim().toLowerCase()
                  }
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
                    This action cannot be undone. Every note and photo on this wall will be permanently deleted.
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
        </>
      ) : null}

      {/* Photo Lightbox, Report, Share, Demo Gift, and Sample Poster Modals */}
      <PhotoLightbox
        state={lightboxState}
        onClose={() => setLightboxState(null)}
        onNavigate={(nextIndex) =>
          setLightboxState((prev) => (prev ? { ...prev, index: nextIndex } : null))
        }
      />

      <ReportContributionModal
        slug={wall.random_slug}
        contribution={reportingContribution}
        isSample={isSample}
        onClose={() => setReportingContribution(null)}
      />

      <WallPhotoStoryModal
        open={wallPhotoStoryOpen}
        onClose={() => setWallPhotoStoryOpen(false)}
        recipientName={wall.recipient_display_name}
        slug={wall.random_slug}
        layoutKey={sceneLayout}
        topperKey={wall.topper_key ?? 'star'}
        contributions={contributions}
        initialPage={safePage}
        isSample={isSample}
        snapshot3DDataUrl={captured3DSnapshot?.dataUrl ?? null}
        snapshot3DLayout={captured3DSnapshot?.layout}
        mood={activeMood}
        onRequest3DScene={webglFailed ? undefined : handleRequest3DSceneForStory}
      />

      <NewYearFireworksOverlay burstKey={fireworksBurstKey} />

      <NewYear2027Modal
        open={newYearOpen}
        onClose={() => setNewYearOpen(false)}
        slug={wall.random_slug}
        recipientName={wall.recipient_display_name}
        layoutKey={sceneLayout}
        giftCount={contributions.length}
        revealAt={activeRevealAt}
        isCreator={resolvedData.isCreator && !isSample}
        isSample={isSample}
        onTriggerFireworks={() => setFireworksBurstKey((prev) => prev + 1)}
        onLockForNewYear={
          resolvedData.isCreator && !isSample ? handleLockForNewYear : undefined
        }
      />

      {!isSample ? (
        <ShareWallModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          wall={wall}
          giftCount={contributions.length}
          snapshot3DDataUrl={captured3DSnapshot?.dataUrl ?? null}
          onOpenWallPhotoStory={() => {
            setShareOpen(false);
            setWallPhotoStoryOpen(true);
          }}
          onOpenNewYear2027={() => {
            setShareOpen(false);
            setFireworksBurstKey((prev) => prev + 1);
            setNewYearOpen(true);
          }}
        />
      ) : (
        <>
          <DemoGiftModal
            open={demoModalOpen}
            recipientName={wall.recipient_display_name}
            wallId={wall.id}
            layoutKey={sceneLayout}
            onClose={() => setDemoModalOpen(false)}
            onAddGift={(newGift) => {
              setDemoGifts((prev) => [newGift, ...prev]);
              setStagePage(0);
              setSampleMode('owner');
              const placedCopy = isFloorGiftVariant(newGift.ornament_variant)
                ? `Your wrapped gift box is now placed under ${getSceneStageTitle(wall.recipient_display_name, sceneLayout)}! Tap it to unwrap on your chosen stationery paper, or create your own wall to save for real.`
                : `Your free shining gift is now hanging on ${getSceneStageTitle(wall.recipient_display_name, sceneLayout)}! Tap it to unwrap on your chosen stationery paper, or create your own wall to save for real.`;
              setDemoToast(placedCopy);
            }}
          />

          <Modal
            open={samplePosterOpen}
            onClose={() => setSamplePosterOpen(false)}
            title="Keepsake Poster Preview"
            description="See how any Yearwoven wall becomes a printable keepsake or vector SVG."
            size="xl"
          >
            <KeepsakePosterView
              wall={wall}
              contributions={rawContributions}
              isSample
              hideBackLink
            />
          </Modal>
        </>
      )}
    </div>
  );
}
