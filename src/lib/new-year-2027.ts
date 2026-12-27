import { getSceneShareLabel, WISH_YEAR } from '@/config/brand';
import type { LayoutKey } from '@/types/yearwoven';
import { getCountdownParts, type CountdownParts } from '@/components/wall/wall-utils';

export const NEW_YEAR_2027_LOCAL_INPUT = `${WISH_YEAR}-01-01T00:00`;
export const NEW_YEAR_2027_ART_PATH = '/assets/story/cute-newyear-2027.webp';

/**
 * Returns local midnight on Jan 1, 2027 in ISO format so every user sees
 * the New Year countdown in their own local timezone.
 */
export function getLocalNewYear2027Iso(): string {
  const localMidnight = new Date(WISH_YEAR, 0, 1, 0, 0, 0, 0);
  return localMidnight.toISOString();
}

export interface EffectiveNewYearTarget {
  targetIso: string;
  source: 'reveal_at' | 'new_year_2027';
  countdown: CountdownParts;
  isMidnightReached: boolean;
}

/**
 * Resolves the active countdown target: prefers the wall's custom future reveal_at
 * if configured, otherwise counts down to local Jan 1, 2027 12:00 AM.
 */
export function getEffectiveNewYearTarget(
  revealAt: string | null | undefined,
  nowMs: number | null
): EffectiveNewYearTarget {
  const trimmedReveal = revealAt?.trim() ?? '';
  const revealMs = trimmedReveal ? Date.parse(trimmedReveal) : Number.NaN;

  if (trimmedReveal && Number.isFinite(revealMs)) {
    const countdown = getCountdownParts(trimmedReveal, nowMs);
    return {
      targetIso: trimmedReveal,
      source: 'reveal_at',
      countdown,
      isMidnightReached: nowMs !== null && countdown.isPast,
    };
  }

  const targetIso = getLocalNewYear2027Iso();
  const countdown = getCountdownParts(targetIso, nowMs);
  return {
    targetIso,
    source: 'new_year_2027',
    countdown,
    isMidnightReached: nowMs !== null && countdown.isPast,
  };
}

/**
 * Ultra-short, zero-clutter pill label shown on the wall header.
 */
export function formatCompactNewYearPill(
  countdown: CountdownParts,
  ready: boolean,
  isMidnightReached: boolean
): string {
  if (!ready) {
    return `${WISH_YEAR}`;
  }
  if (isMidnightReached || countdown.isPast) {
    return `Happy ${WISH_YEAR}!`;
  }
  if (countdown.days > 0) {
    return `${WISH_YEAR} · ${countdown.days}d ${countdown.hours}h`;
  }
  if (countdown.hours > 0) {
    return `${WISH_YEAR} · ${countdown.hours}h ${countdown.minutes}m`;
  }
  const mm = String(countdown.minutes).padStart(2, '0');
  const ss = String(countdown.seconds).padStart(2, '0');
  return `${WISH_YEAR} · ${mm}:${ss}`;
}

export function getNewYearCardHeadline(
  recipientName: string,
  isMidnightReached: boolean
): string {
  const safeName = recipientName.trim();
  if (isMidnightReached) {
    return safeName
      ? `Happy ${WISH_YEAR}, ${safeName}!`
      : `Happy New Year ${WISH_YEAR}!`;
  }
  return safeName
    ? `Wish ${safeName} a Happy ${WISH_YEAR}!`
    : `Wish me a Happy ${WISH_YEAR}!`;
}

export function buildNewYearInviteCopy(
  recipientName: string,
  wallUrl: string,
  layoutKey?: LayoutKey,
  isMidnightReached = false
): string {
  const safeName = recipientName.trim() || 'me';
  const scene = getSceneShareLabel(layoutKey);
  const cleanUrl = wallUrl.trim();
  if (isMidnightReached) {
    return `Happy New Year ${WISH_YEAR}! Hang a free ${WISH_YEAR} wish on ${safeName}'s ${scene}: ${cleanUrl}`;
  }
  return `Count down to ${WISH_YEAR} with me! Hang a free secret New Year wish on ${safeName}'s ${scene} before midnight: ${cleanUrl}`;
}
