"use client";

import * as React from "react";
import { CuteTopper, DownloadIcon } from "@/components/artwork";
import { Button } from "@/components/ui";
import {
  getLayoutMeta,
  getSceneShareLabel,
  OG_IMAGE_VERSION,
} from "@/config/brand";
import type { LayoutKey, TopperKey } from "@/types/yearwoven";

export interface SharePreviewBannerProps {
  recipientName: string;
  slug: string;
  layoutKey?: LayoutKey;
  topperKey?: TopperKey;
  tone?: "dark" | "paper";
  className?: string;
}

type DownloadState = "idle" | "downloading" | "saved" | "fallback" | "error";

export function SharePreviewBanner({
  recipientName,
  slug,
  layoutKey = "wish_tree",
  topperKey = "star",
  tone = "paper",
  className = "",
}: SharePreviewBannerProps) {
  const [downloadState, setDownloadState] =
    React.useState<DownloadState>("idle");
  const resetTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const layoutMeta = getLayoutMeta(layoutKey);
  const sceneLabel = getSceneShareLabel(layoutKey);
  const safeName = recipientName.trim() || "someone special";
  const safeFileSlug =
    safeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "keepsake";
  const downloadFilename = `deco-my-wall-${safeFileSlug}.png`;

  const isDark = tone === "dark";

  async function handleDownloadShareCard() {
    if (!slug) return;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    const imageUrl = `/w/${encodeURIComponent(slug)}/opengraph-image?v=${OG_IMAGE_VERSION}`;
    setDownloadState("downloading");

    try {
      const response = await fetch(imageUrl, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      try {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = downloadFilename;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        setDownloadState("saved");
        resetTimerRef.current = window.setTimeout(() => {
          setDownloadState("idle");
        }, 3500);
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    } catch {
      try {
        const opened = window.open(imageUrl, "_blank", "noopener,noreferrer");
        setDownloadState(opened ? "fallback" : "error");
      } catch {
        setDownloadState("error");
      }
    }
  }

  return (
    <div
      className={[
        "rounded-2xl border p-3.5 space-y-3",
        isDark
          ? "border-[#d2b579]/30 bg-[#081a17]/75 text-[#f5f8f4]"
          : "border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] text-[var(--yw-ink)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={[
            "text-[10px] font-semibold uppercase tracking-[0.12em] yw-font-display",
            isDark ? "text-[#e4ca90]" : "text-[var(--yw-ink-muted)]",
          ].join(" ")}
        >
          Link preview for friends
        </p>
        <span
          className={[
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold yw-font-display",
            isDark
              ? "border-[#d2b579]/35 bg-[#d2b579]/15 text-[#e4ca90]"
              : "border-[var(--yw-border)] bg-[var(--yw-surface)] text-[var(--yw-ink-muted)]",
          ].join(" ")}
        >
          {sceneLabel}
        </span>
      </div>

      <div className="flex items-start gap-3">
        <div
          className={[
            "relative h-[72px] w-[54px] shrink-0 overflow-hidden rounded-xl border",
            isDark
              ? "border-[#d2b579]/35 bg-[#0b2522]"
              : "border-[var(--yw-border-strong)] bg-[#0b2522]",
          ].join(" ")}
        >
          <img
            src={layoutMeta.sceneAssetPath}
            alt={layoutMeta.label}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[16%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0b2522]/75 p-0.5 shadow-xs"
          >
            <CuteTopper topperKey={topperKey} size={15} />
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p
            className={[
              "yw-font-display text-xs sm:text-[13px] font-semibold leading-snug",
              isDark ? "text-[#f5f8f4]" : "text-[var(--yw-ink)]",
            ].join(" ")}
          >
            Deco {safeName}&apos;s {sceneLabel} — Wish me a New Year!
          </p>
          <p
            className={[
              "text-[11px] leading-relaxed",
              isDark ? "text-[#c2d4cd]" : "text-[var(--yw-ink-muted)]",
            ].join(" ")}
          >
            Deco my wall &amp; wish me a New Year! Image auto-attaches when you
            paste the link in chat.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Button
          type="button"
          variant={isDark ? "glass" : "secondary"}
          size="sm"
          fullWidth
          disabled={!slug}
          loading={downloadState === "downloading"}
          loadingText="Preparing PNG..."
          leftIcon={<DownloadIcon size={14} />}
          onClick={() => void handleDownloadShareCard()}
        >
          Save share card image (PNG)
        </Button>

        {downloadState === "saved" ? (
          <p
            role="status"
            className={[
              "text-center text-[11px] font-medium",
              isDark ? "text-[#e4ca90]" : "text-[var(--yw-mint)]",
            ].join(" ")}
          >
            Saved {downloadFilename}
          </p>
        ) : downloadState === "fallback" ? (
          <p
            role="status"
            className={[
              "text-center text-[11px]",
              isDark ? "text-[#c2d4cd]" : "text-[var(--yw-ink-muted)]",
            ].join(" ")}
          >
            Opened share card image in a new tab so you can save it.
          </p>
        ) : downloadState === "error" ? (
          <p
            role="status"
            className={[
              "text-center text-[11px] font-medium",
              isDark ? "text-[#f08480]" : "text-[var(--yw-danger)]",
            ].join(" ")}
          >
            Could not download the share card right now. Try again or copy your
            link instead.
          </p>
        ) : null}
      </div>
    </div>
  );
}
