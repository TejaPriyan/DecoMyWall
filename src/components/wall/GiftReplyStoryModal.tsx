"use client";

import * as React from "react";
import QRCode from "qrcode";
import { DownloadIcon, ShareIcon, SparkIcon } from "@/components/artwork";
import { Button, Modal, Textarea, Toggle } from "@/components/ui";
import {
  BRAND_MOTTO,
  BRAND_NAME,
  getOrnamentMeta,
  getSceneShareLabel,
  MEMORY_YEAR,
  WISH_YEAR,
} from "@/config/brand";
import {
  buildSafeFileSlug,
  downloadBlobAsPng,
  shareStoryImageBlob,
} from "@/lib/story-share-client";
import type { LayoutKey, PublicContributionDTO } from "@/types/yearwoven";
import { InstagramStoryGuide } from "./InstagramStorySharePanel";
import { buildWallAbsoluteUrl, getContributorLabel } from "./wall-utils";

export interface GiftReplyStoryModalProps {
  open: boolean;
  onClose: () => void;
  contribution: PublicContributionDTO | null;
  recipientName: string;
  slug: string;
  layoutKey?: LayoutKey;
  isSample?: boolean;
}

const REPLY_SUGGESTIONS = [
  "Thank you so much! Wishing you the happiest 2027 too!",
  "Aww this made my whole 2026!",
  "Counting down to 2027 — let's definitely do this!",
] as const;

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

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.replace(/\r/g, "").split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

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
    if (lines.length >= maxLines) break;
  }

  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}...`).width > maxWidth && last.length > 4) {
      last = last.slice(0, -1).trimEnd();
    }
    if (text.length > lines.join(" ").length) {
      lines[maxLines - 1] = `${last}...`;
    }
  }

  return lines.slice(0, maxLines);
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderReplyStoryCanvasPng(params: {
  recipientName: string;
  senderLabel: string;
  ornamentLabel: string;
  sceneLabel: string;
  noteExcerpt: string;
  wishExcerpt: string;
  replyText: string;
  shareUrl: string;
  includeQr: boolean;
  displayDomain: string;
}): Promise<{ blob: Blob; dataUrl: string }> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable");
  }

  // Background deep evergreen + soft warm glows
  ctx.fillStyle = "#0b2522";
  ctx.fillRect(0, 0, width, height);

  const goldGlow = ctx.createRadialGradient(240, 280, 40, 240, 280, 620);
  goldGlow.addColorStop(0, "rgba(210, 181, 121, 0.25)");
  goldGlow.addColorStop(1, "rgba(11, 37, 34, 0)");
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, width, height);

  const coralGlow = ctx.createRadialGradient(840, 1540, 40, 840, 1540, 620);
  coralGlow.addColorStop(0, "rgba(199, 68, 73, 0.26)");
  coralGlow.addColorStop(1, "rgba(11, 37, 34, 0)");
  ctx.fillStyle = coralGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative stars
  drawFourPointStar(ctx, 130, 155, 16, "#e4ca90");
  drawFourPointStar(ctx, 945, 220, 14, "#f3dfb1");
  drawFourPointStar(ctx, 165, 1440, 12, "#e4ca90");
  drawFourPointStar(ctx, 920, 1360, 18, "#f3dfb1");

  // Outer warm gold frame
  ctx.strokeStyle = "rgba(210, 181, 121, 0.44)";
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 38, 38, width - 76, height - 76, 48);
  ctx.stroke();

  // Top Pill Badge
  const pillW = 540;
  const pillH = 62;
  const pillX = (width - pillW) / 2;
  const pillY = 104;
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.strokeStyle = "rgba(228, 202, 144, 0.62)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e4ca90";
  ctx.font = "700 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `${BRAND_MOTTO.toUpperCase()} · ${MEMORY_YEAR} -> ${WISH_YEAR}`,
    width / 2,
    pillY + pillH / 2
  );

  // Header Title
  ctx.fillStyle = "#fff9f2";
  ctx.font = "800 54px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`On ${params.recipientName}'s ${params.sceneLabel}`, width / 2, 240);

  // Main NGL-style Gift Stationery Bubble Card
  const cardX = 86;
  const cardY = 310;
  const cardW = width - 172;
  const cardH = 820;

  // Card shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = "#fff9f2";
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fill();
  ctx.restore();

  // Card header strip
  ctx.fillStyle = "#c74449";
  drawRoundedRect(ctx, cardX, cardY, cardW, 118, 40);
  ctx.fill();
  ctx.fillRect(cardX, cardY + 70, cardW, 48);

  ctx.fillStyle = "#fff9f2";
  ctx.textAlign = "left";
  ctx.font = "700 30px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${params.ornamentLabel} gift`, cardX + 46, cardY + 62);

  ctx.fillStyle = "#fce7e8";
  ctx.textAlign = "right";
  ctx.font = "600 25px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(params.senderLabel, cardX + cardW - 46, cardY + 62);

  // Ruled paper lines
  ctx.strokeStyle = "rgba(51, 37, 44, 0.08)";
  ctx.lineWidth = 2;
  for (let ly = cardY + 190; ly < cardY + cardH - 40; ly += 64) {
    ctx.beginPath();
    ctx.moveTo(cardX + 42, ly);
    ctx.lineTo(cardX + cardW - 42, ly);
    ctx.stroke();
  }

  // Friend message text inside stationery bubble
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  let cursorY = cardY + 162;

  if (params.noteExcerpt) {
    ctx.fillStyle = "#8a5a44";
    ctx.font = "700 21px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`${MEMORY_YEAR} MEMORY`, cardX + 48, cursorY);
    cursorY += 38;

    ctx.fillStyle = "#33252c";
    ctx.font = "600 36px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    const memLines = wrapCanvasLines(ctx, params.noteExcerpt, cardW - 96, 6);
    for (const line of memLines) {
      ctx.fillText(line, cardX + 48, cursorY);
      cursorY += 50;
    }
    cursorY += 28;
  }

  if (params.wishExcerpt) {
    const wishBoxH = Math.min(260, cardY + cardH - cursorY - 34);
    if (wishBoxH >= 140) {
      ctx.fillStyle = "#fdf1e6";
      ctx.strokeStyle = "#e8d2be";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, cardX + 40, cursorY, cardW - 80, wishBoxH, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#c74449";
      ctx.font = "700 21px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(`WISH FOR ${WISH_YEAR}`, cardX + 68, cursorY + 28);

      ctx.fillStyle = "#33252c";
      ctx.font = "600 33px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
      const wishLines = wrapCanvasLines(ctx, params.wishExcerpt, cardW - 136, 4);
      let wy = cursorY + 66;
      for (const line of wishLines) {
        ctx.fillText(line, cardX + 68, wy);
        wy += 44;
      }
    }
  }

  // Owner Reply Bubble (NGL Answer Card)
  const replyY = 1170;
  const replyH = 290;
  ctx.fillStyle = "#12332d";
  ctx.strokeStyle = "rgba(228, 202, 144, 0.78)";
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, cardX, replyY, cardW, replyH, 36);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e4ca90";
  ctx.font = "700 23px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    `${params.recipientName.toUpperCase()}'S REPLY`,
    cardX + 44,
    replyY + 34
  );

  const effectiveReply =
    params.replyText.trim() ||
    `Thank you for decorating my ${params.sceneLabel}! Send me a gift too!`;
  ctx.fillStyle = "#fff9f2";
  ctx.font = "700 38px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  const replyLines = wrapCanvasLines(ctx, effectiveReply, cardW - 88, 3);
  let ry = replyY + 84;
  for (const line of replyLines) {
    ctx.fillText(line, cardX + 44, ry);
    ry += 54;
  }

  // Bottom Link Sticker Zone + Optional QR
  const stickerY = 1510;
  const stickerH = 228;
  ctx.save();
  ctx.fillStyle = "rgba(255, 249, 242, 0.08)";
  ctx.strokeStyle = "rgba(228, 202, 144, 0.75)";
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  drawRoundedRect(ctx, cardX, stickerY, cardW, stickerH, 32);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  let qrImg: HTMLImageElement | null = null;
  if (params.includeQr && params.shareUrl) {
    try {
      const qrData = await QRCode.toDataURL(params.shareUrl, {
        width: 170,
        margin: 1,
        color: { dark: "#0b2522", light: "#fff9f2" },
      });
      qrImg = await loadImageElement(qrData);
    } catch {
      qrImg = null;
    }
  }

  const textCenterX = qrImg ? cardX + 350 : width / 2;
  ctx.textAlign = qrImg ? "left" : "center";
  const pillBoxX = qrImg ? cardX + 42 : (width - 540) / 2;

  ctx.fillStyle = "#c74449";
  drawRoundedRect(ctx, pillBoxX, stickerY + 42, 540, 62, 999);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(
    "TAP HERE — PASTE LINK STICKER",
    qrImg ? pillBoxX + 36 : textCenterX,
    stickerY + 73
  );

  ctx.fillStyle = "#f3dfb1";
  ctx.font = "600 26px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    `Deco ${params.recipientName}'s wall & wish me a New Year!`,
    qrImg ? pillBoxX + 6 : textCenterX,
    stickerY + 150
  );

  if (qrImg) {
    const qrBoxSize = 152;
    const qrX = cardX + cardW - qrBoxSize - 38;
    const qrY = stickerY + (stickerH - qrBoxSize) / 2;
    ctx.fillStyle = "#fff9f2";
    drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 22);
    ctx.fill();
    ctx.drawImage(qrImg, qrX + 12, qrY + 12, qrBoxSize - 24, qrBoxSize - 24);
  }

  // Footer domain
  ctx.textAlign = "center";
  ctx.fillStyle = "#9db7ae";
  ctx.font = "600 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${BRAND_NAME} · ${params.displayDomain}`, width / 2, 1810);

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not encode reply PNG"))),
      "image/png"
    );
  });

  return { blob, dataUrl };
}

export function GiftReplyStoryModal({
  open,
  onClose,
  contribution,
  recipientName,
  slug,
  layoutKey = "wish_tree",
  isSample = false,
}: GiftReplyStoryModalProps) {
  const [replyText, setReplyText] = React.useState("");
  const [hideSender, setHideSender] = React.useState(false);
  const [includeQr, setIncludeQr] = React.useState(true);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<"share" | "download" | null>(
    null
  );
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [linkCopied, setLinkCopied] = React.useState(false);
  const [clientOrigin, setClientOrigin] = React.useState("");

  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setClientOrigin(window.location.origin);
    }
  }, []);

  React.useEffect(() => {
    if (!open || !contribution) return;
    setHideSender(Boolean(contribution.is_anonymous));
    setReplyText("");
    setStatusMessage(null);
    setLinkCopied(false);
  }, [open, contribution]);

  const targetPath = isSample ? "/sample" : `/w/${slug}`;
  const shareUrl = buildWallAbsoluteUrl(targetPath, clientOrigin);
  const displayDomain = (
    clientOrigin || "https://decomywall.mylittlepet.in"
  ).replace(/^https?:\/\//, "");
  const sceneLabel = getSceneShareLabel(layoutKey);

  const senderLabel = React.useMemo(() => {
    if (!contribution) return "From a secret friend";
    if (hideSender || contribution.is_anonymous) {
      return "From a secret friend";
    }
    return `From ${getContributorLabel(contribution)}`;
  }, [contribution, hideSender]);

  const ornamentMeta = getOrnamentMeta(contribution?.ornament_variant);
  const noteExcerpt = contribution?.memory_text?.trim() || "";
  const wishExcerpt =
    contribution?.wish_text?.trim() ||
    contribution?.shared_plan_text?.trim() ||
    "";

  const renderCanvas = React.useCallback(() => {
    if (!contribution) {
      return Promise.reject(new Error("Missing gift"));
    }
    return renderReplyStoryCanvasPng({
      recipientName: recipientName.trim() || "Friend",
      senderLabel,
      ornamentLabel: ornamentMeta.label,
      sceneLabel,
      noteExcerpt:
        noteExcerpt || (wishExcerpt ? "" : "Left a warm gift on your wall!"),
      wishExcerpt,
      replyText,
      shareUrl,
      includeQr,
      displayDomain,
    });
  }, [
    contribution,
    recipientName,
    senderLabel,
    ornamentMeta.label,
    sceneLabel,
    noteExcerpt,
    wishExcerpt,
    replyText,
    shareUrl,
    includeQr,
    displayDomain,
  ]);

  React.useEffect(() => {
    if (!open || !contribution) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void renderCanvas()
        .then(({ dataUrl }) => {
          if (active) setPreviewUrl(dataUrl);
        })
        .catch(() => {
          if (active) setPreviewUrl(null);
        });
    }, 120);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, contribution, renderCanvas]);

  async function handleShareReplyStory() {
    if (!contribution) return;
    setBusyAction("share");
    setStatusMessage(null);
    try {
      const { blob } = await renderCanvas();
      const fileSlug = buildSafeFileSlug(recipientName, "wall");
      const result = await shareStoryImageBlob({
        blob,
        filename: `deco-my-wall-${fileSlug}-reply-story.png`,
        title: `Reply on ${recipientName}'s ${sceneLabel}`,
        text: `Deco my ${sceneLabel} — wish ${recipientName} a New Year!`,
        linkToCopy: shareUrl,
      });

      if (result.linkCopied) {
        setLinkCopied(true);
      }

      if (result.outcome === "shared") {
        setStatusMessage(
          result.linkCopied
            ? "Opened share sheet & copied your wall link! Pick Instagram Stories and paste the Link Sticker."
            : "Opened share sheet! Pick Instagram Stories and add your wall Link Sticker."
        );
      } else if (result.outcome === "downloaded") {
        setStatusMessage(
          result.linkCopied
            ? "Saved reply Story PNG & copied wall link! Upload to Instagram Story and paste your Link Sticker."
            : "Saved reply Story PNG! Copy your wall link below to add the Link Sticker."
        );
      }
    } catch {
      setStatusMessage("Could not generate the reply Story card right now.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDownloadReplyStory() {
    if (!contribution) return;
    setBusyAction("download");
    setStatusMessage(null);
    try {
      const { blob } = await renderCanvas();
      const fileSlug = buildSafeFileSlug(recipientName, "wall");
      downloadBlobAsPng(blob, `deco-my-wall-${fileSlug}-reply-story.png`);
      setStatusMessage("Saved 9:16 Reply Story PNG!");
    } catch {
      setStatusMessage("Could not download the Reply Story card right now.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <Modal
      open={open && Boolean(contribution)}
      onClose={onClose}
      title="Reply on Instagram Story"
      description="Create an NGL-style 9:16 Story card featuring this gift and your reply."
      size="md"
      footer={
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[160px,1fr] items-start">
          {/* Crisp 9:16 Canvas Preview */}
          <div className="mx-auto w-[154px] aspect-[9/16] overflow-hidden rounded-[20px] border border-[var(--yw-border-strong)] bg-[#0b2522] shadow-md flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Preview of 9:16 reply Story card for ${recipientName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#c2d4cd]">
                <SparkIcon size={14} />
                <span>Rendering...</span>
              </span>
            )}
          </div>

          <div className="space-y-3 min-w-0">
            <Textarea
              id="reply-story-text"
              label="Your reply for your Story"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              maxLength={200}
              rows={3}
              placeholder={`Thank you for decorating my ${sceneLabel}! Send me a gift too!`}
            />

            <div className="flex flex-wrap gap-1.5">
              {REPLY_SUGGESTIONS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setReplyText(chip)}
                  className="rounded-full border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--yw-ink)] hover:border-[var(--yw-accent)] transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3">
              {!contribution?.is_anonymous ? (
                <Toggle
                  label="Hide friend's name on Story"
                  description='Shows "From a secret friend" instead of their nickname.'
                  checked={hideSender}
                  onChange={setHideSender}
                />
              ) : (
                <p className="text-[11px] text-[var(--yw-ink-muted)]">
                  Sender chose to stay hidden — Story card shows &ldquo;From a secret friend&rdquo;.
                </p>
              )}

              <Toggle
                label="Show scannable QR code on Story"
                description="Lets friends scan or tap your Instagram Link Sticker."
                checked={includeQr}
                onChange={setIncludeQr}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            fullWidth
            disabled={busyAction !== null}
            loading={busyAction === "share"}
            loadingText="Preparing Reply Story..."
            leftIcon={<ShareIcon size={15} />}
            onClick={() => void handleShareReplyStory()}
          >
            Share Reply to Instagram Story
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            fullWidth
            disabled={busyAction !== null}
            loading={busyAction === "download"}
            loadingText="Saving PNG..."
            leftIcon={<DownloadIcon size={14} />}
            onClick={() => void handleDownloadReplyStory()}
          >
            Save 9:16 Reply PNG
          </Button>

          {statusMessage ? (
            <p role="status" className="text-center text-xs font-medium text-[var(--yw-mint)]">
              {statusMessage}
            </p>
          ) : null}
        </div>

        <InstagramStoryGuide tone="paper" linkCopied={linkCopied} />
      </div>
    </Modal>
  );
}
