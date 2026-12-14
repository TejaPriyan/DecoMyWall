"use client";

import React from "react";
import Link from "next/link";
import {
  ClockIcon,
  CuteTopper,
  ExternalLinkIcon,
  EyeOffIcon,
  GiftIcon,
  LockIcon,
  PrintIcon,
  QrIcon,
  SlidersIcon,
  UnlockIcon,
} from "@/components/artwork";
import { Badge, Button, CopyButton, buttonClasses } from "@/components/ui";
import { getLayoutMeta } from "@/config/brand";
import type { WallSummary } from "@/types/yearwoven";

export interface WallCardProps {
  wall: WallSummary;
  origin: string;
  onOpenQr: (wall: WallSummary) => void;
}

function formatShortReveal(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function WallCard({ wall, origin, onOpenQr }: WallCardProps) {
  const layoutMeta = getLayoutMeta(wall.layout_key);
  const shareUrl = `${origin}/w/${wall.random_slug}`;
  const revealDateLabel = formatShortReveal(wall.reveal_at);

  const giftLabel =
    wall.published_count === 1
      ? "1 gift hanging"
      : `${wall.published_count} gifts hanging`;

  return (
    <div className="rounded-[24px] border border-white/15 bg-[#102e2a]/92 p-4 space-y-3 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.55)]">
      {/* Main clickable summary row */}
      <div className="flex items-center gap-3.5">
        <Link
          href={`/w/${wall.random_slug}`}
          aria-label={`Open ${wall.recipient_display_name}'s wall`}
          className="relative h-20 w-16 shrink-0 overflow-hidden rounded-[18px] border border-white/15 bg-[#081a17] shadow-sm transition-transform hover:scale-[1.03]"
        >
          <img
            src={layoutMeta.sceneAssetPath}
            alt={layoutMeta.label}
            className="h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[16%] -translate-x-1/2 -translate-y-1/2"
          >
            <CuteTopper topperKey={wall.topper_key ?? "star"} size={20} />
          </span>
        </Link>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/w/${wall.random_slug}`}
              className="yw-font-display text-lg font-semibold text-[#f5f8f4] hover:text-[#e4ca90] truncate leading-tight transition-colors"
            >
              {wall.recipient_display_name}
            </Link>
            {wall.status === "closed" ? (
              <Badge variant="closed" size="sm">
                Closed
              </Badge>
            ) : wall.status === "archived" ? (
              <Badge variant="neutral" size="sm">
                Archived
              </Badge>
            ) : null}
          </div>

          <p className="text-xs text-[#c2d4cd] truncate">
            {layoutMeta.label}
            {wall.title ? ` · ${wall.title}` : ""}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <Badge
              variant="scheduled"
              size="sm"
              icon={<GiftIcon size={11} />}
            >
              {giftLabel}
            </Badge>

            {wall.visibility_mode === "gifts_only" ? (
              <Badge variant="neutral" size="sm" icon={<LockIcon size={11} />}>
                Secret notes
              </Badge>
            ) : wall.visibility_mode === "link_can_view" ? (
              <Badge variant="published" size="sm" icon={<UnlockIcon size={11} />}>
                Open to everyone
              </Badge>
            ) : wall.visibility_mode === "creator_only" ? (
              <Badge variant="hidden" size="sm" icon={<EyeOffIcon size={11} />}>
                Hidden (Only you)
              </Badge>
            ) : (
              <Badge variant="scheduled" size="sm" icon={<ClockIcon size={11} />}>
                Surprise reveal
              </Badge>
            )}

            {wall.has_pin ? (
              <Badge variant="neutral" size="sm" icon={<LockIcon size={11} />}>
                PIN
              </Badge>
            ) : null}

            {wall.pending_count > 0 ? (
              <Badge variant="pending" size="sm">
                {wall.pending_count} pending
              </Badge>
            ) : null}

            {wall.open_reports_count > 0 ? (
              <Badge variant="hidden" size="sm">
                {wall.open_reports_count} report
                {wall.open_reports_count === 1 ? "" : "s"}
              </Badge>
            ) : null}

            {revealDateLabel ? (
              <Badge
                variant={wall.is_revealed ? "published" : "scheduled"}
                size="sm"
                icon={<ClockIcon size={11} />}
              >
                {wall.is_revealed
                  ? `Revealed ${revealDateLabel}`
                  : `Opens ${revealDateLabel}`}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      {/* Compact mobile 2-row action strip */}
      <div className="space-y-2 pt-2.5 border-t border-white/10">
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/w/${wall.random_slug}`}
            className={buttonClasses({
              variant: "primary",
              size: "sm",
              fullWidth: true,
              className: "text-xs",
            })}
          >
            <ExternalLinkIcon size={13} />
            <span>Open Wall</span>
          </Link>

          <CopyButton
            text={shareUrl}
            label="Copy Link"
            copiedLabel="Copied!"
            variant="gold"
            size="sm"
            fullWidth
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <Button
            type="button"
            variant="glass"
            size="sm"
            fullWidth
            aria-label={`QR code and share options for ${wall.recipient_display_name}`}
            onClick={() => onOpenQr(wall)}
            className="text-xs min-h-[2rem]"
          >
            <QrIcon size={13} />
            <span>Share</span>
          </Button>

          <Link
            href={`/w/${wall.random_slug}/manage`}
            aria-label={`Manage ${wall.recipient_display_name}'s wall`}
            className={buttonClasses({
              variant: "glass",
              size: "sm",
              fullWidth: true,
              className: "px-2 text-xs min-h-[2rem]",
            })}
          >
            <SlidersIcon size={13} />
            <span>Manage</span>
          </Link>

          <Link
            href={`/w/${wall.random_slug}/poster`}
            aria-label={`Keepsake poster for ${wall.recipient_display_name}`}
            className={buttonClasses({
              variant: "glass",
              size: "sm",
              fullWidth: true,
              className: "px-2 text-xs min-h-[2rem]",
            })}
          >
            <PrintIcon size={13} />
            <span>Poster</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
