"use client";

import * as React from "react";
import {
  CheckIcon,
  DownloadIcon,
  ShareIcon,
  StoryCardIcon,
} from "@/components/artwork";
import { Button, CopyButton, Modal } from "@/components/ui";
import { contributorInviteText, getSceneShareLabel } from "@/config/brand";
import {
  buildSafeFileSlug,
  downloadBlobAsPng,
  shareStoryImageBlob,
} from "@/lib/story-share-client";
import type { StoryStyleKey } from "@/lib/seo/wall-share";
import type { LayoutKey } from "@/types/yearwoven";
import { buildWallAbsoluteUrl } from "./wall-utils";

export interface InstagramStorySharePanelProps {
  recipientName: string;
  slug: string;
  layoutKey?: LayoutKey;
  tone?: "dark" | "paper";
  className?: string;
}

const STORY_STYLE_OPTIONS: ReadonlyArray<{
  key: StoryStyleKey;
  label: string;
  hint: string;
}> = [
  { key: "prompt", label: "Wish Prompt", hint: "New Year prompt" },
  { key: "counter", label: "Gift Count", hint: "Live friend count" },
  { key: "countdown", label: "Countdown", hint: "Reveal date hype" },
];

export function InstagramStoryGuide({
  tone = "paper",
  linkCopied = false,
}: {
  tone?: "dark" | "paper";
  linkCopied?: boolean;
}) {
  const isDark = tone === "dark";
  const steps = [
    {
      num: "1",
      text: linkCopied
        ? "Wall link copied to your clipboard!"
        : "Copy your wall link for the sticker",
      done: linkCopied,
    },
    {
      num: "2",
      text: "Share to Instagram -> Story (or pick saved 9:16 card)",
      done: false,
    },
    {
      num: "3",
      text: "Tap Sticker icon -> LINK -> Paste inside the dashed box!",
      done: false,
    },
  ];

  return (
    <div
      className={[
        "rounded-2xl border p-3 space-y-2",
        isDark
          ? "border-[#d2b579]/30 bg-[#081a17]/75 text-[#c2d4cd]"
          : "border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] text-[var(--yw-ink-muted)]",
      ].join(" ")}
    >
      <p
        className={[
          "text-[10px] font-semibold uppercase tracking-[0.12em] yw-font-display",
          isDark ? "text-[#e4ca90]" : "text-[var(--yw-ink)]",
        ].join(" ")}
      >
        How to post on Instagram Story
      </p>
      <ol className="space-y-1.5">
        {steps.map((step) => (
          <li key={step.num} className="flex items-start gap-2 text-[11px] leading-snug">
            <span
              className={[
                "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold mt-0.5",
                step.done
                  ? "bg-[#2e6f5e] text-white"
                  : isDark
                    ? "bg-[#d2b579]/25 text-[#f3dfb1]"
                    : "bg-[var(--yw-accent)]/15 text-[var(--yw-accent)]",
              ].join(" ")}
            >
              {step.done ? <CheckIcon size={10} /> : step.num}
            </span>
            <span className={step.done && isDark ? "text-[#f5f8f4] font-medium" : ""}>
              {step.text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function InstagramStorySharePanel({
  recipientName,
  slug,
  layoutKey = "wish_tree",
  tone = "paper",
  className = "",
}: InstagramStorySharePanelProps) {
  const [style, setStyle] = React.useState<StoryStyleKey>("prompt");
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

  const isDark = tone === "dark";
  const safeName = recipientName.trim() || "someone special";
  const fileSlug = buildSafeFileSlug(safeName, "wall");
  const storyImageUrl = `/w/${encodeURIComponent(slug)}/story-image?style=${style}`;
  const shareUrl = buildWallAbsoluteUrl(`/w/${slug}`, clientOrigin);
  const sceneLabel = getSceneShareLabel(layoutKey);

  async function fetchStoryPngBlob(): Promise<Blob> {
    const response = await fetch(storyImageUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.blob();
  }

  async function handleShareStory() {
    if (!slug) return;
    setBusyAction("share");
    setStatusMessage(null);
    try {
      const blob = await fetchStoryPngBlob();
      const result = await shareStoryImageBlob({
        blob,
        filename: `deco-my-wall-${fileSlug}-story-${style}.png`,
        title: `Deco ${safeName}'s ${sceneLabel} — Wish me a New Year!`,
        text: contributorInviteText(safeName, layoutKey),
        linkToCopy: shareUrl,
      });

      if (result.linkCopied) {
        setLinkCopied(true);
      }

      if (result.outcome === "shared") {
        setStatusMessage(
          result.linkCopied
            ? "Opened share sheet & copied link! Pick Instagram Stories and paste your Link Sticker."
            : "Opened share sheet! Pick Instagram Stories, then add your Link Sticker."
        );
      } else if (result.outcome === "downloaded") {
        setStatusMessage(
          result.linkCopied
            ? "Saved 9:16 Story card & copied wall link! Upload it to your Instagram Story and paste the Link Sticker."
            : "Saved 9:16 Story card! Copy your link below to add the Instagram Link Sticker."
        );
      }
    } catch {
      setStatusMessage("Could not prepare the Story card right now. Try downloading instead.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDownloadStory() {
    if (!slug) return;
    setBusyAction("download");
    setStatusMessage(null);
    try {
      const blob = await fetchStoryPngBlob();
      downloadBlobAsPng(blob, `deco-my-wall-${fileSlug}-story-${style}.png`);
      setStatusMessage("Saved 9:16 Story PNG! Add it to Instagram Story with your Link Sticker.");
    } catch {
      try {
        window.open(storyImageUrl, "_blank", "noopener,noreferrer");
        setStatusMessage("Opened Story card image in a new tab so you can save it.");
      } catch {
        setStatusMessage("Could not download the Story card right now.");
      }
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div
      className={[
        "rounded-2xl border p-3.5 space-y-3",
        isDark
          ? "border-[#d2b579]/35 bg-[#0a211d]/85 text-[#f5f8f4]"
          : "border-[var(--yw-border)] bg-[var(--yw-surface)] text-[var(--yw-ink)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={[
            "inline-flex items-center gap-1.5 text-xs font-semibold yw-font-display",
            isDark ? "text-[#f3dfb1]" : "text-[var(--yw-ink)]",
          ].join(" ")}
        >
          <StoryCardIcon size={15} className={isDark ? "text-[#e4ca90]" : "text-[var(--yw-accent)]"} />
          <span>Instagram Story Card (9:16)</span>
        </p>
        <span
          className={[
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
            isDark
              ? "border-white/15 bg-white/10 text-[#c2d4cd]"
              : "border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] text-[var(--yw-ink-muted)]",
          ].join(" ")}
        >
          1080 x 1920
        </span>
      </div>

      {/* Style Switcher Pills */}
      <div
        className="grid grid-cols-3 gap-1.5"
        role="group"
        aria-label="Choose Instagram Story card style"
      >
        {STORY_STYLE_OPTIONS.map((option) => {
          const active = style === option.key;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setStyle(option.key);
                setStatusMessage(null);
              }}
              className={[
                "rounded-xl border px-2 py-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]",
                active
                  ? isDark
                    ? "border-[#d2b579] bg-[#d2b579]/20 text-[#f5f8f4]"
                    : "border-[var(--yw-accent)] bg-[var(--yw-accent)]/12 text-[var(--yw-ink)]"
                  : isDark
                    ? "border-white/12 bg-white/[0.05] text-[#c2d4cd] hover:text-white"
                    : "border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)]",
              ].join(" ")}
            >
              <span className="block text-[11px] font-semibold leading-tight">
                {option.label}
              </span>
              <span className="block text-[9px] opacity-80 leading-tight mt-0.5">
                {option.hint}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live 9:16 Story Preview */}
      <div className="flex justify-center">
        <div className="w-[152px] aspect-[9/16] overflow-hidden rounded-[20px] border border-[#d2b579]/45 bg-[#0b2522] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.55)]">
          <img
            src={storyImageUrl}
            alt={`9:16 Instagram Story card for ${safeName}'s ${sceneLabel}`}
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Primary 1-Tap Share to Instagram Story + Download + Copy Link */}
      <div className="space-y-2">
        <Button
          type="button"
          variant="primary"
          size="md"
          fullWidth
          disabled={!slug || busyAction !== null}
          loading={busyAction === "share"}
          loadingText="Preparing Story card..."
          leftIcon={<ShareIcon size={15} />}
          onClick={() => void handleShareStory()}
        >
          Share to Instagram Story
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={isDark ? "glass" : "secondary"}
            size="sm"
            fullWidth
            disabled={!slug || busyAction !== null}
            loading={busyAction === "download"}
            loadingText="Saving..."
            leftIcon={<DownloadIcon size={14} />}
            onClick={() => void handleDownloadStory()}
          >
            Save 9:16 PNG
          </Button>
          <CopyButton
            text={shareUrl}
            label="Copy Sticker Link"
            copiedLabel="Copied!"
            variant={isDark ? "gold" : "secondary"}
            size="sm"
            fullWidth
          />
        </div>

        {statusMessage ? (
          <p
            role="status"
            className={[
              "text-center text-[11px] leading-snug font-medium",
              isDark ? "text-[#f3dfb1]" : "text-[var(--yw-mint)]",
            ].join(" ")}
          >
            {statusMessage}
          </p>
        ) : null}
      </div>

      <InstagramStoryGuide tone={tone} linkCopied={linkCopied} />
    </div>
  );
}

export interface InstagramStoryShareModalProps {
  open: boolean;
  onClose: () => void;
  recipientName: string;
  slug: string;
  layoutKey?: LayoutKey;
}

export function InstagramStoryShareModal({
  open,
  onClose,
  recipientName,
  slug,
  layoutKey = "wish_tree",
}: InstagramStoryShareModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share to Instagram Story"
      description={`Pick a 9:16 Story card for ${recipientName}'s wall and paste the Link Sticker.`}
      size="sm"
      footer={
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>
          Done
        </Button>
      }
    >
      <InstagramStorySharePanel
        recipientName={recipientName}
        slug={slug}
        layoutKey={layoutKey}
        tone="paper"
      />
    </Modal>
  );
}
