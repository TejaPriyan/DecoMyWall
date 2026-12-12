"use client";

import React, { useState } from "react";
import { CuteGiftCharm, SparkIcon } from "@/components/artwork";
import {
  GIFT_CATEGORIES,
  MESSAGE_FONTS,
  ORNAMENTS,
  PAPER_STYLES,
} from "@/config/brand";
import type { GiftCategory } from "@/types/yearwoven";

export function FeatureHighlights() {
  const [activeCategory, setActiveCategory] = useState<GiftCategory | "all">(
    "shining"
  );

  const visibleCharms =
    activeCategory === "all"
      ? ORNAMENTS
      : ORNAMENTS.filter((item) => item.category === activeCategory);

  const activeCategoryMeta =
    activeCategory === "all"
      ? null
      : GIFT_CATEGORIES.find((cat) => cat.key === activeCategory) ?? null;

  return (
    <section aria-labelledby="showcase-heading" className="space-y-4">
      <div className="overflow-hidden rounded-[26px] border border-white/15 bg-[#102e2a]/90 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.55)]">
        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-[#081a17]">
          <img
            src="/assets/cute/gift-showcase-3d.webp"
            alt="3D clay showcase of free shining gifts, strawberry chocolate bar, truffle box, plush teddy bear, heart-sealed love letter, and glowing lantern"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span className="yw-name-pill absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold yw-font-display text-[#e4ca90]">
            <SparkIcon size={12} className="text-[#e4ca90]" />
            <span>100% Free · Zero Paywalls</span>
          </span>
        </div>

        <div className="p-5 space-y-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
              All {ORNAMENTS.length} Shining Gifts &amp; Chocolates — 100% Free
            </p>
            <h2
              id="showcase-heading"
              className="yw-font-display text-xl font-semibold text-[#f5f8f4] leading-snug"
            >
              Shining plushies, chocolates, fonts &amp; stationery
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#c2d4cd]">
              Every friend picks a free shining crystal bunny, sparkle bear,
              velvet chocolate box, or warm lantern — written in 5 cute fonts
              on 5 patterned stationery papers.
            </p>
          </div>

          {/* Interactive 26 free gifts showcase */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#c2d4cd]">
                {activeCategoryMeta
                  ? activeCategoryMeta.label
                  : `All ${ORNAMENTS.length} hanging gifts`}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#d2b579]/20 border border-[#d2b579]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e4ca90]">
                100% Free
              </span>
            </div>

            <div
              role="group"
              aria-label="Filter free shining gifts and chocolates"
              className="flex flex-wrap gap-1.5"
            >
              <button
                type="button"
                aria-pressed={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
                className={[
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold yw-font-display transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
                  activeCategory === "all"
                    ? "border-[#d2b579] bg-[#d2b579] text-[#0b2522]"
                    : "border-white/15 bg-white/[0.06] text-[#c2d4cd] hover:text-white",
                ].join(" ")}
              >
                All {ORNAMENTS.length}
              </button>
              {GIFT_CATEGORIES.map((cat) => {
                const selected = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveCategory(cat.key)}
                    className={[
                      "rounded-full border px-2.5 py-1 text-[11px] font-semibold yw-font-display transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
                      selected
                        ? "border-[#d2b579] bg-[#d2b579] text-[#0b2522]"
                        : "border-white/15 bg-white/[0.06] text-[#c2d4cd] hover:text-white",
                    ].join(" ")}
                  >
                    {cat.shortLabel}
                  </button>
                );
              })}
            </div>

            <div
              aria-label="Collection of all 26 free hanging charms"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2"
            >
              {visibleCharms.map((charm) => (
                <div
                  key={charm.key}
                  title={charm.label}
                  className="yw-glass-tile flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 px-2 text-center"
                >
                  <CuteGiftCharm
                    variant={charm.key}
                    size={46}
                    shining={charm.isShining}
                  />
                  <div className="space-y-0.5 w-full">
                    <span className="block text-[11px] font-semibold leading-tight text-[#f5f8f4]">
                      {charm.label}
                    </span>
                    {charm.isShining ? (
                      <span className="inline-block rounded-full bg-[#d2b579]/18 border border-[#d2b579]/35 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#e4ca90]">
                        Shining · Free
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Handwritten & Rounded Message Fonts */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#c2d4cd]">
              5 handwritten &amp; rounded note fonts
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MESSAGE_FONTS.map((font) => (
                <span
                  key={font.key}
                  className={[
                    "inline-flex items-center rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-xs text-[#f5f8f4]",
                    font.cssClass,
                  ].join(" ")}
                >
                  {font.label}
                </span>
              ))}
            </div>
          </div>

          {/* 5 Patterned Stationery Papers */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#c2d4cd]">
              5 cozy stationery letter papers
            </p>
            <div className="flex flex-wrap gap-2">
              {PAPER_STYLES.map((paper) => (
                <div
                  key={paper.key}
                  style={
                    paper.key === "peach-gingham"
                      ? { borderWidth: 5 }
                      : undefined
                  }
                  className={[
                    "inline-flex items-center justify-center rounded-2xl px-3 py-1.5 text-xs font-semibold yw-font-display",
                    paper.cssClass,
                  ].join(" ")}
                >
                  <span className="text-[var(--yw-ink)]">{paper.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
