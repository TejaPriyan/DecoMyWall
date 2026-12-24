"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRightIcon,
  CloseIcon,
  ConstellationIcon,
  CuteGiftCharm,
  CuteSceneBackdrop,
  CuteWrappedGiftIcon,
  EnvelopeIcon,
  LockIcon,
  SCENE_FLOOR_GIFT_SLOTS,
  SCENE_GIFT_SLOTS,
  SparkIcon,
  TreeIcon,
  UnlockIcon,
  WallGridIcon,
} from "@/components/artwork";
import { buttonClasses } from "@/components/ui";
import {
  ViewDimensionToggle,
  useViewDimension,
  type SceneGiftItem,
} from "@/components/wall";
import {
  getMessageFontMeta,
  getOrnamentMeta,
  getPaperStyleMeta,
  isFloorGiftVariant,
  WISH_YEAR,
} from "@/config/brand";
import {
  getWallAtmosphere,
  WALL_ATMOSPHERE_LIST,
} from "@/config/wall-atmospheres";
import {
  LANDING_PREVIEW_NOTES,
  type LandingPreviewNote,
} from "@/data/sample-wall";
import type { LayoutKey, ThemeKey, TopperKey } from "@/types/yearwoven";

const ThreeWallStage = dynamic(
  () => import("@/components/wall/ThreeWallStage").then((m) => m.ThreeWallStage),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="w-full aspect-[4/5] rounded-[26px] border border-white/10 bg-[#0b2522] flex items-center justify-center"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-[#d2b579]">
          <SparkIcon size={13} />
          <span>Loading 3D scene...</span>
        </span>
      </div>
    ),
  }
);

const PREVIEW_SCENES: ReadonlyArray<{
  key: LayoutKey;
  shortLabel: string;
  label: string;
  topper: TopperKey;
}> = [
  {
    key: "memory_wall",
    shortLabel: "Wall",
    label: "Cozy Fairy Wall",
    topper: "ribbon-bow",
  },
  {
    key: "wish_tree",
    shortLabel: "Tree",
    label: "2026 Wish Tree",
    topper: "star",
  },
  {
    key: "constellation",
    shortLabel: "House",
    label: "Cozy Gift House",
    topper: "snow-globe",
  },
];

export function InteractiveWallPreview() {
  const [activeLayout, setActiveLayout] = useState<LayoutKey>("wish_tree");
  const [activeMood, setActiveMood] = useState<ThemeKey>("midnight-lantern");
  const {
    mode: stageDimension,
    setMode: setStageDimension,
    webglFailed,
    handleWebGLUnavailable,
  } = useViewDimension("3d");
  const [selectedNote, setSelectedNote] = useState<LandingPreviewNote | null>(
    null
  );
  const [ownerPreviewMode, setOwnerPreviewMode] = useState<boolean>(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!selectedNote) return;

    previousActiveRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        dialog.focus();
      }
    }, 0);

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSelectedNote(null);
        return;
      }
      if (event.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusable.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
      previousActiveRef.current?.focus();
    };
  }, [selectedNote]);

  const activeScene =
    PREVIEW_SCENES.find((s) => s.key === activeLayout) ?? PREVIEW_SCENES[1];
  const slots = SCENE_GIFT_SLOTS[activeLayout];
  const floorSlots = SCENE_FLOOR_GIFT_SLOTS[activeLayout];
  const currentMoodMeta = getWallAtmosphere(activeMood);

  const hangingNotes = useMemo(
    () =>
      LANDING_PREVIEW_NOTES.filter((n) => !isFloorGiftVariant(n.ornament)).slice(
        0,
        slots.length
      ),
    [slots.length]
  );

  const floorNotes = useMemo(
    () =>
      LANDING_PREVIEW_NOTES.filter((n) => isFloorGiftVariant(n.ornament)).slice(
        0,
        floorSlots.length
      ),
    [floorSlots.length]
  );

  const mapPreviewNoteTo3D = React.useCallback(
    (note: LandingPreviewNote): SceneGiftItem => {
      const meta = getOrnamentMeta(note.ornament);
      return {
        id: note.id,
        label: note.author,
        ariaLabel: `Inspect gift from ${note.author} (${meta.label})`,
        ornamentVariant: note.ornament,
        isSealed: !ownerPreviewMode,
        isShining: Boolean(meta.isShining),
      };
    },
    [ownerPreviewMode]
  );

  const threeGifts = useMemo<SceneGiftItem[]>(
    () => hangingNotes.map(mapPreviewNoteTo3D),
    [hangingNotes, mapPreviewNoteTo3D]
  );

  const threeFloorGifts = useMemo<SceneGiftItem[]>(
    () => floorNotes.map(mapPreviewNoteTo3D),
    [floorNotes, mapPreviewNoteTo3D]
  );

  const selectedFontMeta = selectedNote
    ? getMessageFontMeta(selectedNote.messageFont)
    : null;
  const selectedPaperMeta = selectedNote
    ? getPaperStyleMeta(selectedNote.paperStyle)
    : null;
  const selectedCharmMeta = selectedNote
    ? getOrnamentMeta(selectedNote.ornament)
    : null;
  const isDarkPaper = selectedPaperMeta?.textTone === "light";

  return (
    <div
      data-yw-wall-mood={activeMood}
      data-yw-wall-scene={activeLayout}
      className="relative flex flex-col items-center w-full gap-2"
    >
      {/* Sleek frosted Wall | Tree | House switcher + compact 3D | 2D toggle */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 z-20">
        <div
          role="tablist"
          aria-label="Preview Wall, Tree, or House scene"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/35 p-1 backdrop-blur-md shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)]"
        >
          {PREVIEW_SCENES.map((scene) => {
            const isSelected = activeLayout === scene.key;
            return (
              <button
                key={scene.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`landing-scene-panel-${scene.key}`}
                id={`landing-scene-tab-${scene.key}`}
                onClick={() => setActiveLayout(scene.key)}
                className={[
                  "inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold yw-font-display transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
                  isSelected
                    ? "bg-[#d2b579] text-[#0b2522] shadow-sm"
                    : "text-[#d5e3de] hover:text-[#ffffff] hover:bg-white/10",
                ].join(" ")}
              >
                {scene.key === "memory_wall" ? (
                  <WallGridIcon size={13} />
                ) : scene.key === "wish_tree" ? (
                  <TreeIcon size={13} />
                ) : (
                  <ConstellationIcon size={13} />
                )}
                <span>{scene.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <ViewDimensionToggle
          mode={stageDimension}
          onChange={setStageDimension}
          disabled3d={webglFailed}
          size="sm"
        />
      </div>

      {/* Compact 5-mood sky & tree color swatch dots */}
      <div
        role="group"
        aria-label={`Preview background mood (${currentMoodMeta.label})`}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-2.5 py-1 backdrop-blur-md z-20"
      >
        {WALL_ATMOSPHERE_LIST.map((moodItem) => {
          const selected = activeMood === moodItem.key;
          return (
            <button
              key={moodItem.key}
              type="button"
              aria-pressed={selected}
              aria-label={`${moodItem.label} (${moodItem.treeMoodLabel})`}
              title={`${moodItem.label} — ${moodItem.treeMoodLabel}`}
              onClick={() => setActiveMood(moodItem.key)}
              className={[
                "inline-flex items-center gap-1 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
                selected
                  ? "bg-white/18 pl-1 pr-2 py-0.5 text-[10px] font-semibold text-[#f8fbfa] border border-[#ebd399]/70"
                  : "p-0.5 opacity-80 hover:opacity-100",
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 rounded-full border border-white/60 shadow-inner shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${moodItem.previewSwatches[0]} 0%, ${moodItem.previewSwatches[2]} 100%)`,
                }}
              />
              {selected ? <span>{moodItem.shortLabel}</span> : null}
            </button>
          );
        })}
      </div>

      {/* Interactive 3D (default) or classic 2D Wall / Tree / House stage */}
      <div
        role="tabpanel"
        id={`landing-scene-panel-${activeLayout}`}
        aria-labelledby={`landing-scene-tab-${activeLayout}`}
        className="relative w-full"
      >
        {stageDimension === "3d" ? (
          <div className="mx-auto w-full max-w-[390px] sm:max-w-[380px]">
            <ThreeWallStage
              layoutKey={activeLayout}
              topperKey={activeScene.topper}
              mood={activeMood}
              seamless
              recipientName="Maya"
              gifts={threeGifts}
              floorGifts={threeFloorGifts}
              selectedId={selectedNote?.id ?? null}
              enableWheelZoom={false}
              className="w-full aspect-[4/5]"
              hintText="Drag to spin · Tap a gift"
              onWebGLUnavailable={handleWebGLUnavailable}
              onSelectGift={(giftId) => {
                const found = LANDING_PREVIEW_NOTES.find((n) => n.id === giftId);
                if (found) setSelectedNote(found);
              }}
            />
          </div>
        ) : (
          <div className="relative mx-auto w-full max-w-[355px] sm:max-w-[335px]">
            <CuteSceneBackdrop
              layoutKey={activeLayout}
              topperKey={activeScene.topper}
              mood={activeMood}
              seamless
              topperSize={52}
              priority
              alt={`Interactive ${activeScene.label} decorated with free shining gifts, chocolates, and under-scene gift boxes`}
            >
              {/* 12 swaying FREE shining gifts & chocolates (pills stay flat 0deg) */}
              {hangingNotes.map((note, idx) => {
                const slot = slots[idx];
                const meta = getOrnamentMeta(note.ornament);
                const isSelected = selectedNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNote(note)}
                    aria-label={`Inspect gift from ${note.author} (${meta.label})`}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                    className="group absolute z-20 flex flex-col items-center rounded-2xl p-0.5 transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    <span
                      className="block drop-shadow-[0_6px_10px_rgba(4,14,12,0.42)]"
                      style={{ transform: `rotate(${slot.tilt}deg)` }}
                    >
                      <CuteGiftCharm
                        variant={note.ornament}
                        size={42}
                        shining={meta.isShining}
                        selected={isSelected}
                        animated
                      />
                    </span>
                    <span className="yw-name-pill -mt-0.5 max-w-[78px] truncate rounded-full px-1.5 py-[2px] text-[10px] font-semibold yw-font-display leading-tight">
                      {note.author}
                    </span>
                  </button>
                );
              })}

              {/* 4 grounded wrapped gift boxes resting under the Tree / Wall / House */}
              {floorNotes.map((note, floorIdx) => {
                const slot = floorSlots[floorIdx];
                const meta = getOrnamentMeta(note.ornament);
                const isSelected = selectedNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNote(note)}
                    aria-label={`Inspect under-scene gift box from ${note.author} (${meta.label})`}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                    className="group absolute z-25 flex flex-col items-center rounded-2xl p-0.5 transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    <span className="block drop-shadow-[0_6px_9px_rgba(4,14,12,0.46)]">
                      <CuteGiftCharm
                        variant={note.ornament}
                        size={46}
                        shining={meta.isShining}
                        selected={isSelected}
                        animated={false}
                      />
                    </span>
                    <span className="yw-name-pill -mt-1 max-w-[78px] truncate rounded-full px-1.5 py-[2px] text-[10px] font-semibold yw-font-display leading-tight">
                      {note.author}
                    </span>
                  </button>
                );
              })}
            </CuteSceneBackdrop>
          </div>
        )}
      </div>

      {/* Frosted Pop-in Sheet when a visitor taps any hanging gift */}
      {selectedNote && selectedFontMeta && selectedPaperMeta && selectedCharmMeta ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview gift from ${selectedNote.author}`}
          className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center p-3 sm:p-6"
        >
          <div
            aria-hidden="true"
            onClick={() => setSelectedNote(null)}
            className="fixed inset-0 bg-[#04100e]/75 backdrop-blur-[4px]"
          />

          <div
            ref={dialogRef}
            tabIndex={-1}
            className="relative z-10 w-full max-w-[400px] rounded-[28px] border border-white/15 bg-[#0f2e29]/95 backdrop-blur-xl p-5 text-[#f5f8f4] shadow-[0_28px_60px_-14px_rgba(2,10,8,0.8)] yw-pop-in space-y-4 focus-visible:outline-none"
          >
            <div className="flex items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Toggle Friend view or Owner view"
                className="inline-flex items-center rounded-full border border-white/15 bg-black/25 p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={!ownerPreviewMode}
                  onClick={() => setOwnerPreviewMode(false)}
                  className={[
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold yw-font-display transition-colors",
                    !ownerPreviewMode
                      ? "bg-[#c74449] text-white"
                      : "text-[#c2d4cd] hover:text-white",
                  ].join(" ")}
                >
                  <LockIcon size={11} />
                  <span>Friend view</span>
                </button>
                <button
                  type="button"
                  aria-pressed={ownerPreviewMode}
                  onClick={() => setOwnerPreviewMode(true)}
                  className={[
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold yw-font-display transition-colors",
                    ownerPreviewMode
                      ? "bg-[#d2b579] text-[#0b2522]"
                      : "text-[#c2d4cd] hover:text-white",
                  ].join(" ")}
                >
                  <UnlockIcon size={11} />
                  <span>Owner view</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                aria-label="Close gift preview"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#f5f8f4] hover:bg-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            {ownerPreviewMode ? (
              <article
                className={[
                  "rounded-[22px] p-4 shadow-lg",
                  selectedPaperMeta.cssClass,
                ].join(" ")}
              >
                <div className="flex items-center gap-2.5">
                  <CuteGiftCharm
                    variant={selectedNote.ornament}
                    size={42}
                    shining={selectedCharmMeta.isShining}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="yw-font-display text-sm font-semibold text-[var(--yw-ink)] truncate">
                      From {selectedNote.author}
                    </p>
                    <p className="text-[11px] text-[var(--yw-ink-muted)]">
                      {selectedNote.monthLabel} · {selectedFontMeta.label}
                    </p>
                  </div>
                </div>

                <p
                  className={[
                    "mt-3 leading-relaxed text-[var(--yw-ink)]",
                    selectedFontMeta.cssClass,
                  ].join(" ")}
                >
                  {selectedNote.memory}
                </p>

                <div
                  className={[
                    "mt-3 rounded-2xl border border-[var(--yw-border)] px-3 py-2",
                    isDarkPaper ? "bg-white/10" : "bg-black/[0.03]",
                  ].join(" ")}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--yw-ink-muted)]">
                    {WISH_YEAR} Wish
                  </p>
                  <p
                    className={[
                      "mt-0.5 text-[var(--yw-ink)]",
                      selectedFontMeta.cssClass,
                    ].join(" ")}
                  >
                    {selectedNote.wish}
                  </p>
                </div>

                {selectedNote.openWhenPrompt ? (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--yw-ink)]">
                    <EnvelopeIcon
                      size={13}
                      className="shrink-0 text-[var(--yw-accent)]"
                    />
                    <span>
                      <strong>Open-When:</strong> {selectedNote.openWhenPrompt}
                    </span>
                  </p>
                ) : null}
              </article>
            ) : (
              <div className="py-2 text-center space-y-3">
                <div className="flex items-center justify-center gap-2">
                  <CuteGiftCharm
                    variant={selectedNote.ornament}
                    size={62}
                    shining={selectedCharmMeta.isShining}
                    animated
                  />
                  <CuteWrappedGiftIcon size={46} />
                </div>
                <div className="space-y-1">
                  <h3 className="yw-font-display text-lg font-semibold text-[#f5f8f4]">
                    Only Maya can read this
                  </h3>
                  <p className="text-xs leading-relaxed text-[#c2d4cd] max-w-xs mx-auto">
                    <strong className="font-semibold text-[#f5f8f4]">
                      {selectedNote.author}
                    </strong>{" "}
                    hung a free{" "}
                    <span className="text-[#e4ca90]">
                      {selectedCharmMeta.label}
                    </span>{" "}
                    with a secret note inside. Switch to{" "}
                    <button
                      type="button"
                      onClick={() => setOwnerPreviewMode(true)}
                      className="font-semibold text-[#e4ca90] underline hover:text-white"
                    >
                      Owner view
                    </button>{" "}
                    to peek inside!
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Link
                href="/create"
                onClick={() => setSelectedNote(null)}
                className={buttonClasses({
                  variant: "primary",
                  size: "md",
                  fullWidth: true,
                })}
              >
                <span>Deco my own wall</span>
                <ArrowRightIcon size={15} />
              </Link>
              <Link
                href="/sample"
                onClick={() => setSelectedNote(null)}
                className="text-center text-xs font-semibold text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4] py-1"
              >
                Play with all 14 gifts on Maya&apos;s sample wall
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
