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

const sceneDataUrlCache = new Map<LayoutKey, string>();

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

function getSceneDataUrl(layoutKey: LayoutKey): string | null {
  const normalized = normalizeLayoutKey(layoutKey);
  const cached = sceneDataUrlCache.get(normalized);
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
    const bytes = fs.readFileSync(filePath);
    const dataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    sceneDataUrlCache.set(normalized, dataUrl);
    return dataUrl;
  } catch {
    return null;
  }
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

    return toSharePreviewFromWallRow(data as MinimalWallPreviewRow);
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

/**
 * Renders the dynamic 1200x630 PNG social card featuring the wall's 3D scene illustration
 * alongside privacy-safe invitation copy.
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

  const copy = buildWallShareCopy({
    recipientDisplayName: preview.recipientName,
    layoutKey: effectiveLayout,
    mode: preview.mode,
    isOpaque: preview.isOpaque,
  });

  const safeName = sanitizeRecipientName(preview.recipientName);
  const sceneDataUrl = getSceneDataUrl(effectiveLayout);

  const headline = copy.isOpaque
    ? `Open this private ${MEMORY_YEAR} keepsake!`
    : preview.mode === "reveal"
      ? `For ${safeName}: Open your ${MEMORY_YEAR} ${copy.sceneName}!`
      : `Deco ${safeName}'s ${copy.sceneName}!`;

  const subline = copy.isOpaque
    ? `Hang free shining gifts, ${MEMORY_YEAR} memories, and secret ${WISH_YEAR} wishes on ${BRAND_NAME}.`
    : preview.mode === "reveal"
      ? `Friends decorated your ${copy.sceneName} with shining gifts and secret ${WISH_YEAR} wishes.`
      : `Deco my wall and wish me a New Year! Hang free gifts, photos, and secret ${WISH_YEAR} wishes.`;

  const ctaLabel = copy.isOpaque
    ? "Open keepsake"
    : preview.mode === "reveal"
      ? "Unwrap my gifts"
      : "Wish me a New Year";

  const badgeLabel = copy.isOpaque
    ? `${BRAND_NAME} · Private Link`
    : "26 Free Gifts · No Sign-up";

  const headlineFontSize = headline.length > 36 ? "44px" : "52px";

  const leftCardContent = sceneDataUrl
    ? h("img", {
        src: sceneDataUrl,
        width: 336,
        height: 448,
        alt: copy.sceneName,
        style: {
          width: "336px",
          height: "448px",
          borderRadius: "20px",
          objectFit: "cover",
        },
      })
    : renderInlineGiftSvg(210, 230);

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
          backgroundColor: "#0b2522",
          backgroundImage:
            "radial-gradient(circle at 18% 24%, rgba(210, 181, 121, 0.22), transparent 46%), radial-gradient(circle at 86% 78%, rgba(199, 68, 73, 0.24), transparent 52%)",
          color: "#f5f8f4",
          padding: "48px 58px",
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          position: "relative",
        },
      },
      // Outer gold frame
      h("div", {
        style: {
          position: "absolute",
          inset: "20px",
          border: "2px solid rgba(210, 181, 121, 0.38)",
          borderRadius: "28px",
          display: "flex",
        },
      }),
      // Left gold-rimmed 3D scene card
      h(
        "div",
        {
          style: {
            width: "360px",
            height: "472px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "28px",
            padding: "10px",
            backgroundColor: "rgba(255, 255, 255, 0.06)",
            border: "2.5px solid rgba(228, 202, 144, 0.65)",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.42)",
          },
        },
        leftCardContent
      ),
      // Right content panel
      h(
        "div",
        {
          style: {
            width: "676px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "20px",
            paddingLeft: "20px",
          },
        },
        // Eyebrow line
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "21px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#e4ca90",
            },
          },
          renderSparkleStarSvg(),
          h(
            "span",
            { style: { display: "flex" } },
            `${BRAND_MOTTO.toUpperCase()} · ${MEMORY_YEAR} -> ${WISH_YEAR}`
          )
        ),
        // Headline
        h(
          "div",
          {
            style: {
              display: "flex",
              fontSize: headlineFontSize,
              fontWeight: 800,
              lineHeight: 1.12,
              color: "#f5f8f4",
            },
          },
          headline
        ),
        // Supporting copy
        h(
          "div",
          {
            style: {
              display: "flex",
              fontSize: "24px",
              lineHeight: 1.42,
              color: "#c6dad3",
            },
          },
          subline
        ),
        // Bottom row: CTA pills + cute inline gift emblem
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "10px",
            },
          },
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                gap: "12px",
              },
            },
            h(
              "div",
              {
                style: {
                  backgroundColor: "#c74449",
                  color: "#ffffff",
                  padding: "13px 26px",
                  borderRadius: "999px",
                  fontSize: "22px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                },
              },
              ctaLabel
            ),
            h(
              "div",
              {
                style: {
                  border: "1.5px solid rgba(228, 202, 144, 0.55)",
                  color: "#f3dfb1",
                  padding: "12px 20px",
                  borderRadius: "999px",
                  fontSize: "19px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                },
              },
              badgeLabel
            )
          ),
          h(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "80px",
                height: "80px",
                borderRadius: "22px",
                backgroundColor: "rgba(255, 255, 255, 0.07)",
                border: "1.5px solid rgba(228, 202, 144, 0.45)",
              },
            },
            renderInlineGiftSvg(56, 60)
          )
        )
      )
    ),
    {
      width: 1200,
      height: 630,
    }
  );

  return compressShareImageResponse(
    rawResponse,
    "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400"
  );
}

async function compressShareImageResponse(
  rawResponse: ImageResponse,
  cacheControl: string,
  extraHeaders?: Record<string, string>
): Promise<Response> {
  try {
    const rawBuffer = Buffer.from(await rawResponse.arrayBuffer());
    const optimizedPng = await sharp(rawBuffer)
      .png({ palette: true, quality: 82, compressionLevel: 9, effort: 3 })
      .toBuffer();

    return new Response(new Uint8Array(optimizedPng), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(optimizedPng.byteLength),
        "Cache-Control": cacheControl,
        ...extraHeaders,
      },
    });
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

  const sceneDataUrl = getSceneDataUrl(effectiveLayout);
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
    "public, max-age=120, s-maxage=120, stale-while-revalidate=600",
    { "X-Robots-Tag": "noindex, nofollow, noarchive" }
  );
}
