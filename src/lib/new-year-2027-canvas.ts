'use client';

import QRCode from 'qrcode';
import { BRAND_MOTTO, WISH_YEAR } from '@/config/brand';
import {
  getNewYearCardHeadline,
  NEW_YEAR_2027_ART_PATH,
} from '@/lib/new-year-2027';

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

export interface RenderNewYear2027CardParams {
  recipientName: string;
  giftCount: number;
  headline?: string;
  isMidnightReached: boolean;
  shareUrl: string;
  displayDomain: string;
  includeQr?: boolean;
}

/**
 * Renders a crisp, clean 9:16 (1080x1920) Cute 2027 New Year Story / Chat Card
 * 100% client-side in the browser (0 ms Vercel Fluid Active CPU).
 */
export async function renderNewYear2027StoryCanvas(
  params: RenderNewYear2027CardParams
): Promise<{ blob: Blob; dataUrl: string }> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  const bgHex = '#08271f';
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  // Full-bleed bespoke 3D clay Cute 2027 artwork seamlessly blended into #08271f
  const artImg = await loadImage(NEW_YEAR_2027_ART_PATH);
  if (artImg) {
    ctx.save();
    drawImageCover(ctx, artImg, 0, 0, width, height);

    // Gentle top & bottom readability veil so typography stays super crisp
    const topVeil = ctx.createLinearGradient(0, 0, 0, 540);
    topVeil.addColorStop(0, 'rgba(8, 39, 31, 0.86)');
    topVeil.addColorStop(0.62, 'rgba(8, 39, 31, 0.42)');
    topVeil.addColorStop(1, 'rgba(8, 39, 31, 0)');
    ctx.fillStyle = topVeil;
    ctx.fillRect(0, 0, width, 540);

    const botVeil = ctx.createLinearGradient(0, 1340, 0, height);
    botVeil.addColorStop(0, 'rgba(8, 39, 31, 0)');
    botVeil.addColorStop(0.42, 'rgba(8, 39, 31, 0.56)');
    botVeil.addColorStop(1, 'rgba(8, 39, 31, 0.92)');
    ctx.fillStyle = botVeil;
    ctx.fillRect(0, 1340, width, height - 1340);
    ctx.restore();
  } else {
    // Pure vector fallback if artwork hasn't loaded yet
    const halo = ctx.createRadialGradient(width / 2, 960, 60, width / 2, 960, 560);
    halo.addColorStop(0, 'rgba(255, 226, 148, 0.28)');
    halo.addColorStop(1, 'rgba(8, 39, 31, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.font = '800 260px Fredoka, "Nunito", system-ui, sans-serif';
    const goldGrad = ctx.createLinearGradient(220, 820, 860, 1080);
    goldGrad.addColorStop(0, '#fff7dc');
    goldGrad.addColorStop(0.5, '#ffe08a');
    goldGrad.addColorStop(1, '#d89b3c');
    ctx.fillStyle = goldGrad;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(WISH_YEAR), width / 2, 960);
    ctx.restore();
  }

  // Subtle golden corner sparkle accents
  drawFourPointStar(ctx, 118, 224, 13, 'rgba(255, 232, 168, 0.78)');
  drawFourPointStar(ctx, 962, 246, 15, 'rgba(255, 232, 168, 0.82)');
  drawFourPointStar(ctx, 116, 1445, 11, 'rgba(255, 178, 198, 0.72)');
  drawFourPointStar(ctx, 966, 1435, 13, 'rgba(156, 240, 212, 0.72)');

  // 1. Signature Brand Mark: "Deco My Wall" + curved coral swoosh + 3 tiny coral rays
  const brandY = 148;
  ctx.save();
  ctx.font = '800 54px Fredoka, "Nunito", system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(BRAND_MOTTO, width / 2, brandY);
  const brandW = ctx.measureText(BRAND_MOTTO).width;

  ctx.strokeStyle = '#ff4364';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width / 2 - brandW / 2 + 6, brandY + 40);
  ctx.quadraticCurveTo(width / 2, brandY + 25, width / 2 + brandW / 2 - 6, brandY + 38);
  ctx.stroke();

  const sx = width / 2 + brandW / 2 + 20;
  const sy = brandY - 6;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 10);
  ctx.lineTo(sx + 16, sy - 26);
  ctx.moveTo(sx + 6, sy + 2);
  ctx.lineTo(sx + 28, sy - 3);
  ctx.moveTo(sx + 4, sy + 14);
  ctx.lineTo(sx + 24, sy + 20);
  ctx.stroke();
  ctx.restore();

  // 2. Clean Cute Headline ("Wish Maya a Happy 2027!" / "Happy 2027, Maya!")
  const headlineText =
    params.headline?.trim() ||
    getNewYearCardHeadline(params.recipientName, params.isMidnightReached);
  const hlSize = headlineText.length > 26 ? 68 : 82;
  ctx.save();
  ctx.font = `800 ${hlSize}px Fredoka, "Nunito", system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 12, 9, 0.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  const lines = wrapLines(ctx, headlineText, 920, 2);
  let hy = 236;
  for (const line of lines) {
    ctx.fillText(line, width / 2, hy);
    hy += hlSize * 1.12;
  }
  ctx.restore();

  // 3. Single minimal frosted teaser pill (zero paragraph clutter!)
  const teaserLabel =
    params.giftCount > 0
      ? `${params.giftCount} ${params.giftCount === 1 ? 'gift' : 'gifts'} waiting · Add yours`
      : params.isMidnightReached
        ? `Send a free ${WISH_YEAR} wish!`
        : `Free secret gifts · Opens ${WISH_YEAR}`;

  ctx.font = '700 28px Fredoka, system-ui, -apple-system, sans-serif';
  const teaserW = Math.min(760, ctx.measureText(teaserLabel).width + 72);
  const teaserH = 58;
  const teaserX = (width - teaserW) / 2;
  const teaserY = hy + 20;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 249, 242, 0.11)';
  ctx.strokeStyle = 'rgba(243, 223, 177, 0.58)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, teaserX, teaserY, teaserW, teaserH, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5e3b3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(teaserLabel, width / 2, teaserY + teaserH / 2 + 1);
  ctx.restore();

  // 4. Bottom Coral CTA Pill ("Send a 2027 wish ->")
  const pillW = 620;
  const pillH = 110;
  const pillX = (width - pillW) / 2;
  const pillY = 1488;

  ctx.save();
  ctx.shadowColor = 'rgba(255, 67, 100, 0.45)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY + pillH);
  pillGrad.addColorStop(0, '#ff4b6e');
  pillGrad.addColorStop(1, '#e62e52');
  ctx.fillStyle = pillGrad;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font = '700 42px Fredoka, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ctaText = `Send a ${WISH_YEAR} wish`;
  const ctaW = ctx.measureText(ctaText).width;
  const textCenterX = width / 2 - 22;
  const pillMidY = pillY + pillH / 2 + 2;
  ctx.fillText(ctaText, textCenterX, pillMidY);

  const ax = textCenterX + ctaW / 2 + 22;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, pillMidY);
  ctx.lineTo(ax + 26, pillMidY);
  ctx.moveTo(ax + 15, pillMidY - 11);
  ctx.lineTo(ax + 27, pillMidY);
  ctx.lineTo(ax + 15, pillMidY + 11);
  ctx.stroke();
  ctx.restore();

  // 5. Minimal dashed Instagram Link Sticker slot + optional tiny QR
  const stickerY = 1648;
  if (params.includeQr && params.shareUrl) {
    try {
      const qrUrl = await QRCode.toDataURL(params.shareUrl, {
        width: 148,
        margin: 1,
        color: { dark: '#08271f', light: '#fff9f2' },
      });
      const qrImg = await loadImage(qrUrl);
      if (qrImg) {
        const boxW = 720;
        const boxH = 148;
        const boxX = (width - boxW) / 2;

        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.strokeStyle = 'rgba(243, 223, 177, 0.48)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        drawRoundedRect(ctx, boxX, stickerY, boxW, boxH, 30);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const qSize = 114;
        const qx = boxX + boxW - qSize - 20;
        const qy = stickerY + (boxH - qSize) / 2;
        ctx.fillStyle = '#fff9f2';
        drawRoundedRect(ctx, qx, qy, qSize, qSize, 18);
        ctx.fill();
        ctx.drawImage(qrImg, qx + 8, qy + 8, qSize - 16, qSize - 16);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f5e3b3';
        ctx.font = '700 28px Fredoka, system-ui, sans-serif';
        ctx.fillText('Paste Link Sticker here', boxX + 36, stickerY + 54);
        ctx.fillStyle = '#cde0d7';
        ctx.font = '600 24px Fredoka, system-ui, sans-serif';
        ctx.fillText(params.displayDomain, boxX + 36, stickerY + 98);
      }
    } catch {
      // Fallback below
    }
  } else {
    ctx.font = '600 34px Fredoka, system-ui, sans-serif';
    ctx.fillStyle = '#cde0d7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(params.displayDomain, width / 2, stickerY + 56);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Could not encode 2027 Story PNG'));
      },
      'image/png'
    );
  });

  return {
    blob,
    dataUrl: canvas.toDataURL('image/png'),
  };
}
