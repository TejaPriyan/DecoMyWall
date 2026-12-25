import fs from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import sharp from "sharp";
import { BRAND_MOTTO, BRAND_NAME, MEMORY_YEAR, WISH_YEAR } from "@/config/brand";
import { hashToken } from "@/lib/security/tokens";
import { getSiteUrl } from "@/lib/seo/metadata";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import type { LayoutKey, VisibilityMode, WallStatus } from "@/types/yearwoven";

export type WallShareMode = "wall" | "contribute" | "reveal";
export type StoryStyleKey = "prompt" | "counter" | "countdown";

export interface WallSharePreview {
  recipientName: string | null;
  layoutKey: LayoutKey;
  isOpaque: boolean;
}

export interface WallStoryPreview extends WallSharePreview {
  slug: string | null;
  giftCount: number;
  revealAt: string | null;
}

export interface WallStoryCopy {
  eyebrow: string;
  headline: string;
  subline: string;
  stickerTitle: string;
  stickerHint: string;
  sceneName: string;
  layoutKey: LayoutKey;
  isOpaque: boolean;
}

export interface WallShareCopyInput {
  recipientDisplayName?: string | null;
  layoutKey: LayoutKey;
  mode: WallShareMode;
  isOpaque?: boolean;
}

export interface WallShareCopy {
  title: string;
  description: string;
  sceneName: string;
  layoutKey: LayoutKey;
  isOpaque: boolean;
}

interface MinimalWallPreviewRow {
  recipient_display_name: string | null;
  layout_key: string | null;
  status: WallStatus | string | null;
  visibility_mode: VisibilityMode | string | null;
}

const OPAQUE_PREVIEW: WallSharePreview = {
  recipientName: null,
  layoutKey: "wish_tree",
  isOpaque: true,
};

const SCENE_ASSET_FILES: Record<LayoutKey, string> = {
  wish_tree: "wish-tree-3d.png",
  memory_wall: "cozy-wall-3d.png",
  constellation: "cozy-house-3d.png",
};

const OG_SCENE_ASSET_FILES: Record<LayoutKey, string> = {
  wish_tree: "og-wish-tree.png",
  memory_wall: "og-cozy-wall.png",
  constellation: "og-gift-house.png",
};

const OG_SCENE_SIZES: Record<LayoutKey, { width: number; height: number }> = {
  wish_tree: { width: 515, height: 560 },
  memory_wall: { width: 540, height: 469 },
  constellation: { width: 530, height: 513 },
};

const sceneDataUrlCache = new Map<string, string>();
const ogSceneDataUrlCache = new Map<LayoutKey, string>();
const ogImageBufferCache = new Map<string, Uint8Array>();
const ogImageInFlight = new Map<string, Promise<Uint8Array>>();
const wallPreviewCache = new Map<
  string,
  { value: WallSharePreview; expiresAt: number }
>();

const WALL_PREVIEW_CACHE_TTL_MS = 5 * 60 * 1000;
const WALL_PREVIEW_CACHE_MAX = 500;
const OG_CACHE_CONTROL =
  "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=31536000";
const OG_CDN_CACHE_CONTROL =
  "public, s-maxage=2592000, stale-while-revalidate=31536000";
const STORY_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
const STORY_CDN_CACHE_CONTROL =
  "public, s-maxage=86400, stale-while-revalidate=604800";

let ogFontsCache:
  | Array<{
      name: string;
      data: ArrayBuffer;
      weight: 500 | 600 | 700;
      style: "normal";
    }>
  | null = null;

function buildPngResponse(
  bytes: Uint8Array,
  cacheControl: string,
  cdnCacheControl: string,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": cacheControl,
      "CDN-Cache-Control": cdnCacheControl,
      "Vercel-CDN-Cache-Control": cdnCacheControl,
      ...extraHeaders,
    },
  });
}

function normalizeLayoutKey(value: unknown): LayoutKey {
  if (value === "memory_wall" || value === "constellation" || value === "wish_tree") {
    return value;
  }
  return "wish_tree";
}

function sanitizeRecipientName(value: string | null | undefined): string {
  const normalized = (value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return "Friend";
  }

  return normalized.slice(0, 60);
}

function toSharePreviewFromWallRow(
  row: MinimalWallPreviewRow | null | undefined
): WallSharePreview {
  if (!row || row.status !== "active" || row.visibility_mode === "creator_only") {
    return { ...OPAQUE_PREVIEW };
  }

  return {
    recipientName: row.recipient_display_name ?? null,
    layoutKey: normalizeLayoutKey(row.layout_key),
    isOpaque: false,
  };
}

async function getSceneDataUrl(
  layoutKey: LayoutKey,
  width = 336,
  height = 448
): Promise<string | null> {
  const normalized = normalizeLayoutKey(layoutKey);
  const cacheKey = `${normalized}:${width}x${height}`;
  const cached = sceneDataUrlCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const filePath = path.join(
    process.cwd(),
    "public",
    "assets",
    "cute",
    SCENE_ASSET_FILES[normalized]
  );

  try {
    const rawBytes = fs.readFileSync(filePath);
    try {
      const resizedJpeg = await sharp(rawBytes)
        .resize(width, height, { fit: "cover" })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer();
      const dataUrl = `data:image/jpeg;base64,${resizedJpeg.toString("base64")}`;
      sceneDataUrlCache.set(cacheKey, dataUrl);
      return dataUrl;
    } catch {
      const dataUrl = `data:image/png;base64,${rawBytes.toString("base64")}`;
      sceneDataUrlCache.set(cacheKey, dataUrl);
      return dataUrl;
    }
  } catch {
    return null;
  }
}

async function getOgSceneDataUrl(layoutKey: LayoutKey): Promise<string | null> {
  const normalized = normalizeLayoutKey(layoutKey);
  const cached = ogSceneDataUrlCache.get(normalized);
  if (cached) {
    return cached;
  }

  const filePath = path.join(
    process.cwd(),
    "public",
    "assets",
    "cute",
    OG_SCENE_ASSET_FILES[normalized]
  );

  try {
    const bytes = fs.readFileSync(filePath);
    const dataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    ogSceneDataUrlCache.set(normalized, dataUrl);
    return dataUrl;
  } catch {
    return getSceneDataUrl(normalized);
  }
}

function getOgDisplayDomain(): string | null {
  const siteUrl = getSiteUrl();
  const host = siteUrl.replace(/^https?:\/\//, "").replace(/\/.*$/, "").trim();
  if (!host || /^localhost(?::|$)/i.test(host) || /^127\.0\.0\.1(?::|$)/.test(host)) {
    return null;
  }
  return host;
}

function getFredokaOgFonts() {
  if (ogFontsCache) {
    return ogFontsCache;
  }

  const weights: Array<{ weight: 500 | 600 | 700; file: string }> = [
    { weight: 500, file: "fredoka-latin-500-normal.woff" },
    { weight: 600, file: "fredoka-latin-600-normal.woff" },
    { weight: 700, file: "fredoka-latin-700-normal.woff" },
  ];

  const loaded: Array<{
    name: string;
    data: ArrayBuffer;
    weight: 500 | 600 | 700;
    style: "normal";
  }> = [];

  for (const entry of weights) {
    try {
      const fontPath = path.join(
        process.cwd(),
        "node_modules",
        "@fontsource",
        "fredoka",
        "files",
        entry.file
      );
      const buffer = fs.readFileSync(fontPath);
      const arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength
      ) as ArrayBuffer;
      loaded.push({
        name: "Fredoka",
        data: arrayBuffer,
        weight: entry.weight,
        style: "normal",
      });
    } catch {
      // Fall back gracefully if font file is unavailable.
    }
  }

  ogFontsCache = loaded;
  return loaded;
}

/**
 * Returns the concise human scene name used in share titles and social previews.
 */
export function getSceneShareWord(layoutKey: LayoutKey): string {
  switch (layoutKey) {
    case "memory_wall":
      return "Cozy Wall";
    case "constellation":
      return "Gift House";
    case "wish_tree":
    default:
      return "Wish Tree";
  }
}

/**
 * Builds privacy-preserving share title and description copy for wall, contribute, and reveal routes.
 */
export function buildWallShareCopy(input: WallShareCopyInput): WallShareCopy {
  if (input.isOpaque) {
    return {
      title: `${BRAND_MOTTO} — Private ${MEMORY_YEAR} Keepsake`,
      description: `Open this ${BRAND_NAME} keepsake link.`,
      sceneName: "Wish Tree",
      layoutKey: "wish_tree",
      isOpaque: true,
    };
  }

  const layoutKey = normalizeLayoutKey(input.layoutKey);
  const sceneName = getSceneShareWord(layoutKey);
  const safeName = sanitizeRecipientName(input.recipientDisplayName);

  if (input.mode === "reveal") {
    return {
      title: `For ${safeName}: Open your ${MEMORY_YEAR} ${sceneName} Surprise Reveal!`,
      description: `Friends left shining gifts, ${MEMORY_YEAR} memories, and secret ${WISH_YEAR} wishes on your ${sceneName}. Tap to unwrap!`,
      sceneName,
      layoutKey,
      isOpaque: false,
    };
  }

  return {
    title: `Deco ${safeName}'s ${sceneName} — Wish me a New Year!`,
    description: `Deco my wall and wish ${safeName} a New Year! Tap to hang free shining gifts, photos, and secret ${WISH_YEAR} wishes on this ${sceneName}.`,
    sceneName,
    layoutKey,
    isOpaque: false,
  };
}

/**
 * Looks up minimal public preview fields (recipient name + scene layout) for a wall slug.
 * Never fetches messages, wishes, photos, emails, PINs, or creator IDs.
 */
export async function getWallSharePreviewBySlug(
  slug: string
): Promise<WallSharePreview> {
  const trimmedSlug = slug.trim();
  if (!trimmedSlug || trimmedSlug.length < 16 || trimmedSlug.length > 128) {
    return { ...OPAQUE_PREVIEW };
  }

  if (!isAdminConfigured()) {
    return { ...OPAQUE_PREVIEW };
  }

  const now = Date.now();
  const cachedPreview = wallPreviewCache.get(trimmedSlug);
  if (cachedPreview && cachedPreview.expiresAt > now) {
    return cachedPreview.value;
  }

  try {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return { ...OPAQUE_PREVIEW };
    }

    const { data, error } = await admin
      .from("walls")
      .select("recipient_display_name, layout_key, status, visibility_mode")
      .eq("random_slug", trimmedSlug)
      .maybeSingle();

    if (error || !data) {
      return { ...OPAQUE_PREVIEW };
    }

    const preview = toSharePreviewFromWallRow(data as MinimalWallPreviewRow);
    if (wallPreviewCache.size >= WALL_PREVIEW_CACHE_MAX) {
      const oldestKey = wallPreviewCache.keys().next().value;
      if (oldestKey) wallPreviewCache.delete(oldestKey);
    }
    wallPreviewCache.set(trimmedSlug, {
      value: preview,
      expiresAt: now + WALL_PREVIEW_CACHE_TTL_MS,
    });
    return preview;
  } catch {
    return { ...OPAQUE_PREVIEW };
  }
}

export function normalizeStoryStyle(value: string | null | undefined): StoryStyleKey {
  if (value === "counter" || value === "countdown" || value === "prompt") {
    return value;
  }
  return "prompt";
}

function formatShortStoryRevealDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

export function buildWallStoryCopy(input: {
  recipientDisplayName?: string | null;
  layoutKey: LayoutKey;
  style?: StoryStyleKey;
  giftCount?: number;
  revealAt?: string | null;
  isOpaque?: boolean;
}): WallStoryCopy {
  const style = normalizeStoryStyle(input.style);

  if (input.isOpaque) {
    return {
      eyebrow: `${BRAND_MOTTO.toUpperCase()} · ${MEMORY_YEAR} -> ${WISH_YEAR}`,
      headline: `Deco my ${MEMORY_YEAR} keepsake!`,
      subline: `Hang a free shining gift and wish me a happy ${WISH_YEAR}.`,
      stickerTitle: "TAP HERE — PASTE LINK STICKER",
      stickerHint: "Wish me a New Year (No sign-up needed)",
      sceneName: "Wish Tree",
      layoutKey: "wish_tree",
      isOpaque: true,
    };
  }

  const layoutKey = normalizeLayoutKey(input.layoutKey);
  const sceneName = getSceneShareWord(layoutKey);
  const safeName = sanitizeRecipientName(input.recipientDisplayName);
  const count = Math.max(0, Math.floor(input.giftCount ?? 0));
  const revealLabel = formatShortStoryRevealDate(input.revealAt);

  if (style === "counter") {
    const giftWord = count === 1 ? "friend already" : "friends already";
    return {
      eyebrow:
        count > 0
          ? `${count} ${count === 1 ? "GIFT" : "GIFTS"} HANGING NOW`
          : `NEW ${MEMORY_YEAR} ${sceneName.toUpperCase()}`,
      headline:
        count > 0
          ? `${count} ${giftWord} decorated ${safeName}'s ${sceneName}!`
          : `Be the first to deco ${safeName}'s ${sceneName}!`,
      subline: `Add your free shining gift, photo, or ${WISH_YEAR} wish before it fills up!`,
      stickerTitle: "TAP HERE — PASTE LINK STICKER",
      stickerHint: `Add yours to ${safeName}'s ${sceneName}`,
      sceneName,
      layoutKey,
      isOpaque: false,
    };
  }

  if (style === "countdown") {
    return {
      eyebrow: revealLabel ? `OPENS ${revealLabel.toUpperCase()}` : `SECRET ${WISH_YEAR} REVEAL`,
      headline: revealLabel
        ? `Unwrapping ${revealLabel} for ${safeName}!`
        : `Leave a secret ${WISH_YEAR} note for ${safeName}!`,
      subline: revealLabel
        ? `Drop a free gift, photo, or secret wish on ${safeName}'s ${sceneName} before reveal day.`
        : `Your gift stays wrapped on ${safeName}'s ${sceneName} — wish them a bright ${WISH_YEAR}!`,
      stickerTitle: "TAP HERE — PASTE LINK STICKER",
      stickerHint: "Hang a secret gift before unlock",
      sceneName,
      layoutKey,
      isOpaque: false,
    };
  }

  return {
    eyebrow: `${BRAND_MOTTO.toUpperCase()} · ${MEMORY_YEAR} -> ${WISH_YEAR}`,
    headline: `Deco ${safeName}'s ${sceneName}!`,
    subline: `Wish me a New Year! Hang a free shining gift, photo, or secret ${WISH_YEAR} wish.`,
    stickerTitle: "TAP HERE — PASTE LINK STICKER",
    stickerHint: "No account needed · 26 free gifts",
    sceneName,
    layoutKey,
    isOpaque: false,
  };
}

/**
 * Looks up minimal public Story metadata (recipient name, layout, reveal date, and published gift count).
 * Never exposes contribution contents, photos, PINs, emails, or creator IDs, and returns an opaque fallback
 * if the wall is missing, inactive, or creator-only.
 */
export async function getWallStoryPreviewBySlug(
  slug: string
): Promise<WallStoryPreview> {
  const opaque: WallStoryPreview = {
    ...OPAQUE_PREVIEW,
    slug: null,
    giftCount: 0,
    revealAt: null,
  };

  const trimmedSlug = slug.trim();
  if (!trimmedSlug || trimmedSlug.length < 16 || trimmedSlug.length > 128) {
    return opaque;
  }

  if (!isAdminConfigured()) {
    return opaque;
  }

  try {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return opaque;
    }

    const { data, error } = await admin
      .from("walls")
      .select("id, recipient_display_name, layout_key, status, visibility_mode, reveal_at")
      .eq("random_slug", trimmedSlug)
      .maybeSingle();

    if (error || !data) {
      return opaque;
    }

    const row = data as MinimalWallPreviewRow & {
      id?: string | null;
      reveal_at?: string | null;
    };
    const basePreview = toSharePreviewFromWallRow(row);
    if (basePreview.isOpaque || !row.id) {
      return opaque;
    }

    let giftCount = 0;
    try {
      const { count } = await admin
        .from("contributions")
        .select("id", { count: "exact", head: true })
        .eq("wall_id", row.id)
        .eq("moderation_status", "published");
      giftCount = typeof count === "number" && Number.isFinite(count) ? count : 0;
    } catch {
      giftCount = 0;
    }

    return {
      ...basePreview,
      slug: trimmedSlug,
      giftCount,
      revealAt: row.reveal_at ?? null,
    };
  } catch {
    return opaque;
  }
}

/**
 * Looks up minimal preview fields for a recipient reveal token.
 * Rejects invalid, revoked, expired, inactive, or creator_only walls with an opaque fallback.
 */
export async function getRevealSharePreviewByToken(
  token: string
): Promise<WallSharePreview> {
  const trimmedToken = token.trim();
  if (!trimmedToken || trimmedToken.length < 16 || trimmedToken.length > 256) {
    return { ...OPAQUE_PREVIEW };
  }

  if (!isAdminConfigured()) {
    return { ...OPAQUE_PREVIEW };
  }

  try {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return { ...OPAQUE_PREVIEW };
    }

    const tokenHash = hashToken(trimmedToken);
    const { data: invite, error: inviteError } = await admin
      .from("wall_invites")
      .select("wall_id, role, expires_at, revoked_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (inviteError || !invite) {
      return { ...OPAQUE_PREVIEW };
    }

    const typedInvite = invite as {
      wall_id?: string | null;
      role?: string | null;
      expires_at?: string | null;
      revoked_at?: string | null;
    };

    if (
      !typedInvite.wall_id ||
      typedInvite.role !== "recipient_reveal" ||
      typedInvite.revoked_at
    ) {
      return { ...OPAQUE_PREVIEW };
    }

    if (typedInvite.expires_at) {
      const expiresMs = Date.parse(typedInvite.expires_at);
      if (Number.isFinite(expiresMs) && expiresMs <= Date.now()) {
        return { ...OPAQUE_PREVIEW };
      }
    }

    const { data: wall, error: wallError } = await admin
      .from("walls")
      .select("recipient_display_name, layout_key, status, visibility_mode")
      .eq("id", typedInvite.wall_id)
      .maybeSingle();

    if (wallError || !wall) {
      return { ...OPAQUE_PREVIEW };
    }

    return toSharePreviewFromWallRow(wall as MinimalWallPreviewRow);
  } catch {
    return { ...OPAQUE_PREVIEW };
  }
}

function renderInlineGiftSvg(width: number, height: number) {
  return h(
    "svg",
    {
      width,
      height,
      viewBox: "0 0 220 240",
      fill: "none",
    },
    h("line", {
      x1: "110",
      y1: "6",
      x2: "110",
      y2: "58",
      stroke: "#d2b579",
      strokeWidth: "6",
      strokeLinecap: "round",
    }),
    h("circle", { cx: "110", cy: "58", r: "8", fill: "#d2b579" }),
    h("path", {
      d: "M110 74 C86 42, 54 46, 62 72 C68 88, 96 86, 110 74 Z",
      fill: "#e4ca90",
    }),
    h("path", {
      d: "M110 74 C134 42, 166 46, 158 72 C152 88, 124 86, 110 74 Z",
      fill: "#d2b579",
    }),
    h("rect", {
      x: "40",
      y: "74",
      width: "140",
      height: "34",
      rx: "12",
      fill: "#d6585d",
      stroke: "#3b2834",
      strokeWidth: "4",
    }),
    h("rect", {
      x: "48",
      y: "106",
      width: "124",
      height: "96",
      rx: "16",
      fill: "#c74449",
      stroke: "#3b2834",
      strokeWidth: "4",
    }),
    h("rect", { x: "97", y: "74", width: "26", height: "128", fill: "#e4ca90" }),
    h("rect", { x: "48", y: "142", width: "124", height: "22", fill: "#d2b579" }),
    h("path", {
      d: "M36 46 L40 56 L50 60 L40 64 L36 74 L32 64 L22 60 L32 56 Z",
      fill: "#f3dfb1",
    }),
    h("path", {
      d: "M184 184 L187 192 L195 195 L187 198 L184 206 L181 198 L173 195 L181 192 Z",
      fill: "#f3dfb1",
    })
  );
}

function renderSparkleStarSvg() {
  return h(
    "svg",
    {
      width: 22,
      height: 22,
      viewBox: "0 0 24 24",
      fill: "none",
    },
    h("path", {
      d: "M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z",
      fill: "#f3dfb1",
    })
  );
}

function renderSnowDotsOverlaySvg() {
  const dots: Array<[number, number, number, number]> = [
    [62, 52, 2.5, 0.22],
    [186, 86, 1.8, 0.16],
    [320, 44, 2.2, 0.2],
    [480, 74, 2, 0.15],
    [618, 48, 2.8, 0.22],
    [712, 92, 1.9, 0.18],
    [1132, 68, 2.6, 0.2],
    [104, 210, 1.8, 0.14],
    [548, 170, 2.2, 0.16],
    [42, 340, 2.4, 0.18],
    [610, 290, 1.8, 0.14],
    [1156, 260, 2.2, 0.18],
    [78, 496, 2, 0.16],
    [224, 578, 2.4, 0.18],
    [438, 566, 1.8, 0.14],
    [594, 522, 2.6, 0.2],
    [694, 588, 2, 0.16],
    [1128, 540, 2.8, 0.22],
    [1080, 148, 1.8, 0.16],
    [360, 134, 1.6, 0.14],
  ];

  return h(
    "svg",
    {
      width: 1200,
      height: 630,
      viewBox: "0 0 1200 630",
      fill: "none",
      style: {
        position: "absolute",
        top: 0,
        left: 0,
      },
    },
    ...dots.map(([cx, cy, r, opacity]) =>
      h("circle", {
        cx,
        cy,
        r,
        fill: "#ffffff",
        opacity,
      })
    )
  );
}

function renderBrandWordmarkSwooshSvg() {
  return h(
    "svg",
    {
      width: 244,
      height: 18,
      viewBox: "0 0 244 18",
      fill: "none",
    },
    h("path", {
      d: "M5 13 C68 3, 168 3, 238 11",
      stroke: "#f04c5a",
      strokeWidth: 7,
      strokeLinecap: "round",
    })
  );
}

function renderAccentRaysSvg() {
  return h(
    "svg",
    {
      width: 34,
      height: 34,
      viewBox: "0 0 34 34",
      fill: "none",
      style: {
        marginLeft: "4px",
        marginBottom: "22px",
      },
    },
    h("line", {
      x1: 6,
      y1: 12,
      x2: 12,
      y2: 4,
      stroke: "#f04c5a",
      strokeWidth: 4.5,
      strokeLinecap: "round",
    }),
    h("line", {
      x1: 14,
      y1: 19,
      x2: 26,
      y2: 11,
      stroke: "#f04c5a",
      strokeWidth: 4.5,
      strokeLinecap: "round",
    }),
    h("line", {
      x1: 16,
      y1: 28,
      x2: 28,
      y2: 27,
      stroke: "#f04c5a",
      strokeWidth: 4.5,
      strokeLinecap: "round",
    })
  );
}

function renderCtaArrowSvg() {
  return h(
    "svg",
    {
      width: 30,
      height: 30,
      viewBox: "0 0 24 24",
      fill: "none",
      style: {
        marginLeft: "12px",
      },
    },
    h("path", {
      d: "M5 12 H19",
      stroke: "#ffffff",
      strokeWidth: 3.2,
      strokeLinecap: "round",
    }),
    h("path", {
      d: "M13 6 L19 12 L13 18",
      stroke: "#ffffff",
      strokeWidth: 3.2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    })
  );
}

function getMinimalOgCopy(
  layoutKey: LayoutKey,
  mode: WallShareMode,
  isOpaque: boolean
): { line1: string; line2: string; ctaLabel: string } {
  if (mode === "reveal") {
    if (isOpaque) {
      return { line1: "Open your", line2: "keepsake!", ctaLabel: "Open keepsake" };
    }
    if (layoutKey === "memory_wall") {
      return { line1: "Unwrap your", line2: "cozy wall!", ctaLabel: "Unwrap gifts" };
    }
    if (layoutKey === "constellation") {
      return { line1: "Unwrap your", line2: "gift house!", ctaLabel: "Unwrap gifts" };
    }
    return { line1: "Unwrap your", line2: "wish tree!", ctaLabel: "Unwrap gifts" };
  }

  if (isOpaque) {
    return {
      line1: "Come decorate",
      line2: "my wall!",
      ctaLabel: "Open keepsake",
    };
  }

  if (layoutKey === "memory_wall") {
    return {
      line1: "Come decorate",
      line2: "my wall!",
      ctaLabel: "Start decorating",
    };
  }
  if (layoutKey === "constellation") {
    return {
      line1: "Come decorate",
      line2: "my house!",
      ctaLabel: "Start decorating",
    };
  }
  return {
    line1: "Come decorate",
    line2: "my tree!",
    ctaLabel: "Start decorating",
  };
}

/**
 * Renders the 1200x630 PNG social card featuring a clean, minimal invitation
 * headline, coral action pill, and seamless scene illustration.
 *
 * Performance: cards are keyed by (layoutKey, mode, isOpaque, displayDomain) and cached
 * in-memory with in-flight deduplication plus 30-day Vercel Edge CDN headers so repeated
 * crawler fetches across walls consume ~0 ms CPU.
 */
export async function renderWallShareOgImage(preview: {
  recipientName: string | null;
  layoutKey: LayoutKey;
  mode: WallShareMode;
  isOpaque: boolean;
}): Promise<Response> {
  const effectiveLayout = preview.isOpaque
    ? "wish_tree"
    : normalizeLayoutKey(preview.layoutKey);

  const variantMode: WallShareMode =
    preview.mode === "reveal" ? "reveal" : "wall";
  const displayDomain = getOgDisplayDomain();
  const cacheKey = `${effectiveLayout}:${variantMode}:${preview.isOpaque ? "opaque" : "pub"}:${displayDomain ?? ""}`;

  const cachedBytes = ogImageBufferCache.get(cacheKey);
  if (cachedBytes) {
    return buildPngResponse(
      cachedBytes,
      OG_CACHE_CONTROL,
      OG_CDN_CACHE_CONTROL
    );
  }

  let pending = ogImageInFlight.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      const ogCopy = getMinimalOgCopy(
        effectiveLayout,
        variantMode,
        preview.isOpaque
      );
      const sceneDataUrl = await getOgSceneDataUrl(effectiveLayout);
      const sceneSize = OG_SCENE_SIZES[effectiveLayout];
      const fonts = getFredokaOgFonts();

      const heroArt = sceneDataUrl
        ? h("img", {
            src: sceneDataUrl,
            width: sceneSize.width,
            height: sceneSize.height,
            alt: getSceneShareWord(effectiveLayout),
            style: {
              width: `${sceneSize.width}px`,
              height: `${sceneSize.height}px`,
              objectFit: "contain",
            },
          })
        : renderInlineGiftSvg(280, 300);

      const rawResponse = new ImageResponse(
        h(
          "div",
          {
            style: {
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#0d2723",
              backgroundImage:
                "radial-gradient(circle at 76% 52%, rgba(34, 108, 82, 0.22), transparent 54%)",
              color: "#ffffff",
              padding: "40px 44px 40px 76px",
              fontFamily:
                fonts.length > 0
                  ? "Fredoka, system-ui, -apple-system, sans-serif"
                  : "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              position: "relative",
            },
          },
          renderSnowDotsOverlaySvg(),
          // Left clean minimal invitation stack
          h(
            "div",
            {
              style: {
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "center",
                width: "570px",
                position: "relative",
              },
            },
            // Cute brand wordmark + coral underline swoosh + accent rays
            h(
              "div",
              {
                style: {
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: "28px",
                },
              },
              h(
                "div",
                {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  },
                },
                h(
                  "span",
                  {
                    style: {
                      fontSize: "40px",
                      fontWeight: 700,
                      letterSpacing: "-0.01em",
                      lineHeight: 1.05,
                      color: "#fffdf9",
                      display: "flex",
                    },
                  },
                  BRAND_MOTTO
                ),
                renderBrandWordmarkSwooshSvg()
              ),
              renderAccentRaysSvg()
            ),
            // Big playful two-line headline
            h(
              "div",
              {
                style: {
                  display: "flex",
                  flexDirection: "column",
                  fontSize: "82px",
                  fontWeight: 700,
                  lineHeight: 1.04,
                  letterSpacing: "-0.02em",
                  color: "#ffffff",
                  marginBottom: "42px",
                },
              },
              h("span", { style: { display: "flex" } }, ogCopy.line1),
              h("span", { style: { display: "flex" } }, ogCopy.line2)
            ),
            // Coral pill CTA button
            h(
              "div",
              {
                style: {
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#ef4655",
                  color: "#ffffff",
                  padding: "20px 38px",
                  borderRadius: "999px",
                  fontSize: "32px",
                  fontWeight: 700,
                  lineHeight: 1,
                  boxShadow: "0 12px 30px rgba(0, 0, 0, 0.28)",
                },
              },
              h("span", { style: { display: "flex" } }, ogCopy.ctaLabel),
              renderCtaArrowSvg()
            ),
            // Clean subtle domain below CTA (only shown when non-localhost URL is configured)
            displayDomain
              ? h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      marginTop: "28px",
                      fontSize: "26px",
                      fontWeight: 500,
                      letterSpacing: "0.01em",
                      color: "#b5d0c7",
                    },
                  },
                  displayDomain
                )
              : null
          ),
          // Right seamless hero illustration
          h(
            "div",
            {
              style: {
                width: "540px",
                height: "560px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              },
            },
            heroArt
          )
        ),
        {
          width: 1200,
          height: 630,
          ...(fonts.length > 0 ? { fonts } : {}),
        }
      );

      const bytes = await compressShareImageToBytes(rawResponse, {
        quality: 88,
        dither: 1.0,
        effort: 3,
      });
      ogImageBufferCache.set(cacheKey, bytes);
      return bytes;
    })().finally(() => {
      ogImageInFlight.delete(cacheKey);
    });
    ogImageInFlight.set(cacheKey, pending);
  }

  const finalBytes = await pending;
  return buildPngResponse(
    finalBytes,
    OG_CACHE_CONTROL,
    OG_CDN_CACHE_CONTROL
  );
}

async function compressShareImageToBytes(
  rawResponse: ImageResponse,
  options?: { quality?: number; dither?: number; effort?: number }
): Promise<Uint8Array> {
  const rawBuffer = Buffer.from(await rawResponse.arrayBuffer());
  try {
    const optimizedPng = await sharp(rawBuffer)
      .png({
        palette: true,
        quality: options?.quality ?? 82,
        ...(options?.dither !== undefined ? { dither: options.dither } : {}),
        compressionLevel: 9,
        effort: options?.effort ?? 3,
      })
      .toBuffer();
    return new Uint8Array(optimizedPng);
  } catch {
    return new Uint8Array(rawBuffer);
  }
}

async function compressShareImageResponse(
  rawResponse: ImageResponse,
  cacheControl: string,
  cdnCacheControl: string,
  extraHeaders?: Record<string, string>
): Promise<Response> {
  try {
    const optimizedBytes = await compressShareImageToBytes(rawResponse);
    return buildPngResponse(
      optimizedBytes,
      cacheControl,
      cdnCacheControl,
      extraHeaders
    );
  } catch {
    return rawResponse;
  }
}

/**
 * Renders a 9:16 (1080x1920) vertical Instagram Story PNG featuring the wall's 3D scene,
 * selected story style copy, optional scannable QR code, and a Link Sticker placement zone.
 */
export async function renderWallStoryImage(
  preview: WallStoryPreview & { style?: StoryStyleKey; siteUrl?: string }
): Promise<Response> {
  const effectiveLayout = preview.isOpaque
    ? "wish_tree"
    : normalizeLayoutKey(preview.layoutKey);

  const style = normalizeStoryStyle(preview.style);
  const copy = buildWallStoryCopy({
    recipientDisplayName: preview.recipientName,
    layoutKey: effectiveLayout,
    style,
    giftCount: preview.giftCount,
    revealAt: preview.revealAt,
    isOpaque: preview.isOpaque,
  });

  const sceneDataUrl = await getSceneDataUrl(effectiveLayout, 580, 774);
  const resolvedSiteUrl = (preview.siteUrl || getSiteUrl()).replace(/\/+$/, "");
  const displayDomain = resolvedSiteUrl.replace(/^https?:\/\//, "");

  let qrDataUrl: string | null = null;
  if (!copy.isOpaque && preview.slug) {
    try {
      const shareTarget = `${resolvedSiteUrl}/w/${encodeURIComponent(preview.slug)}`;
      qrDataUrl = await QRCode.toDataURL(shareTarget, {
        width: 170,
        margin: 1,
        color: {
          dark: "#0b2522",
          light: "#fff9f2",
        },
      });
    } catch {
      qrDataUrl = null;
    }
  }

  const headlineFontSize = copy.headline.length > 34 ? "60px" : "70px";

  const sceneFrameContent = sceneDataUrl
    ? h("img", {
        src: sceneDataUrl,
        width: 580,
        height: 774,
        alt: copy.sceneName,
        style: {
          width: "580px",
          height: "774px",
          borderRadius: "36px",
          objectFit: "cover",
        },
      })
    : renderInlineGiftSvg(320, 350);

  const rawResponse = new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#0b2522",
          backgroundImage:
            "radial-gradient(circle at 22% 16%, rgba(210, 181, 121, 0.24), transparent 44%), radial-gradient(circle at 82% 82%, rgba(199, 68, 73, 0.25), transparent 48%)",
          color: "#f5f8f4",
          padding: "108px 72px 96px",
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          position: "relative",
        },
      },
      // Outer warm gold Story border
      h("div", {
        style: {
          position: "absolute",
          inset: "36px",
          border: "3px solid rgba(210, 181, 121, 0.42)",
          borderRadius: "48px",
          display: "flex",
        },
      }),
      // Top header badge + Story headline + subline
      h(
        "div",
        {
          style: {
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: "24px",
          },
        },
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "14px 28px",
              borderRadius: "999px",
              border: "2px solid rgba(228, 202, 144, 0.55)",
              backgroundColor: "rgba(255, 255, 255, 0.08)",
              fontSize: "24px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#e4ca90",
            },
          },
          renderSparkleStarSvg(),
          h("span", { style: { display: "flex" } }, copy.eyebrow)
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "center",
              fontSize: headlineFontSize,
              fontWeight: 800,
              lineHeight: 1.12,
              color: "#fff9f2",
              maxWidth: "880px",
            },
          },
          copy.headline
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "center",
              fontSize: "30px",
              lineHeight: 1.4,
              color: "#c6dad3",
              maxWidth: "840px",
            },
          },
          copy.subline
        )
      ),
      // Middle 3D scene card with floating gift badge
      h(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
          },
        },
        h(
          "div",
          {
            style: {
              width: "612px",
              height: "806px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "46px",
              padding: "16px",
              backgroundColor: "rgba(255, 255, 255, 0.07)",
              border: "3px solid rgba(228, 202, 144, 0.72)",
              boxShadow: "0 28px 64px rgba(0, 0, 0, 0.48)",
            },
          },
          sceneFrameContent
        ),
        h(
          "div",
          {
            style: {
              position: "absolute",
              right: "-54px",
              bottom: "44px",
              width: "126px",
              height: "126px",
              borderRadius: "34px",
              backgroundColor: "#12332d",
              border: "3px solid rgba(228, 202, 144, 0.78)",
              boxShadow: "0 16px 36px rgba(0, 0, 0, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
          },
          renderInlineGiftSvg(88, 94)
        )
      ),
      // Bottom third: dedicated Link Sticker target zone + optional mini QR code
      h(
        "div",
        {
          style: {
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "24px",
          },
        },
        h(
          "div",
          {
            style: {
              width: "100%",
              maxWidth: "860px",
              borderRadius: "34px",
              border: "3px dashed rgba(228, 202, 144, 0.75)",
              backgroundColor: "rgba(255, 249, 242, 0.08)",
              padding: "30px 36px",
              display: "flex",
              alignItems: "center",
              justifyContent: qrDataUrl ? "space-between" : "center",
              gap: "24px",
            },
          },
          h(
            "div",
            {
              style: {
                display: "flex",
                flexDirection: "column",
                alignItems: qrDataUrl ? "flex-start" : "center",
                gap: "10px",
                flex: 1,
              },
            },
            h(
              "div",
              {
                style: {
                  backgroundColor: "#c74449",
                  color: "#ffffff",
                  padding: "12px 26px",
                  borderRadius: "999px",
                  fontSize: "24px",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  display: "flex",
                },
              },
              copy.stickerTitle
            ),
            h(
              "div",
              {
                style: {
                  fontSize: "26px",
                  fontWeight: 600,
                  color: "#f3dfb1",
                  display: "flex",
                },
              },
              copy.stickerHint
            )
          ),
          qrDataUrl
            ? h(
                "div",
                {
                  style: {
                    width: "136px",
                    height: "136px",
                    borderRadius: "22px",
                    backgroundColor: "#fff9f2",
                    padding: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  },
                },
                h("img", {
                  src: qrDataUrl,
                  width: 116,
                  height: 116,
                  alt: "Scan to open wall",
                  style: {
                    width: "116px",
                    height: "116px",
                  },
                })
              )
            : null
        ),
        h(
          "div",
          {
            style: {
              fontSize: "22px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "#9db7ae",
              display: "flex",
            },
          },
          `${BRAND_NAME} · ${displayDomain}`
        )
      )
    ),
    {
      width: 1080,
      height: 1920,
    }
  );

  return compressShareImageResponse(
    rawResponse,
    STORY_CACHE_CONTROL,
    STORY_CDN_CACHE_CONTROL,
    { "X-Robots-Tag": "noindex, nofollow, noarchive" }
  );
}
