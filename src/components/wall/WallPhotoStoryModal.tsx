'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import {
  ConstellationIcon,
  CuteGiftCharm,
  CuteTopper,
  DownloadIcon,
  ShareIcon,
  SparkIcon,
  TreeIcon,
  WallGridIcon,
  SCENE_FLOOR_GIFT_SLOTS,
  SCENE_GIFT_SLOTS,
  SCENE_IMAGE_MAP,
  SCENE_TOPPER_POSITION,
} from '@/components/artwork';
import { Button, CopyButton, Input, Modal, Toggle } from '@/components/ui';
import {
  BRAND_MOTTO,
  BRAND_NAME,
  getOrnamentMeta,
  getSceneShareLabel,
  isFloorGiftVariant,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import {
  getNewYearCardHeadline,
  getLocalNewYear2027Iso,
} from '@/lib/new-year-2027';
import { renderNewYear2027StoryCanvas } from '@/lib/new-year-2027-canvas';
import {
  buildSafeFileSlug,
  downloadBlobAsPng,
  shareStoryImageBlob,
} from '@/lib/story-share-client';
import type {
  LayoutKey,
  PublicContributionDTO,
  ThemeKey,
  TopperKey,
} from '@/types/yearwoven';
import { FLOOR_GIFTS_PER_STAGE_PAGE, GIFTS_PER_STAGE_PAGE } from './CuteWallStage';
import { InstagramStoryGuide } from './InstagramStorySharePanel';
import { buildWallAbsoluteUrl, getShortSenderTag } from './wall-utils';

export interface WallPhotoStoryModalProps {
  open: boolean;
  onClose: () => void;
  recipientName: string;
  slug: string;
  layoutKey: LayoutKey;
  topperKey?: TopperKey | null;
  contributions: PublicContributionDTO[];
  initialPage?: number;
  isSample?: boolean;
  /** Optional live 3D WebGL PNG data URL captured from ThreeWallStage */
  snapshot3DDataUrl?: string | null;
  /** The layout currently represented by snapshot3DDataUrl */
  snapshot3DLayout?: LayoutKey;
  /** Active winter sky mood so the 9:16 Story Card matches the user's chosen sky */
  mood?: ThemeKey;
  /** Callback to switch the live 3D stage to the requested layout and capture a fresh 3D PNG */
  onRequest3DScene?: (layout: LayoutKey) => void;
}

const SCENE_OPTIONS: ReadonlyArray<{
  key: LayoutKey;
  label: string;
  Icon: React.ComponentType<{ size?: number }>;
}> = [
  { key: 'memory_wall', label: 'Wall', Icon: WallGridIcon },
  { key: 'wish_tree', label: 'Tree', Icon: TreeIcon },
  { key: 'constellation', label: 'House', Icon: ConstellationIcon },
];

const CUTE_AI_STORY_IMAGE_MAP: Record<LayoutKey, string> = {
  wish_tree: '/assets/story/cute-story-tree.webp',
  memory_wall: '/assets/story/cute-story-wall.webp',
  constellation: '/assets/story/cute-story-house.webp',
};

function getCuteAiStoryHeadline(layoutKey: LayoutKey): string {
  if (layoutKey === 'memory_wall') return 'Come decorate my wall!';
  if (layoutKey === 'constellation') return 'Come decorate my house!';
  return 'Come decorate my tree!';
}

export function buildWallPhotoStoryPresets(
  giftCount: number,
  layoutKey: LayoutKey
): string[] {
  const sceneLabel = getSceneShareLabel(layoutKey);
  const cuteInvite = getCuteAiStoryHeadline(layoutKey);
  if (giftCount <= 0) {
    return [
      cuteInvite,
      `Deco my ${MEMORY_YEAR} ${sceneLabel} — send me a gift!`,
      `Leave me a secret ${WISH_YEAR} wish!`,
    ];
  }
  const unit = giftCount === 1 ? 'gift' : 'gifts';
  const friendUnit = giftCount === 1 ? 'friend' : 'friends';
  return [
    `I got ${giftCount} ${unit} on my ${MEMORY_YEAR} ${sceneLabel}!`,
    cuteInvite,
    `${giftCount} ${friendUnit} decorated my ${sceneLabel} — add yours!`,
  ];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  color: string
) {
  const inner = outerRadius * 0.34;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? outerRadius : inner;
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines) break;
    }
  }
  if (lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}...`).width > maxWidth && last.length > 4) {
      last = last.slice(0, -1).trimEnd();
    }
    if (words.join(' ').length > lines.join(' ').length) {
      lines[maxLines - 1] = `${last}...`;
    }
  }
  return lines.slice(0, maxLines);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function svgElementToImage(
  svgEl: SVGSVGElement | null,
  pixelSize: number
): Promise<HTMLImageElement | null> {
  if (!svgEl) return Promise.resolve(null);
  try {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(pixelSize));
    clone.setAttribute('height', String(pixelSize));
    const serialized = new XMLSerializer().serializeToString(clone);
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
    return loadImage(dataUrl);
  } catch {
    return Promise.resolve(null);
  }
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const srcRatio = iw / ih;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (srcRatio > dstRatio) {
    sw = ih * dstRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / dstRatio;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

const STORY_MOOD_PALETTES: Record<
  string,
  { top: string; mid: string; bot: string; glow1: string; glow2: string; accent: string }
> = {
  'midnight-lantern': {
    top: '#081428',
    mid: '#122b4f',
    bot: '#09182e',
    glow1: 'rgba(130, 198, 255, 0.28)',
    glow2: 'rgba(255, 214, 128, 0.24)',
    accent: '#f3dfb1',
  },
  'botanical-pine': {
    top: '#061c22',
    mid: '#0d3b3c',
    bot: '#071d22',
    glow1: 'rgba(72, 232, 186, 0.28)',
    glow2: 'rgba(210, 181, 121, 0.24)',
    accent: '#a7f5dc',
  },
  'coral-dusk': {
    top: '#1b112e',
    mid: '#422048',
    bot: '#201028',
    glow1: 'rgba(255, 146, 194, 0.30)',
    glow2: 'rgba(255, 218, 152, 0.24)',
    accent: '#ffd0e5',
  },
  'lavender-twilight': {
    top: '#100d2b',
    mid: '#281d59',
    bot: '#120e30',
    glow1: 'rgba(176, 142, 255, 0.30)',
    glow2: 'rgba(255, 214, 138, 0.22)',
    accent: '#e2d2ff',
  },
  'warm-paper': {
    top: '#1c1010',
    mid: '#3e211c',
    bot: '#1a0e10',
    glow1: 'rgba(255, 180, 102, 0.30)',
    glow2: 'rgba(220, 88, 106, 0.26)',
    accent: '#ffe2a8',
  },
};

async function renderCuteAiStoryCanvas(params: {
  recipientName: string;
  layoutKey: LayoutKey;
  totalGifts: number;
  headline: string;
  shareUrl: string;
  includeQr: boolean;
  displayDomain: string;
}): Promise<{ blob: Blob; dataUrl: string }> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  // 1. Deep evergreen background matching the AI artwork corners (#08271f)
  const bgHex = '#08271f';
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  // Subtle warm inner halo behind artwork center
  const centerHalo = ctx.createRadialGradient(width / 2, 1020, 80, width / 2, 1020, 620);
  centerHalo.addColorStop(0, 'rgba(255, 224, 148, 0.11)');
  centerHalo.addColorStop(1, 'rgba(8, 39, 31, 0)');
  ctx.fillStyle = centerHalo;
  ctx.fillRect(0, 0, width, height);

  // Gentle snowflakes & tiny gold stars across the 9:16 card
  const snowPoints: Array<[number, number, number, number]> = [
    [92, 130, 3.5, 0.35], [210, 82, 3, 0.3], [880, 120, 4, 0.35], [968, 225, 3, 0.3],
    [125, 360, 3, 0.28], [940, 410, 3.5, 0.32], [72, 680, 3.5, 0.32], [1004, 740, 4, 0.34],
    [84, 1140, 3.5, 0.3], [992, 1260, 3.5, 0.32], [118, 1520, 4, 0.3], [952, 1540, 3, 0.32],
    [164, 1810, 3.5, 0.28], [890, 1835, 3.5, 0.3], [540, 76, 3, 0.28],
  ];
  for (const [sx, sy, sr, sa] of snowPoints) {
    ctx.fillStyle = `rgba(255, 250, 240, ${sa})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFourPointStar(ctx, 132, 238, 12, 'rgba(243, 223, 177, 0.72)');
  drawFourPointStar(ctx, 942, 286, 14, 'rgba(243, 223, 177, 0.78)');
  drawFourPointStar(ctx, 112, 1465, 11, 'rgba(243, 223, 177, 0.68)');
  drawFourPointStar(ctx, 962, 1440, 13, 'rgba(243, 223, 177, 0.72)');

  // 2. Center Hero AI Illustration (drawn first, seamlessly feathered into #08271f)
  const artSrc = CUTE_AI_STORY_IMAGE_MAP[params.layoutKey] ?? CUTE_AI_STORY_IMAGE_MAP.wish_tree;
  const artImg = await loadImage(artSrc);
  const artW = 920;
  const artH = 1080;
  const artX = (width - artW) / 2;
  const artY = 472;

  if (artImg) {
    ctx.save();
    drawImageCover(ctx, artImg, artX, artY, artW, artH);

    // Seamless edge feathering on all 4 sides into #08271f so zero box edge shows
    const topFeather = ctx.createLinearGradient(0, artY, 0, artY + 135);
    topFeather.addColorStop(0, bgHex);
    topFeather.addColorStop(1, 'rgba(8, 39, 31, 0)');
    ctx.fillStyle = topFeather;
    ctx.fillRect(artX - 4, artY - 4, artW + 8, 140);

    const botFeather = ctx.createLinearGradient(0, artY + artH - 150, 0, artY + artH);
    botFeather.addColorStop(0, 'rgba(8, 39, 31, 0)');
    botFeather.addColorStop(1, bgHex);
    ctx.fillStyle = botFeather;
    ctx.fillRect(artX - 4, artY + artH - 150, artW + 8, 156);

    const leftFeather = ctx.createLinearGradient(artX, 0, artX + 115, 0);
    leftFeather.addColorStop(0, bgHex);
    leftFeather.addColorStop(1, 'rgba(8, 39, 31, 0)');
    ctx.fillStyle = leftFeather;
    ctx.fillRect(artX - 4, artY - 4, 120, artH + 8);

    const rightFeather = ctx.createLinearGradient(artX + artW - 115, 0, artX + artW, 0);
    rightFeather.addColorStop(0, 'rgba(8, 39, 31, 0)');
    rightFeather.addColorStop(1, bgHex);
    ctx.fillStyle = rightFeather;
    ctx.fillRect(artX + artW - 116, artY - 4, 120, artH + 8);
    ctx.restore();
  }

  // 3. Signature Brand Mark: "Deco My Wall" + curved coral underline + 3 coral burst rays
  const brandY = 148;
  ctx.save();
  ctx.font = '800 58px Fredoka, "Nunito", system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const brandLabel = 'Deco My Wall';
  ctx.fillText(brandLabel, width / 2, brandY);
  const brandW = ctx.measureText(brandLabel).width;

  // Curved coral underline
  ctx.strokeStyle = '#ff3e5e';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width / 2 - brandW / 2 + 4, brandY + 42);
  ctx.quadraticCurveTo(width / 2, brandY + 26, width / 2 + brandW / 2 - 4, brandY + 40);
  ctx.stroke();

  // 3 cute coral burst sparks to the top-right of brand title
  const sparkBaseX = width / 2 + brandW / 2 + 22;
  const sparkBaseY = brandY - 6;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(sparkBaseX, sparkBaseY - 12);
  ctx.lineTo(sparkBaseX + 18, sparkBaseY - 30);
  ctx.moveTo(sparkBaseX + 6, sparkBaseY + 2);
  ctx.lineTo(sparkBaseX + 32, sparkBaseY - 4);
  ctx.moveTo(sparkBaseX + 4, sparkBaseY + 16);
  ctx.lineTo(sparkBaseX + 26, sparkBaseY + 22);
  ctx.stroke();
  ctx.restore();

  // 4. Big Cute Bold Headline ("Come decorate my tree!" / custom headline)
  const headlineText =
    params.headline.trim() || getCuteAiStoryHeadline(params.layoutKey);
  const hlSize = headlineText.length > 32 ? 66 : headlineText.length > 22 ? 78 : 92;
  ctx.save();
  ctx.font = `800 ${hlSize}px Fredoka, "Nunito", system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 12, 9, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  const lines = wrapLines(ctx, headlineText, 920, 2);
  let hy = 236;
  for (const line of lines) {
    ctx.fillText(line, width / 2, hy);
    hy += hlSize * 1.12;
  }
  ctx.restore();

  // Subtle warm gold personalized subline
  const sceneWord =
    params.layoutKey === 'memory_wall'
      ? 'wall'
      : params.layoutKey === 'constellation'
        ? 'house'
        : 'tree';
  const subline =
    params.totalGifts > 0
      ? `${params.recipientName}'s ${sceneWord} · ${params.totalGifts} ${params.totalGifts === 1 ? 'gift' : 'gifts'} hanging · Add yours!`
      : `${params.recipientName}'s ${sceneWord} · Leave a free secret ${WISH_YEAR} wish!`;
  ctx.font = '600 30px Fredoka, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#d8e8e0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(subline, width / 2, hy + 14);

  // 5. Vibrant Coral-Pink CTA Pill ("Start decorating ->")
  const pillW = 620;
  const pillH = 112;
  const pillX = (width - pillW) / 2;
  const pillY = 1538;

  ctx.save();
  ctx.shadowColor = 'rgba(255, 58, 92, 0.46)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;
  const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY + pillH);
  pillGrad.addColorStop(0, '#ff4364');
  pillGrad.addColorStop(1, '#e82c4e');
  ctx.fillStyle = pillGrad;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fill();
  ctx.restore();

  // Pill label + crisp vector arrow
  ctx.save();
  ctx.font = '700 44px Fredoka, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ctaText = 'Start decorating';
  const ctaTextW = ctx.measureText(ctaText).width;
  const textCenterX = width / 2 - 22;
  const pillMidY = pillY + pillH / 2 + 2;
  ctx.fillText(ctaText, textCenterX, pillMidY);

  const arrowStartX = textCenterX + ctaTextW / 2 + 22;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(arrowStartX, pillMidY);
  ctx.lineTo(arrowStartX + 28, pillMidY);
  ctx.moveTo(arrowStartX + 16, pillMidY - 12);
  ctx.lineTo(arrowStartX + 29, pillMidY);
  ctx.lineTo(arrowStartX + 16, pillMidY + 12);
  ctx.stroke();
  ctx.restore();

  // 6. Clean Domain Name + Optional QR & Link Sticker Hint
  ctx.font = '600 38px Fredoka, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#cde0d7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(params.displayDomain, width / 2, 1712);

  // Subtle dashed Instagram Link Sticker pill at bottom
  const stickerW = 540;
  const stickerH = 62;
  const stickerX = (width - stickerW) / 2;
  const stickerY = 1776;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.strokeStyle = 'rgba(243, 223, 177, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  drawRoundedRect(ctx, stickerX, stickerY, stickerW, stickerH, 999);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.font = '600 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#e7d4a3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Paste Link Sticker here · Free & no sign-up', width / 2, stickerY + stickerH / 2 + 1);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Could not encode Cute AI Story PNG'));
      },
      'image/png'
    );
  });

  return {
    blob,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

async function renderWallPhotoStoryCanvas(params: {
  recipientName: string;
  layoutKey: LayoutKey;
  totalGifts: number;
  pageGifts: PublicContributionDTO[];
  headline: string;
  hideFriendNames: boolean;
  shareUrl: string;
  includeQr: boolean;
  displayDomain: string;
  topperSvg: SVGSVGElement | null;
  charmSvgs: Array<SVGSVGElement | null>;
  mood?: ThemeKey;
  use3DSnapshot?: boolean;
  snapshot3DDataUrl?: string | null;
  cuteAiMode?: boolean;
  newYear2027Mode?: boolean;
}): Promise<{ blob: Blob; dataUrl: string }> {
  if (params.newYear2027Mode) {
    const targetMs = Date.parse(getLocalNewYear2027Iso());
    const isMidnightReached = Number.isFinite(targetMs) && Date.now() >= targetMs;
    return renderNewYear2027StoryCanvas({
      recipientName: params.recipientName,
      giftCount: params.totalGifts,
      headline: params.headline,
      isMidnightReached,
      shareUrl: params.shareUrl,
      displayDomain: params.displayDomain,
      includeQr: params.includeQr,
    });
  }
  if (params.cuteAiMode) {
    return renderCuteAiStoryCanvas({
      recipientName: params.recipientName,
      layoutKey: params.layoutKey,
      totalGifts: params.totalGifts,
      headline: params.headline,
      shareUrl: params.shareUrl,
      includeQr: params.includeQr,
      displayDomain: params.displayDomain,
    });
  }
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  // 1. Mood-matched starry winter celebration sky + moonlight + snow specks
  const pal =
    STORY_MOOD_PALETTES[params.mood ?? 'midnight-lantern'] ??
    STORY_MOOD_PALETTES['midnight-lantern'];
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, pal.top);
  skyGrad.addColorStop(0.48, pal.mid);
  skyGrad.addColorStop(1, pal.bot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  const glow1 = ctx.createRadialGradient(230, 260, 40, 230, 260, 680);
  glow1.addColorStop(0, pal.glow1);
  glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(860, 1520, 40, 860, 1520, 680);
  glow2.addColorStop(0, pal.glow2);
  glow2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Soft glowing winter moon in upper right
  const moonHalo = ctx.createRadialGradient(925, 178, 12, 925, 178, 128);
  moonHalo.addColorStop(0, 'rgba(255, 246, 206, 0.45)');
  moonHalo.addColorStop(0.5, 'rgba(255, 232, 168, 0.14)');
  moonHalo.addColorStop(1, 'rgba(255, 232, 168, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(925, 178, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff5cf';
  ctx.beginPath();
  ctx.arc(925, 178, 34, 0, Math.PI * 2);
  ctx.fill();

  // Gentle falling snow specks across the story card
  const snowCoords: Array<[number, number, number, number]> = [
    [95, 240, 4, 0.55], [190, 120, 3, 0.45], [340, 78, 3.5, 0.5], [720, 92, 4, 0.55],
    [830, 260, 3, 0.45], [990, 340, 4.5, 0.5], [88, 520, 3.5, 0.4], [980, 680, 3.5, 0.45],
    [76, 860, 4, 0.45], [1005, 960, 4, 0.5], [94, 1180, 3.5, 0.45], [985, 1250, 4, 0.45],
    [120, 1520, 3.5, 0.4], [960, 1590, 3, 0.45], [220, 1810, 4, 0.4], [850, 1825, 3.5, 0.45],
  ];
  for (const [sx, sy, sr, sa] of snowCoords) {
    ctx.fillStyle = `rgba(255, 252, 244, ${sa})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle decorative four-point stars
  drawFourPointStar(ctx, 124, 150, 16, pal.accent);
  drawFourPointStar(ctx, 956, 275, 14, '#f3dfb1');
  drawFourPointStar(ctx, 132, 1340, 13, pal.accent);
  drawFourPointStar(ctx, 944, 1320, 17, '#f3dfb1');
  drawFourPointStar(ctx, 148, 560, 11, '#f3dfb1');
  drawFourPointStar(ctx, 932, 620, 12, pal.accent);

  // Outer warm gold frame
  ctx.strokeStyle = 'rgba(243, 223, 177, 0.46)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 48);
  ctx.stroke();

  // 2. Top live gift count pill
  const eyebrowText =
    params.totalGifts > 0
      ? `${params.totalGifts} ${params.totalGifts === 1 ? 'GIFT' : 'GIFTS'} HUNG · ${MEMORY_YEAR} -> ${WISH_YEAR}`
      : `${BRAND_MOTTO.toUpperCase()} · ${MEMORY_YEAR} -> ${WISH_YEAR}`;

  ctx.font = '700 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  const pillW = Math.min(820, Math.max(460, ctx.measureText(eyebrowText).width + 86));
  const pillH = 60;
  const pillX = (width - pillW) / 2;
  const pillY = 92;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.strokeStyle = 'rgba(228, 202, 144, 0.65)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f3dfb1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(eyebrowText, width / 2, pillY + pillH / 2);

  // 3. Big Viral Headline ("I got 30 gifts on my 2026 Wall!")
  const headlineText =
    params.headline.trim() ||
    buildWallPhotoStoryPresets(params.totalGifts, params.layoutKey)[0];
  const fontSize = headlineText.length > 36 ? 54 : 64;
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillStyle = '#fff9f2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const headlineLines = wrapLines(ctx, headlineText, 900, 2);
  let headlineY = 186;
  for (const line of headlineLines) {
    ctx.fillText(line, width / 2, headlineY);
    headlineY += fontSize * 1.15;
  }

  ctx.font = '600 28px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = '#c6dad3';
  ctx.fillText(
    `${params.recipientName}'s ${MEMORY_YEAR} keepsake · Secret notes stay private`,
    width / 2,
    headlineY + 10
  );

  // 4. Center Hero: Framed 3:4 ACTUAL DECORATED WALL PHOTO
  const stageW = 684;
  const stageH = 912; // Exact 3:4 ratio matching CuteWallStage
  const stageX = (width - stageW) / 2;
  const stageY = 420;
  const framePad = 14;

  // Outer frame glow & card
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.56)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  drawRoundedRect(
    ctx,
    stageX - framePad,
    stageY - framePad,
    stageW + framePad * 2,
    stageH + framePad * 2,
    46
  );
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(228, 202, 144, 0.8)';
  ctx.lineWidth = 3.5;
  drawRoundedRect(
    ctx,
    stageX - framePad,
    stageY - framePad,
    stageW + framePad * 2,
    stageH + framePad * 2,
    46
  );
  ctx.stroke();

  // Clip interior 3:4 wall scene
  ctx.save();
  drawRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
  ctx.clip();

  ctx.fillStyle = pal.mid;
  ctx.fillRect(stageX, stageY, stageW, stageH);

  const live3DImg =
    params.use3DSnapshot && params.snapshot3DDataUrl
      ? await loadImage(params.snapshot3DDataUrl)
      : null;

  if (live3DImg) {
    drawImageCover(ctx, live3DImg, stageX, stageY, stageW, stageH);

    // Subtle soft bottom vignette so badge stays crisp
    const botFade3d = ctx.createLinearGradient(0, stageY + stageH - 110, 0, stageY + stageH);
    botFade3d.addColorStop(0, 'rgba(8, 18, 34, 0)');
    botFade3d.addColorStop(1, 'rgba(8, 18, 34, 0.45)');
    ctx.fillStyle = botFade3d;
    ctx.fillRect(stageX, stageY + stageH - 110, stageW, 110);

    // Cute floating "3D LIVE" badge in top-right of the photo frame
    const badgeW = 132;
    const badgeH = 44;
    const badgeX = stageX + stageW - badgeW - 20;
    const badgeY = stageY + 20;
    ctx.fillStyle = 'rgba(10, 20, 38, 0.78)';
    ctx.strokeStyle = 'rgba(243, 223, 177, 0.85)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe599';
    ctx.font = '700 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3D WALL', badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
  } else {
    // Load 2D backdrop + topper SVG + up to 12 real gift charm SVGs in parallel
    const sceneSrc = SCENE_IMAGE_MAP[params.layoutKey] ?? SCENE_IMAGE_MAP.wish_tree;
    const [sceneImg, topperImg, ...charmImgs] = await Promise.all([
      loadImage(sceneSrc),
      svgElementToImage(params.topperSvg, 160),
      ...params.charmSvgs.map((el) => svgElementToImage(el, 140)),
    ]);

    if (sceneImg) {
      drawImageCover(ctx, sceneImg, stageX, stageY, stageW, stageH);
    }

    // Subtle top & bottom pine vignette matching live wall stage
    const topFade = ctx.createLinearGradient(0, stageY, 0, stageY + 120);
    topFade.addColorStop(0, 'rgba(11, 37, 34, 0.52)');
    topFade.addColorStop(1, 'rgba(11, 37, 34, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(stageX, stageY, stageW, 120);

    const botFade = ctx.createLinearGradient(0, stageY + stageH - 130, 0, stageY + stageH);
    botFade.addColorStop(0, 'rgba(11, 37, 34, 0)');
    botFade.addColorStop(1, 'rgba(11, 37, 34, 0.65)');
    ctx.fillStyle = botFade;
    ctx.fillRect(stageX, stageY + stageH - 130, stageW, 130);

    // Draw Cute Topper at calibrated SCENE_TOPPER_POSITION
    const topperPos = SCENE_TOPPER_POSITION[params.layoutKey] ?? SCENE_TOPPER_POSITION.wish_tree;
    if (topperImg) {
      const tSize = Math.round((topperPos.size / 390) * stageW * 1.04);
      const tx = stageX + (topperPos.x / 100) * stageW;
      const ty = stageY + (topperPos.y / 100) * stageH;
      ctx.save();
      ctx.shadowColor = 'rgba(4, 15, 13, 0.42)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(topperImg, tx - tSize / 2, ty - tSize / 2, tSize, tSize);
      ctx.restore();
    }

  // Draw up to 12 hanging gift charms + up to 4 grounded under-scene gift boxes
  const slots = SCENE_GIFT_SLOTS[params.layoutKey] ?? SCENE_GIFT_SLOTS.wish_tree;
  const floorSlots =
    SCENE_FLOOR_GIFT_SLOTS[params.layoutKey] ?? SCENE_FLOOR_GIFT_SLOTS.wish_tree;
  const charmSize = Math.round(stageW * 0.145); // ~99px crisp hanging charm
  const floorBoxSize = Math.round(stageW * 0.165); // ~113px plump grounded gift box

  let hangCursor = 0;
  let floorCursor = 0;

  for (let idx = 0; idx < params.pageGifts.length; idx += 1) {
    const gift = params.pageGifts[idx];
    const isFloor = isFloorGiftVariant(gift.ornament_variant);
    const slot = isFloor
      ? floorSlots[floorCursor % floorSlots.length]
      : slots[hangCursor % slots.length];
    if (isFloor) floorCursor += 1;
    else hangCursor += 1;

    const img = charmImgs[idx];
    const drawSize = isFloor ? floorBoxSize : charmSize;
    const gx = stageX + (slot.x / 100) * stageW;
    const gy = stageY + (slot.y / 100) * stageH;

    ctx.save();
    ctx.translate(gx, gy);

    if (img) {
      ctx.save();
      if (!isFloor && slot.tilt) {
        ctx.rotate((slot.tilt * Math.PI) / 180);
      }
      ctx.shadowColor = 'rgba(4, 15, 13, 0.42)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(
        img,
        -drawSize / 2,
        -drawSize / 2 - 8,
        drawSize,
        drawSize
      );
      ctx.restore();
    }

    // Frosted sender name pill beneath charm (flat 0deg, unless owner chose Hide friend names)
    if (!params.hideFriendNames) {
      const tag = getShortSenderTag(gift);
      const safeTag = tag.length > 13 ? `${tag.slice(0, 12)}...` : tag;
      ctx.font = '700 18px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      const tw = ctx.measureText(safeTag).width;
      const pw = Math.min(148, Math.max(58, tw + 26));
      const ph = 30;
      const py = drawSize / 2 - 12;

      ctx.fillStyle = 'rgba(21, 35, 44, 0.9)';
      ctx.strokeStyle = 'rgba(255, 248, 232, 0.42)';
      ctx.lineWidth = 1.8;
      drawRoundedRect(ctx, -pw / 2, py, pw, ph, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff9f2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(safeTag, 0, py + ph / 2 + 0.5);
    }

    ctx.restore();
  }

  // If the wall has more than 12 gifts (e.g. 30 gifts -> "+18 more gifts!"),
  // show a celebratory gold badge in the bottom-right corner of the wall photo!
  const remainingCount = Math.max(0, params.totalGifts - params.pageGifts.length);
  if (remainingCount > 0) {
    const moreLabel = `+${remainingCount} more ${remainingCount === 1 ? 'gift' : 'gifts'}!`;
    ctx.font = '800 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    const mw = ctx.measureText(moreLabel).width + 44;
    const mh = 50;
    const mx = stageX + stageW - mw - 22;
    const my = stageY + stageH - mh - 22;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    const badgeGrad = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
    badgeGrad.addColorStop(0, '#f3dfb1');
    badgeGrad.addColorStop(1, '#cfa048');
    ctx.fillStyle = badgeGrad;
    drawRoundedRect(ctx, mx, my, mw, mh, 999);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#fff9f2';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, mx, my, mw, mh, 999);
    ctx.stroke();

    ctx.fillStyle = '#0b2522';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(moreLabel, mx + mw / 2, my + mh / 2 + 1);
  }
  } // End 3D vs 2D wall branch

  ctx.restore(); // End wall clip

  // 5. Bottom Instagram Link Sticker Target Box + Scannable QR Code
  const boxX = 110;
  const boxY = 1408;
  const boxW = width - 220;
  const boxH = 266;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 249, 242, 0.08)';
  ctx.strokeStyle = 'rgba(228, 202, 144, 0.78)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 34);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  let qrDrawn = false;
  if (params.includeQr && params.shareUrl) {
    try {
      const qrUrl = await QRCode.toDataURL(params.shareUrl, {
        width: 196,
        margin: 1,
        color: { dark: '#0b2522', light: '#fff9f2' },
      });
      const qrImg = await loadImage(qrUrl);
      if (qrImg) {
        const qBox = 184;
        const qx = boxX + boxW - qBox - 34;
        const qy = boxY + (boxH - qBox) / 2;
        ctx.fillStyle = '#fff9f2';
        drawRoundedRect(ctx, qx, qy, qBox, qBox, 24);
        ctx.fill();
        ctx.drawImage(qrImg, qx + 12, qy + 12, qBox - 24, qBox - 24);
        qrDrawn = true;
      }
    } catch {
      qrDrawn = false;
    }
  }

  const textAnchorX = qrDrawn ? boxX + 44 : width / 2;
  ctx.textAlign = qrDrawn ? 'left' : 'center';
  ctx.textBaseline = 'middle';

  // Red CTA pill inside Link Sticker target box
  const ctaPillText = 'PASTE LINK STICKER HERE';
  ctx.font = '800 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  const ctaW = ctx.measureText(ctaPillText).width + 52;
  const ctaH = 56;
  const ctaX = qrDrawn ? textAnchorX : (width - ctaW) / 2;
  const ctaY = boxY + 56;

  ctx.fillStyle = '#c74449';
  drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 999);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(ctaPillText, ctaX + ctaW / 2, ctaY + ctaH / 2 + 1);

  ctx.textAlign = qrDrawn ? 'left' : 'center';
  ctx.fillStyle = '#fff9f2';
  ctx.font = '700 32px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('Hang a free gift before 2027!', textAnchorX, boxY + 158);

  ctx.fillStyle = '#c6dad3';
  ctx.font = '600 23px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('No sign-up needed · Free shining gifts', textAnchorX, boxY + 206);

  // 6. Inviting Viral Footer Domain Mark
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3dfb1';
  ctx.font = '700 25px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`Make your own free 3D wall · ${params.displayDomain}`, width / 2, 1756);
  ctx.fillStyle = '#9db7ae';
  ctx.font = '600 21px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`${BRAND_NAME} · 3D Tree, Fairy Wall & Gift House`, width / 2, 1796);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Could not encode Story PNG'));
      },
      'image/png'
    );
  });

  return {
    blob,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

export function WallPhotoStoryModal({
  open,
  onClose,
  recipientName,
  slug,
  layoutKey,
  topperKey = 'star',
  contributions,
  initialPage = 0,
  isSample = false,
  snapshot3DDataUrl = null,
  snapshot3DLayout,
  mood,
  onRequest3DScene,
}: WallPhotoStoryModalProps) {
  const [selectedLayout, setSelectedLayout] = React.useState<LayoutKey>(layoutKey);
  const [viewMode, setViewMode] = React.useState<'cute' | 'newyear2027' | '3d' | '2d'>(
    contributions.length === 0 ? 'cute' : '3d'
  );
  const [page, setPage] = React.useState(initialPage);
  const [hideFriendNames, setHideFriendNames] = React.useState(false);
  const [headline, setHeadline] = React.useState(() =>
    contributions.length === 0
      ? getCuteAiStoryHeadline(layoutKey)
      : buildWallPhotoStoryPresets(contributions.length, layoutKey)[0]
  );
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [rendering, setRendering] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState<'share' | 'download' | null>(
    null
  );
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [linkCopied, setLinkCopied] = React.useState(false);
  const [clientOrigin, setClientOrigin] = React.useState('');

  const svgStagingRef = React.useRef<HTMLDivElement | null>(null);
  const wasOpenRef = React.useRef(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setClientOrigin(window.location.origin);
    }
  }, []);

  // Only reset modal fields when transitioning from closed -> open (never wipe user's mode choice mid-session!)
  React.useEffect(() => {
    if (open && !wasOpenRef.current) {
      const initialMode: 'cute' | '3d' | '2d' =
        contributions.length === 0
          ? 'cute'
          : snapshot3DDataUrl || onRequest3DScene
            ? '3d'
            : '2d';
      setSelectedLayout(layoutKey);
      setViewMode(initialMode);
      setPage(initialPage);
      setHeadline(
        initialMode === 'cute'
          ? getCuteAiStoryHeadline(layoutKey)
          : buildWallPhotoStoryPresets(contributions.length, layoutKey)[0]
      );
      setStatusMessage(null);
      setLinkCopied(false);
      if (initialMode === '3d' && !snapshot3DDataUrl && onRequest3DScene) {
        onRequest3DScene(layoutKey);
      }
    }
    wasOpenRef.current = open;
  }, [open, layoutKey, initialPage, contributions.length, snapshot3DDataUrl, onRequest3DScene]);

  const { hangingGifts, floorGifts } = React.useMemo(() => {
    const hang: PublicContributionDTO[] = [];
    const floor: PublicContributionDTO[] = [];
    for (const item of contributions) {
      if (isFloorGiftVariant(item.ornament_variant)) {
        floor.push(item);
      } else {
        hang.push(item);
      }
    }
    return { hangingGifts: hang, floorGifts: floor };
  }, [contributions]);

  const totalGifts = contributions.length;
  const totalPages = Math.max(
    1,
    Math.ceil(hangingGifts.length / GIFTS_PER_STAGE_PAGE),
    Math.ceil(floorGifts.length / FLOOR_GIFTS_PER_STAGE_PAGE)
  );
  const safePage = Math.max(0, Math.min(page, totalPages - 1));

  const pageGifts = React.useMemo(() => {
    const hangSlice = hangingGifts.slice(
      safePage * GIFTS_PER_STAGE_PAGE,
      (safePage + 1) * GIFTS_PER_STAGE_PAGE
    );
    const floorSlice = floorGifts.slice(
      safePage * FLOOR_GIFTS_PER_STAGE_PAGE,
      (safePage + 1) * FLOOR_GIFTS_PER_STAGE_PAGE
    );
    return [...hangSlice, ...floorSlice];
  }, [hangingGifts, floorGifts, safePage]);

  const presets = React.useMemo(
    () => buildWallPhotoStoryPresets(totalGifts, selectedLayout),
    [totalGifts, selectedLayout]
  );

  const shareUrl = React.useMemo(() => {
    const targetPath = isSample ? '/sample' : `/w/${slug}`;
    return buildWallAbsoluteUrl(targetPath, clientOrigin);
  }, [isSample, slug, clientOrigin]);

  const displayDomain = React.useMemo(
    () => shareUrl.replace(/^https?:\/\//, '').split('/')[0] || 'decomywall.mylittlepet.in',
    [shareUrl]
  );

  const effectiveSnapshotLayout = snapshot3DLayout ?? layoutKey;
  const hasMatching3DSnapshot =
    Boolean(snapshot3DDataUrl) && effectiveSnapshotLayout === selectedLayout;
  const waitingFor3DSnapshot =
    viewMode === '3d' && !hasMatching3DSnapshot && Boolean(onRequest3DScene);
  const effectiveUse3D = viewMode === '3d' && Boolean(snapshot3DDataUrl);
  const isCuteAiMode = viewMode === 'cute';
  const isNewYear2027Mode = viewMode === 'newyear2027';

  const generateCurrentCanvas = React.useCallback(async () => {
    const container = svgStagingRef.current;
    const topperSvg =
      (container?.querySelector('[data-story-topper="true"] svg') as SVGSVGElement | null) ??
      null;
    const charmSvgs = pageGifts.map(
      (_, idx) =>
        (container?.querySelector(
          `[data-story-charm="${idx}"] svg`
        ) as SVGSVGElement | null) ?? null
    );

    return renderWallPhotoStoryCanvas({
      recipientName,
      layoutKey: selectedLayout,
      totalGifts,
      pageGifts,
      headline,
      hideFriendNames,
      shareUrl,
      includeQr: !isSample,
      displayDomain,
      topperSvg,
      charmSvgs,
      mood,
      use3DSnapshot: effectiveUse3D,
      snapshot3DDataUrl,
      cuteAiMode: isCuteAiMode,
      newYear2027Mode: isNewYear2027Mode,
    });
  }, [
    recipientName,
    selectedLayout,
    totalGifts,
    pageGifts,
    headline,
    hideFriendNames,
    shareUrl,
    isSample,
    displayDomain,
    mood,
    effectiveUse3D,
    snapshot3DDataUrl,
    isCuteAiMode,
    isNewYear2027Mode,
  ]);

  // Re-render live 9:16 preview whenever options change while modal is open
  React.useEffect(() => {
    if (!open) return;
    if (waitingFor3DSnapshot) {
      setRendering(true);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setRendering(true);
      void generateCurrentCanvas()
        .then(({ dataUrl }) => {
          if (!cancelled) setPreviewUrl(dataUrl);
        })
        .catch(() => {
          if (!cancelled) setPreviewUrl(null);
        })
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    }, 100);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, waitingFor3DSnapshot, generateCurrentCanvas]);

  const fileSlug = buildSafeFileSlug(recipientName, 'my-wall');
  const filename = `deco-my-wall-${fileSlug}-${totalGifts}-gifts-story.png`;

  const handleShare = async () => {
    setBusyAction('share');
    setStatusMessage(null);
    try {
      const { blob } = await generateCurrentCanvas();
      const result = await shareStoryImageBlob({
        blob,
        filename,
        title: headline.trim() || presets[0],
        text: `${headline.trim() || presets[0]} ${shareUrl}`,
        linkToCopy: shareUrl,
      });

      if (result.linkCopied) setLinkCopied(true);
      if (result.outcome === 'shared') {
        setStatusMessage(
          result.linkCopied
            ? 'Opened share sheet & copied your wall link! Choose Instagram Stories and paste your Link Sticker.'
            : 'Opened share sheet! Choose Instagram Stories and add your Link Sticker.'
        );
      } else if (result.outcome === 'downloaded') {
        setStatusMessage(
          result.linkCopied
            ? 'Saved your 9:16 wall photo & copied your wall link! Upload to Instagram Story and paste the Link Sticker.'
            : 'Saved your 9:16 wall photo! Copy your wall link below for the Instagram Link Sticker.'
        );
      }
    } catch {
      setStatusMessage('Could not create your wall photo right now. Please try saving again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownload = async () => {
    setBusyAction('download');
    setStatusMessage(null);
    try {
      const { blob } = await generateCurrentCanvas();
      downloadBlobAsPng(blob, filename);
      setStatusMessage(
        'Saved your 9:16 Wall Photo PNG! Upload it to Instagram Story and paste your Link Sticker.'
      );
    } catch {
      setStatusMessage('Could not save your wall photo right now.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share My Wall Photo on Instagram"
      description={
        totalGifts > 0
          ? `Show off your ${totalGifts} hanging ${totalGifts === 1 ? 'gift' : 'gifts'} as a 9:16 Instagram Story photo — all secret messages stay hidden!`
          : 'Export your decorated 9:16 wall photo for Instagram Story with a Link Sticker target.'
      }
      size="md"
      footer={
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Hidden offscreen SVG staging container so canvas draws the EXACT real topper & hanging gift charms */}
        {open ? (
          <div
            ref={svgStagingRef}
            aria-hidden="true"
            className="pointer-events-none fixed -left-[9999px] -top-[9999px] opacity-0"
          >
            <div data-story-topper="true">
              <CuteTopper topperKey={topperKey ?? 'star'} size={96} animated={false} />
            </div>
            {pageGifts.map((gift, idx) => {
              const meta = getOrnamentMeta(gift.ornament_variant);
              return (
                <div key={gift.id} data-story-charm={String(idx)}>
                  <CuteGiftCharm
                    variant={gift.ornament_variant}
                    size={96}
                    shining={Boolean(meta.isShining)}
                    animated={false}
                  />
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Live 9:16 Decorated Wall Photo Preview */}
        <div className="flex justify-center">
          <div className="relative w-[198px] aspect-[9/16] overflow-hidden rounded-[22px] border border-[var(--yw-border-strong)] bg-[#0b2522] shadow-[0_18px_36px_-12px_rgba(0,0,0,0.5)]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`9:16 Instagram Story photo of ${recipientName}'s wall with ${totalGifts} gifts`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs text-[#c2d4cd]">
                Rendering your wall photo...
              </div>
            )}
            {rendering ? (
              <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-[#f3dfb1]">
                Updating...
              </span>
            ) : null}
          </div>
        </div>

        {/* Cute AI / 3D / 2D Story & Reel Card Switcher + Scene Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center gap-1 rounded-full border border-[#d2b579]/45 bg-[#0b2522]/90 p-1"
            role="group"
            aria-label="Choose Cute AI, 3D, or 2D style for 9:16 Story and Reel"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'cute'}
              onClick={() => {
                setViewMode('cute');
                if (presets.includes(headline) || !headline.trim()) {
                  setHeadline(getCuteAiStoryHeadline(selectedLayout));
                }
              }}
              className={[
                'rounded-full px-2.5 py-1 text-xs font-bold transition-colors',
                viewMode === 'cute'
                  ? 'bg-[#ff4364] text-white shadow-xs'
                  : 'text-[#c2d4cd] hover:text-white',
              ].join(' ')}
            >
              Cute AI
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'newyear2027'}
              onClick={() => {
                setViewMode('newyear2027');
                setHeadline(getNewYearCardHeadline(recipientName, false));
              }}
              className={[
                'rounded-full px-2.5 py-1 text-xs font-bold transition-colors',
                viewMode === 'newyear2027'
                  ? 'bg-[#e9b44c] text-[#081a17] shadow-xs'
                  : 'text-[#f3dfb1] hover:text-white',
              ].join(' ')}
            >
              2027
            </button>
            {snapshot3DDataUrl || onRequest3DScene ? (
              <button
                type="button"
                aria-pressed={viewMode === '3d'}
                onClick={() => {
                  setViewMode('3d');
                  onRequest3DScene?.(selectedLayout);
                }}
                className={[
                  'rounded-full px-2.5 py-1 text-xs font-bold transition-colors',
                  viewMode === '3d'
                    ? 'bg-[#e4ca90] text-[#081a17] shadow-xs'
                    : 'text-[#c2d4cd] hover:text-white',
                ].join(' ')}
              >
                3D PNG
              </button>
            ) : null}
            <button
              type="button"
              aria-pressed={viewMode === '2d'}
              onClick={() => setViewMode('2d')}
              className={[
                'rounded-full px-2.5 py-1 text-xs font-bold transition-colors',
                viewMode === '2d'
                  ? 'bg-[#e4ca90] text-[#081a17] shadow-xs'
                  : 'text-[#c2d4cd] hover:text-white',
              ].join(' ')}
            >
              2D PNG
            </button>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-full border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-1"
            role="group"
            aria-label="Choose scene for wall photo"
          >
            {SCENE_OPTIONS.map(({ key, label, Icon }) => {
              const active = selectedLayout === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    const prevDefault = buildWallPhotoStoryPresets(
                      totalGifts,
                      selectedLayout
                    )[0];
                    const prevCute = getCuteAiStoryHeadline(selectedLayout);
                    setSelectedLayout(key);
                    if (viewMode === '3d') {
                      onRequest3DScene?.(key);
                    }
                    if (
                      headline === prevDefault ||
                      headline === prevCute ||
                      presets.includes(headline)
                    ) {
                      setHeadline(
                        viewMode === 'cute'
                          ? getCuteAiStoryHeadline(key)
                          : buildWallPhotoStoryPresets(totalGifts, key)[0]
                      );
                    }
                  }}
                  className={[
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-[var(--yw-accent)] text-white shadow-xs'
                      : 'text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)]',
                  ].join(' ')}
                >
                  <Icon size={12} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {totalPages > 1 ? (
            <div className="inline-flex items-center gap-1 text-xs">
              <span className="text-[var(--yw-ink-muted)] font-medium">Page:</span>
              {Array.from({ length: totalPages }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-pressed={safePage === idx}
                  onClick={() => setPage(idx)}
                  className={[
                    'h-7 min-w-[28px] rounded-full border px-2 text-xs font-semibold tabular-nums transition-colors',
                    safePage === idx
                      ? 'border-[var(--yw-accent)] bg-[var(--yw-accent)] text-white'
                      : 'border-[var(--yw-border)] bg-[var(--yw-surface)] text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)]',
                  ].join(' ')}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Editable Story Headline + 1-Tap Viral Presets */}
        <div className="space-y-2">
          <Input
            id="wall-photo-story-headline"
            name="storyHeadline"
            label="Story headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            maxLength={80}
            placeholder={presets[0]}
          />

          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setHeadline(preset)}
                className="rounded-full border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--yw-ink)] hover:border-[var(--yw-accent)] transition-colors text-left"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <Toggle
          label="Hide friend names on Story photo"
          description="Shows all your cute hanging gift charms without friend name tags."
          checked={hideFriendNames}
          onChange={setHideFriendNames}
        />

        {/* Primary 1-Tap Actions */}
        <div className="space-y-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            fullWidth
            loading={busyAction === 'share'}
            loadingText="Preparing wall photo..."
            disabled={busyAction !== null}
            leftIcon={<ShareIcon size={15} />}
            onClick={() => void handleShare()}
          >
            Share Wall Photo to Instagram Story
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              fullWidth
              loading={busyAction === 'download'}
              loadingText="Saving..."
              disabled={busyAction !== null}
              leftIcon={<DownloadIcon size={14} />}
              onClick={() => void handleDownload()}
            >
              Save 9:16 PNG
            </Button>
            <CopyButton
              text={shareUrl}
              label="Copy Sticker Link"
              copiedLabel="Copied!"
              variant="gold"
              size="sm"
              fullWidth
            />
          </div>

          {statusMessage ? (
            <p
              role="status"
              className="text-center text-xs font-medium text-[var(--yw-mint)] leading-snug"
            >
              <SparkIcon size={12} className="inline mr-1" />
              {statusMessage}
            </p>
          ) : null}
        </div>

        <InstagramStoryGuide tone="paper" linkCopied={linkCopied} />
      </div>
    </Modal>
  );
}
