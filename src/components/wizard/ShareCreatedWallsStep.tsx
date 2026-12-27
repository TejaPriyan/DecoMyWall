"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CuteGiftCharm,
  CuteSceneBackdrop,
  CuteTopper,
  LockIcon,
  QrIcon,
  SCENE_GIFT_SLOTS,
  ShareIcon,
  SlidersIcon,
} from "@/components/artwork";
import {
  Badge,
  Button,
  CopyButton,
  QRCodeCard,
  buttonClasses,
} from "@/components/ui";
import { SharePreviewBanner } from "@/components/wall/SharePreviewBanner";
import { InstagramStorySharePanel } from "@/components/wall/InstagramStorySharePanel";
import {
  BRAND_NAME,
  contributorInvite,
  contributorInviteText,
  getLayoutMeta,
  getSceneShareLabel,
  MEMORY_YEAR,
} from "@/config/brand";
import type { WallSummary } from "@/types/yearwoven";

export interface ShareCreatedWallsStepProps {
  walls: WallSummary[];
  origin: string;
  onCreateMore: () => void;
}

const CELEBRATION_CHARMS = [
  "crystal-bunny",
  "velvet-choco-box",
  "sparkle-bear",
] as const;

const CELEBRATION_SLOT_INDICES = [1, 2, 5] as const;

export function ShareCreatedWallsStep({
  walls,
  origin,
  onCreateMore,
}: ShareCreatedWallsStepProps) {
  const [shareFeedback, setShareFeedback] = useState<Record<string, string>>({});
  const [supportsNativeShare, setSupportsNativeShare] = useState(false);
  const [expandedQrIds, setExpandedQrIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSupportsNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  async function handleShareOrCopy(wall: WallSummary, shareUrl: string) {
    const resolvedUrl =
      shareUrl.startsWith("http") || typeof window === "undefined"
        ? shareUrl
        : `${window.location.origin}${shareUrl}`;
    const scene = getSceneShareLabel(wall.layout_key);
    const inviteLead = contributorInviteText(
      wall.recipient_display_name,
      wall.layout_key
    );
    const inviteFull = contributorInvite(
      wall.recipient_display_name,
      resolvedUrl,
      wall.layout_key
    );
    if (supportsNativeShare) {
      try {
        await navigator.share({
          title: `Deco ${wall.recipient_display_name}'s ${scene} — Wish me a New Year!`,
          text: inviteLead,
          url: resolvedUrl,
        });
        setShareFeedback((prev) => ({
          ...prev,
          [wall.id]: "Shared via your device share sheet.",
        }));
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteFull);
        setShareFeedback((prev) => ({
          ...prev,
          [wall.id]: "Invite & link copied! Paste in chat to auto-show your wall image.",
        }));
        return;
      }
    } catch {
      // Fall through to message
    }
    setShareFeedback((prev) => ({
      ...prev,
      [wall.id]: "Use the Copy Link button below to copy your link.",
    }));
  }

  function toggleQr(wallId: string) {
    setExpandedQrIds((prev) => ({ ...prev, [wallId]: !prev[wallId] }));
  }

  const isMulti = walls.length > 1;
  const primaryWall = walls[0];

  return (
    <div className="space-y-5 yw-pop-in">
      {/* Live decorated preview & celebration header */}
      <div className="text-center space-y-3">
        {!isMulti && primaryWall ? (
          <div className="mx-auto max-w-[185px] overflow-hidden rounded-[24px] border border-[#d2b579]/35 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.65)]">
            <CuteSceneBackdrop
              layoutKey={primaryWall.layout_key}
              topperKey={primaryWall.topper_key ?? "star"}
              topperSize={38}
            >
              {CELEBRATION_CHARMS.map((variant, idx) => {
                const slots = SCENE_GIFT_SLOTS[primaryWall.layout_key];
                const slot = slots[CELEBRATION_SLOT_INDICES[idx]] ?? slots[idx];
                return (
                  <span
                    key={variant}
                    aria-hidden="true"
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: `translate(-50%, -50%) rotate(${slot.tilt}deg)`,
                    }}
                    className="pointer-events-none absolute z-20 drop-shadow-sm"
                  >
                    <CuteGiftCharm variant={variant} size={34} shining animated />
                  </span>
                );
              })}
            </CuteSceneBackdrop>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <CuteGiftCharm variant="crystal-bunny" size={46} shining animated />
            <CuteGiftCharm variant="velvet-choco-box" size={52} shining animated />
            <CuteGiftCharm variant="sparkle-bear" size={46} shining animated />
          </div>
        )}

        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
            Saved &amp; live
          </p>
          <h1 className="yw-font-display text-2xl font-bold text-[#f5f8f4] leading-tight">
            {isMulti
              ? `Your ${walls.length} separate walls are ready!`
              : `${primaryWall?.recipient_display_name ?? "Your"}'s ${MEMORY_YEAR} wall is live!`}
          </h1>
          <p className="text-xs leading-relaxed text-[#c2d4cd] max-w-xs mx-auto">
            {isMulti
              ? "Each friend gets their own private link."
              : "Send your link so friends can hang gifts — no account needed."}
          </p>
        </div>
      </div>

      {/* Created Wall Share Cards */}
      <div className="space-y-4">
        {walls.map((wall, idx) => {
          const baseOrigin =
            origin ||
            (typeof window !== "undefined" ? window.location.origin : "");
          const shareUrl = `${baseOrigin}/w/${wall.random_slug}`;
          const inviteText = contributorInvite(
            wall.recipient_display_name,
            shareUrl,
            wall.layout_key
          );
          const layoutMeta = getLayoutMeta(wall.layout_key);
          const qrOpen = Boolean(expandedQrIds[wall.id]);

          return (
            <div
              key={wall.id}
              className="rounded-[26px] border border-white/15 bg-[#102e2a]/92 p-4 space-y-4 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.55)]"
            >
              {/* Mini scene + recipient info */}
              <div className="flex items-center gap-3">
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#081a17]">
                  <img
                    src={layoutMeta.sceneAssetPath}
                    alt={layoutMeta.label}
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-[16%] -translate-x-1/2 -translate-y-1/2"
                  >
                    <CuteTopper topperKey={wall.topper_key ?? "star"} size={18} />
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  {isMulti ? (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e4ca90]">
                      Wall {idx + 1} of {walls.length}
                    </p>
                  ) : null}
                  <h2 className="yw-font-display text-lg font-semibold text-[#f5f8f4] truncate">
                    {wall.recipient_display_name}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant="scheduled" size="sm" showDefaultIcon={false}>
                      {layoutMeta.label}
                    </Badge>
                    {wall.visibility_mode === "gifts_only" ? (
                      <Badge
                        variant="neutral"
                        size="sm"
                        icon={<LockIcon size={11} />}
                      >
                        Secret notes
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Share URL display */}
              <div className="rounded-2xl border border-white/12 bg-[#081a17]/80 px-3 py-2 text-xs yw-font-mono text-[#e4efe9] break-all">
                {shareUrl}
              </div>

              {/* Primary Share + Copy + Go to my wall CTAs */}
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  leftIcon={<ShareIcon size={16} />}
                  onClick={() => void handleShareOrCopy(wall, shareUrl)}
                >
                  Share my link
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <CopyButton
                    text={shareUrl}
                    label="Copy Link"
                    copiedLabel="Copied!"
                    variant="gold"
                    size="sm"
                    fullWidth
                  />
                  <Link
                    href={`/w/${wall.random_slug}`}
                    className={buttonClasses({
                      variant: "glass",
                      size: "sm",
                      fullWidth: true,
                    })}
                  >
                    <span>Go to my wall</span>
                    <ArrowRightIcon size={14} />
                  </Link>
                </div>

                {shareFeedback[wall.id] ? (
                  <p
                    role="status"
                    className="text-center text-xs text-[#e4ca90]"
                  >
                    {shareFeedback[wall.id]}
                  </p>
                ) : null}
              </div>

              {/* Collapsible Story cards, link preview, invite text & QR */}
              <details className="group rounded-2xl border border-white/12 bg-[#081a17]/60 overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold yw-font-display text-[#e4ca90] select-none [&::-webkit-details-marker]:hidden">
                  <span>More share options (Story card, preview &amp; QR)</span>
                  <ChevronDownIcon
                    size={14}
                    className="shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="border-t border-white/10 p-3.5 space-y-4">
                  <SharePreviewBanner
                    recipientName={wall.recipient_display_name}
                    slug={wall.random_slug}
                    layoutKey={wall.layout_key}
                    topperKey={wall.topper_key}
                    tone="dark"
                  />

                  <InstagramStorySharePanel
                    recipientName={wall.recipient_display_name}
                    slug={wall.random_slug}
                    layoutKey={wall.layout_key}
                    tone="dark"
                  />

                  <div className="rounded-2xl border border-white/12 bg-[#081a17]/65 p-3 space-y-2">
                    <p className="text-xs leading-relaxed text-[#f5f8f4] whitespace-pre-wrap">
                      {inviteText}
                    </p>
                    <CopyButton
                      text={inviteText}
                      label="Copy invite message"
                      copiedLabel="Copied!"
                      variant="glass"
                      size="sm"
                    />
                  </div>

                  <div className="pt-1 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleQr(wall.id)}
                        aria-expanded={qrOpen}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e4ca90] hover:underline"
                      >
                        <QrIcon size={14} />
                        <span>{qrOpen ? "Hide QR code" : "Show QR code"}</span>
                        <ChevronDownIcon
                          size={13}
                          className={
                            qrOpen
                              ? "rotate-180 transition-transform"
                              : "transition-transform"
                          }
                        />
                      </button>

                      <Link
                        href={`/w/${wall.random_slug}/manage`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2d4cd] hover:text-[#f5f8f4]"
                      >
                        <SlidersIcon size={13} />
                        <span>Settings</span>
                      </Link>
                    </div>

                    {qrOpen ? (
                      <QRCodeCard
                        url={shareUrl}
                        title={`Scan for ${wall.recipient_display_name}'s wall`}
                        subtitle={`${BRAND_NAME} ${MEMORY_YEAR} keepsake`}
                        filename={`yearwoven-${wall.recipient_display_name}`}
                        size={164}
                        compact
                      />
                    ) : null}
                  </div>
                </div>
              </details>
            </div>
          );
        })}
      </div>

      {/* Bottom footer actions */}
      <div className="flex flex-col gap-2 pt-1">
        <Link
          href="/dashboard"
          className={buttonClasses({
            variant: "glass",
            size: "md",
            fullWidth: true,
          })}
        >
          <span>See All My {MEMORY_YEAR} Walls</span>
          <ArrowRightIcon size={15} />
        </Link>
        <button
          type="button"
          onClick={onCreateMore}
          className="py-1.5 text-xs font-semibold text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4]"
        >
          Deco another wall
        </button>
      </div>
    </div>
  );
}
