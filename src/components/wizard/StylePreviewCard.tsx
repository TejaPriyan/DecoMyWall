"use client";

import React from "react";
import { CheckIcon, CuteTopper } from "@/components/artwork";
import type { LayoutMeta } from "@/config/brand";
import { getWallAtmosphere } from "@/config/wall-atmospheres";
import type { ThemeKey, TopperKey } from "@/types/yearwoven";

export interface StylePreviewCardProps {
  layout: LayoutMeta;
  topperKey?: TopperKey;
  mood?: ThemeKey;
  selected: boolean;
  onSelect: () => void;
}

export function StylePreviewCard({
  layout,
  topperKey = "star",
  mood = "midnight-lantern",
  selected,
  onSelect,
}: StylePreviewCardProps) {
  const atmosphere = getWallAtmosphere(mood);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      data-selected={selected ? "true" : undefined}
      className={[
        "yw-glass-tile group relative flex flex-col overflow-hidden rounded-[22px] text-left",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
      ].join(" ")}
    >
      <div
        className="relative aspect-[3/4] w-full overflow-hidden border-b border-white/10"
        style={{
          background: `linear-gradient(180deg, ${atmosphere.skyTop} 0%, ${atmosphere.skyLow} 100%)`,
        }}
      >
        <img
          src={layout.sceneAssetPath}
          alt={layout.label}
          style={{
            filter: atmosphere.scene2dFilter[layout.key],
            transition: "filter 260ms ease, transform 200ms ease",
          }}
          className="h-full w-full object-cover group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: atmosphere.scene2dGlaze[layout.key] }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[13%] -translate-x-1/2 -translate-y-1/2 drop-shadow-sm"
        >
          <CuteTopper topperKey={topperKey} size={26} />
        </div>
        {selected ? (
          <span className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#d2b579] text-[#0b2522] shadow-sm">
            <CheckIcon size={13} strokeWidth={2.5} />
          </span>
        ) : null}
        <span className="yw-name-pill absolute left-2 bottom-2 rounded-full px-2 py-0.5 text-[10px] font-semibold yw-font-display">
          {layout.shortLabel}
        </span>
      </div>

      <div className="px-2 py-2.5 text-center">
        <p className="yw-font-display text-[11px] sm:text-xs font-semibold text-[#f5f8f4] leading-tight">
          {layout.label}
        </p>
      </div>
    </button>
  );
}
