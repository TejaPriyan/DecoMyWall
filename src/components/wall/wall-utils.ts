import {
  getMonthMeta,
  getOrnamentMeta,
  MEMORY_YEAR,
} from '@/config/brand';
import type {
  ConfigHealthResponse,
  PublicContributionDTO,
  PublicWallDTO,
} from '@/types/yearwoven';

export type ContentFilterType =
  | 'all'
  | 'memory'
  | 'wish'
  | 'photo'
  | 'plan'
  | 'open_when';

export interface WallFilterState {
  month: number | 'all';
  contentType: ContentFilterType;
  search: string;
}

export const INITIAL_WALL_FILTERS: WallFilterState = {
  month: 'all',
  contentType: 'all',
  search: '',
};

export function getContributorLabel(
  contribution: Pick<PublicContributionDTO, 'display_name' | 'is_anonymous'>
): string {
  const trimmed = contribution.display_name?.trim();
  const isMaskedPlaceholder =
    !trimmed ||
    trimmed.toLowerCase() === 'secret' ||
    trimmed.toLowerCase() === 'secret friend';
  if (contribution.is_anonymous && isMaskedPlaceholder) {
    return 'Secret friend';
  }
  return trimmed ? trimmed : `A friend from ${MEMORY_YEAR}`;
}

export function getShortSenderTag(
  contribution: Pick<PublicContributionDTO, 'display_name' | 'is_anonymous'>
): string {
  const trimmed = contribution.display_name?.trim();
  const isMaskedPlaceholder =
    !trimmed ||
    trimmed.toLowerCase() === 'secret' ||
    trimmed.toLowerCase() === 'secret friend';
  if (contribution.is_anonymous && isMaskedPlaceholder) {
    return 'Secret';
  }
  if (!trimmed) return 'Friend';
  return trimmed.length > 14 ? `${trimmed.slice(0, 13).trimEnd()}...` : trimmed;
}

export function getWallDisplayTitle(
  wall: Pick<PublicWallDTO, 'title' | 'recipient_display_name'>
): string {
  const trimmed = wall.title?.trim();
  if (trimmed) return trimmed;
  return `${wall.recipient_display_name}'s ${MEMORY_YEAR}`;
}

export function formatDisplayDate(
  isoDate: string | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(
    'en-US',
    options ?? {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }
  ).format(date);
}

export function formatDisplayDateTime(isoDate: string | null | undefined): string {
  return formatDisplayDate(isoDate, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export interface LiveConfigCheckResult {
  configured: boolean;
  missingEnv?: string[];
}

export async function checkLiveStorageConfigured(): Promise<LiveConfigCheckResult> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) return { configured: true };
    const health = (await res.json().catch(() => ({}))) as Partial<ConfigHealthResponse>;
    if (
      health.supabaseConfigured === false ||
      health.supabaseAdminConfigured === false
    ) {
      return {
        configured: false,
        missingEnv: Array.isArray(health.missingEnv) ? health.missingEnv : undefined,
      };
    }
  } catch {
    // Fall through to live endpoint call on unexpected health check failure
  }
  return { configured: true };
}

export const FROSTED_PINE_MODAL_CLASS =
  'yw-pine-modal [--yw-surface-elevated:rgba(15,43,39,0.97)] backdrop-blur-xl';

export function parseDatetimeLocalToIso(
  raw: string
): { ok: true; iso: string | null } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, iso: null };
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: 'Please enter a valid date and time.' };
  }
  return { ok: true, iso: parsed.toISOString() };
}

export interface CountdownParts {
  isPast: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  summary: string;
}

export function getCountdownParts(
  targetIso: string | null | undefined,
  nowMs: number | null
): CountdownParts {
  if (!targetIso) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      summary: 'Unlocked',
    };
  }

  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      summary: 'Unlocked',
    };
  }

  if (nowMs === null) {
    return {
      isPast: false,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      summary: 'Loading countdown',
    };
  }

  if (targetMs <= nowMs) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      summary: 'Unlocked',
    };
  }

  const totalSeconds = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  if (hours > 0 || days > 0) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
  if (days === 0) parts.push(`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`);

  return {
    isPast: false,
    days,
    hours,
    minutes,
    seconds,
    summary: parts.join(', '),
  };
}

export function getMonthLabelForContribution(
  contribution: Pick<PublicContributionDTO, 'memory_month' | 'memory_date_label'>
): string | null {
  const dateLabel = contribution.memory_date_label?.trim();
  const monthMeta = getMonthMeta(contribution.memory_month);

  if (dateLabel && monthMeta) {
    const lowerDate = dateLabel.toLowerCase();
    if (
      lowerDate.includes(monthMeta.label.toLowerCase()) ||
      lowerDate.includes(monthMeta.short.toLowerCase())
    ) {
      return `${dateLabel}, ${MEMORY_YEAR}`;
    }
    return `${monthMeta.short} ${MEMORY_YEAR} - ${dateLabel}`;
  }

  if (monthMeta) {
    return monthMeta.yearLabel;
  }

  if (dateLabel) {
    return dateLabel;
  }

  return null;
}

export function matchesWallFilters(
  contribution: PublicContributionDTO,
  filters: WallFilterState
): boolean {
  if (filters.month !== 'all' && contribution.memory_month !== filters.month) {
    return false;
  }

  // If the gift is sealed, allow content-type 'all' (and skip matching hidden fields for specific content filters)
  if (contribution.is_sealed) {
    if (filters.contentType !== 'all') {
      return false;
    }
  } else {
    switch (filters.contentType) {
      case 'memory':
        if (!contribution.memory_text?.trim()) return false;
        break;
      case 'wish':
        if (!contribution.wish_text?.trim()) return false;
        break;
      case 'photo':
        if (!contribution.media || contribution.media.length === 0) return false;
        break;
      case 'plan':
        if (!contribution.shared_plan_text?.trim()) return false;
        break;
      case 'open_when':
        if (!contribution.open_when_prompt?.trim() && !contribution.open_when_text?.trim()) {
          return false;
        }
        break;
      case 'all':
      default:
        break;
    }
  }

  const query = filters.search.trim().toLowerCase();
  if (query) {
    const monthMeta = getMonthMeta(contribution.memory_month);
    const ornamentMeta = getOrnamentMeta(contribution.ornament_variant);
    const searchableParts = [
      contribution.is_anonymous ? 'secret friend anonymous' : contribution.display_name ?? '',
      ornamentMeta.label,
      contribution.memory_date_label ?? '',
      monthMeta?.label ?? '',
      monthMeta?.short ?? '',
      ...(contribution.is_sealed
        ? []
        : [
            contribution.memory_text ?? '',
            contribution.wish_text ?? '',
            contribution.shared_plan_text ?? '',
            contribution.open_when_prompt ?? '',
            contribution.is_open_when_locked ? '' : contribution.open_when_text ?? '',
            ...(contribution.media?.map((m) => m.alt_text) ?? []),
          ]),
    ];

    const haystack = searchableParts.join(' ').toLowerCase();
    if (!haystack.includes(query)) {
      return false;
    }
  }

  return true;
}

export function getContributionExcerpt(
  contribution: PublicContributionDTO,
  maxLength = 120
): string {
  if (contribution.is_sealed) {
    const charm = getOrnamentMeta(contribution.ornament_variant).label;
    return `Wrapped ${charm} waiting for the wall owner to unwrap.`;
  }

  const source =
    contribution.memory_text?.trim() ||
    contribution.wish_text?.trim() ||
    contribution.shared_plan_text?.trim() ||
    contribution.open_when_prompt?.trim() ||
    'Shared keepsake note';

  if (source.length <= maxLength) return source;
  return `${source.slice(0, maxLength - 1).trimEnd()}...`;
}

export function buildWallAbsoluteUrl(path: string, origin?: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (origin !== undefined) {
    const cleanOrigin = origin.replace(/\/+$/, '');
    if (cleanOrigin) {
      return `${cleanOrigin}${normalizedPath}`;
    }
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') ?? '';
    return siteUrl ? `${siteUrl}${normalizedPath}` : normalizedPath;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${normalizedPath}`;
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') ?? '';
  return siteUrl ? `${siteUrl}${normalizedPath}` : normalizedPath;
}

export function computeMonthlyCounts(
  contributions: PublicContributionDTO[]
): Record<number, number> {
  const counts: Record<number, number> = {};
  for (let month = 1; month <= 12; month += 1) {
    counts[month] = 0;
  }
  for (const item of contributions) {
    if (item.memory_month && item.memory_month >= 1 && item.memory_month <= 12) {
      counts[item.memory_month] = (counts[item.memory_month] ?? 0) + 1;
    }
  }
  return counts;
}
