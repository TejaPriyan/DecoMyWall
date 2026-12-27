"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AddIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  CuteGiftCharm,
  CuteSceneBackdrop,
  CuteTopper,
  DeleteIcon,
  GiftIcon,
  GoogleGlyphIcon,
  LockIcon,
  SCENE_GIFT_SLOTS,
  ShieldIcon,
  SparkIcon,
  UnlockIcon,
  UserIcon,
} from "@/components/artwork";
import { PageShell } from "@/components/layout";
import {
  Alert,
  Badge,
  Button,
  Input,
  Textarea,
  Toggle,
  buttonClasses,
} from "@/components/ui";
import {
  BRAND_MOTTO,
  DEFAULT_MEMORY_PROMPT,
  DEFAULT_WISH_PROMPT,
  FIELD_LIMITS,
  LAYOUTS,
  MAX_BATCH_WALLS,
  MEMORY_YEAR,
  TOPPERS,
  WISH_YEAR,
} from "@/config/brand";
import {
  getSceneStageTitle,
  getWallAtmosphere,
  WALL_ATMOSPHERE_LIST,
} from "@/config/wall-atmospheres";
import { WallAtmosphereOverlay } from "@/components/wall/WallAtmosphereOverlay";
import { NEW_YEAR_2027_LOCAL_INPUT } from "@/lib/new-year-2027";
import {
  extractUserDisplayName,
  formatSupabaseAuthError,
  getAuthProviderLabel,
} from "@/lib/supabase/auth-helpers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ApiErrorResponse,
  ApprovalMode,
  ConfigHealthResponse,
  CoverKey,
  CreateWallInput,
  CreateWallsResponse,
  LayoutKey,
  ThemeKey,
  TopperKey,
  VisibilityMode,
  WallSummary,
} from "@/types/yearwoven";
import { ShareCreatedWallsStep } from "./ShareCreatedWallsStep";
import { StylePreviewCard } from "./StylePreviewCard";

const DRAFT_STORAGE_KEY = "yearwoven:create-wizard-draft";
const SINGLE_NAME_SOFT_MAX = 30;

type WizardMode = "single" | "gift-set";

interface RecipientDraft {
  key: string;
  recipientDisplayName: string;
  title: string;
  relationshipNote: string;
  layoutKey: LayoutKey;
}

interface WizardDraftState {
  mode: WizardMode;
  recipients: RecipientDraft[];
  defaultLayout: LayoutKey;
  customizeLayoutPerWall: boolean;
  topperKey: TopperKey;
  themeKey: ThemeKey;
  coverKey: CoverKey;
  promptMemory: string;
  promptWish: string;
  revealAtLocal: string;
  submissionsCloseAtLocal: string;
  approvalMode: ApprovalMode;
  visibilityMode: VisibilityMode;
  enablePin: boolean;
  pin: string;
  allowPhotos: boolean;
  allowAnonymous: boolean;
}

interface StoredWizardDraft {
  step?: number;
  draft?: Partial<WizardDraftState>;
}

const PREVIEW_CHARM_VARIANTS = [
  "crystal-bunny",
  "velvet-choco-box",
  "sparkle-bear",
] as const;

const PREVIEW_SLOT_INDICES = [1, 2, 5] as const;

const TOPPER_SHORT_LABELS: Record<TopperKey, string> = {
  star: "Star",
  "ribbon-bow": "Bow",
  crescent: "Moon",
  crown: "Crown",
  "sparkle-heart": "Heart",
  "snow-globe": "Snowglobe",
};

function makeRecipient(
  idx: number,
  layout: LayoutKey = "wish_tree"
): RecipientDraft {
  return {
    key: `recipient-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    recipientDisplayName: "",
    title: "",
    relationshipNote: "",
    layoutKey: layout,
  };
}

function createInitialDraft(mode: WizardMode): WizardDraftState {
  const count = mode === "gift-set" ? MAX_BATCH_WALLS : 1;
  return {
    mode,
    recipients: Array.from({ length: count }, (_, idx) =>
      makeRecipient(idx + 1, "wish_tree")
    ),
    defaultLayout: "wish_tree",
    customizeLayoutPerWall: false,
    topperKey: "star",
    themeKey: "midnight-lantern",
    coverKey: "woven-ribbon",
    promptMemory: DEFAULT_MEMORY_PROMPT,
    promptWish: DEFAULT_WISH_PROMPT,
    revealAtLocal: "",
    submissionsCloseAtLocal: "",
    approvalMode: "immediate",
    visibilityMode: "gifts_only",
    enablePin: false,
    pin: "",
    allowPhotos: true,
    allowAnonymous: true,
  };
}

function toIsoOrNull(localDateTime: string): string | null {
  const trimmed = localDateTime.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function mapLayoutToCover(layout: LayoutKey): CoverKey {
  if (layout === "constellation") return "night-constellation";
  if (layout === "memory_wall") return "lantern-garland";
  return "woven-ribbon";
}

export function CreateWallWizard() {
  const searchParams = useSearchParams();
  const initialMode: WizardMode =
    searchParams.get("mode") === "gift-set" ? "gift-set" : "single";

  // 0 = Name (1/5), 1 = Wall/Tree/House (2/5), 2 = Free Topper (3/5), 3 = Mood & Secret Notes (4/5), 4 = Share (5/5)
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<WizardDraftState>(() =>
    createInitialDraft(initialMode)
  );
  const [showCustomDetails, setShowCustomDetails] = useState(false);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [guestSigningIn, setGuestSigningIn] = useState(false);
  const [createdWalls, setCreatedWalls] = useState<WallSummary[] | null>(null);
  const [origin, setOrigin] = useState("");
  const [health, setHealth] = useState<ConfigHealthResponse | null>(null);
  const [authStatus, setAuthStatus] = useState<
    "checking" | "signed_in" | "signed_out" | "unconfigured"
  >("checking");
  const [signedInUser, setSignedInUser] = useState<{
    displayName: string | null;
    email: string | null;
    isAnonymous: boolean;
    providerLabel: string;
  } | null>(null);

  // Restore harmless unsent draft from localStorage only if user typed content
  useEffect(() => {
    setOrigin(window.location.origin);

    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!saved) return;
      const rawParsed = JSON.parse(saved) as
        | StoredWizardDraft
        | Partial<WizardDraftState>;

      const parsedDraft: Partial<WizardDraftState> =
        "draft" in rawParsed && rawParsed.draft
          ? rawParsed.draft
          : (rawParsed as Partial<WizardDraftState>);
      const savedStep =
        "step" in rawParsed && typeof rawParsed.step === "number"
          ? Math.max(0, Math.min(3, Math.floor(rawParsed.step)))
          : 0;

      const hasTypedRecipient =
        Array.isArray(parsedDraft.recipients) &&
        parsedDraft.recipients.some(
          (r) =>
            Boolean(r.recipientDisplayName?.trim()) ||
            Boolean(r.title?.trim()) ||
            Boolean(r.relationshipNote?.trim())
        );

      if (hasTypedRecipient && parsedDraft.recipients) {
        setDraft((prev) => {
          const mergedMode: WizardMode =
            initialMode === "gift-set"
              ? "gift-set"
              : parsedDraft.mode === "gift-set"
                ? "gift-set"
                : "single";
          const nextRecipients = [...parsedDraft.recipients!];
          const layoutFallback = parsedDraft.defaultLayout ?? prev.defaultLayout;
          if (mergedMode === "gift-set") {
            while (nextRecipients.length < MAX_BATCH_WALLS) {
              nextRecipients.push(
                makeRecipient(nextRecipients.length + 1, layoutFallback)
              );
            }
          }
          return {
            ...prev,
            ...parsedDraft,
            mode: mergedMode,
            recipients:
              mergedMode === "gift-set"
                ? nextRecipients.slice(0, MAX_BATCH_WALLS)
                : nextRecipients,
          };
        });
        if (initialMode !== "gift-set" || parsedDraft.mode === "gift-set") {
          setStep(savedStep);
        }
      }
    } catch {
      // Ignore malformed draft storage.
    }
  }, [initialMode]);

  // Persist harmless unsent draft and step locally only when user has typed recipient content
  useEffect(() => {
    if (createdWalls) return;
    const hasTypedRecipient = draft.recipients.some(
      (r) =>
        Boolean(r.recipientDisplayName.trim()) ||
        Boolean(r.title.trim()) ||
        Boolean(r.relationshipNote.trim())
    );
    try {
      if (hasTypedRecipient) {
        const safeToStore: StoredWizardDraft = {
          step: Math.max(0, Math.min(3, step)),
          draft: { ...draft, pin: "" },
        };
        window.localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify(safeToStore)
        );
      } else {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors.
    }
  }, [draft, step, createdWalls]);

  // Check config & auth session honestly (uses session refresh + live auth listener)
  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();

    const applyAuthUser = (
      user:
        | {
            email?: string | null;
            is_anonymous?: boolean;
            user_metadata?: Record<string, unknown>;
            app_metadata?: Record<string, unknown>;
          }
        | null
        | undefined
    ) => {
      if (!active) return;
      if (user) {
        setAuthStatus("signed_in");
        setSignedInUser({
          displayName: extractUserDisplayName(user.user_metadata),
          email: user.email ?? null,
          isAnonymous: Boolean(user.is_anonymous),
          providerLabel: getAuthProviderLabel(user),
        });
      } else {
        setAuthStatus("signed_out");
        setSignedInUser(null);
      }
    };

    async function checkAuthAndHealth() {
      const healthPromise = fetch("/api/health", { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as ConfigHealthResponse;
        })
        .catch(() => null);

      const sessionPromise = supabase
        ? supabase.auth
            .getSession()
            .then(async ({ data }) => {
              if (data.session?.user) return data.session.user;
              const userRes = await supabase.auth.getUser().catch(() => null);
              return userRes?.data?.user ?? null;
            })
            .catch(() => null)
        : Promise.resolve(null);

      const [healthData, user] = await Promise.all([
        healthPromise,
        sessionPromise,
      ]);

      if (!active) return;

      if (healthData) {
        setHealth(healthData);
        if (!healthData.supabaseConfigured || !healthData.supabaseAdminConfigured) {
          setAuthStatus("unconfigured");
          return;
        }
      }

      if (!supabase) {
        setAuthStatus("unconfigured");
        return;
      }

      applyAuthUser(user);
    }

    void checkAuthAndHealth();

    const subscription = supabase
      ? supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            applyAuthUser(session.user);
          } else {
            applyAuthUser(null);
          }
        }).data.subscription
      : null;

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  function switchMode(nextMode: WizardMode) {
    setStepError(null);
    setFieldErrors({});
    setDraft((prev) => {
      if (nextMode === "single") {
        const primary = prev.recipients[0] ?? makeRecipient(1, prev.defaultLayout);
        return {
          ...prev,
          mode: "single",
          recipients: [
            {
              ...primary,
              recipientDisplayName: primary.recipientDisplayName.slice(
                0,
                SINGLE_NAME_SOFT_MAX
              ),
            },
          ],
          customizeLayoutPerWall: false,
        };
      }
      const nextRecipients = [...prev.recipients];
      while (nextRecipients.length < MAX_BATCH_WALLS) {
        nextRecipients.push(
          makeRecipient(nextRecipients.length + 1, prev.defaultLayout)
        );
      }
      return {
        ...prev,
        mode: "gift-set",
        recipients: nextRecipients.slice(0, MAX_BATCH_WALLS),
      };
    });
  }

  function updateRecipient(index: number, patch: Partial<RecipientDraft>) {
    setDraft((prev) => ({
      ...prev,
      recipients: prev.recipients.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    }));
  }

  function addRecipientSlot() {
    setDraft((prev) => {
      if (prev.recipients.length >= MAX_BATCH_WALLS) return prev;
      return {
        ...prev,
        mode: "gift-set",
        recipients: [
          ...prev.recipients,
          makeRecipient(prev.recipients.length + 1, prev.defaultLayout),
        ],
      };
    });
  }

  function removeRecipientSlot(index: number) {
    setDraft((prev) => {
      if (prev.recipients.length <= 1) return prev;
      const remaining = prev.recipients.filter((_, idx) => idx !== index);
      return {
        ...prev,
        mode: remaining.length === 1 ? "single" : prev.mode,
        recipients: remaining,
      };
    });
  }

  function cycleTopper(direction: -1 | 1) {
    const currentIndex = TOPPERS.findIndex((t) => t.key === draft.topperKey);
    const base = currentIndex >= 0 ? currentIndex : 0;
    const nextIndex = (base + direction + TOPPERS.length) % TOPPERS.length;
    setDraft((prev) => ({ ...prev, topperKey: TOPPERS[nextIndex].key }));
  }

  function validateStep(stepIndex: number): boolean {
    setStepError(null);
    const nextErrors: Record<string, string> = {};

    if (stepIndex === 0) {
      draft.recipients.forEach((recipient, idx) => {
        const trimmed = recipient.recipientDisplayName.trim();
        if (!trimmed) {
          nextErrors[`recipient-${idx}`] = "Please enter a name.";
        } else if (trimmed.length > FIELD_LIMITS.recipientDisplayName) {
          nextErrors[`recipient-${idx}`] =
            `Name must be ${FIELD_LIMITS.recipientDisplayName} characters or fewer.`;
        }
      });

      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setStepError(
          draft.recipients.length > 1
            ? "Add a name for each wall in your 3-wall gift set (or remove unused slots)."
            : "Type what friends should see on your 2026 wall."
        );
        return false;
      }
    }

    if (stepIndex === 3) {
      if (draft.revealAtLocal && !toIsoOrNull(draft.revealAtLocal)) {
        nextErrors.revealAt = "Please pick a valid reveal date and time.";
      }
      if (
        draft.submissionsCloseAtLocal &&
        !toIsoOrNull(draft.submissionsCloseAtLocal)
      ) {
        nextErrors.submissionsCloseAt =
          "Please pick a valid closing date and time.";
      }
      if (draft.enablePin) {
        const trimmedPin = draft.pin.trim();
        if (
          trimmedPin.length < FIELD_LIMITS.pinMin ||
          trimmedPin.length > FIELD_LIMITS.pinMax
        ) {
          nextErrors.pin = `PIN must be ${FIELD_LIMITS.pinMin} to ${FIELD_LIMITS.pinMax} characters.`;
        }
      }
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setShowMoreOptions(true);
        setStepError("Please check your extra options before saving.");
        return false;
      }
    }

    setFieldErrors({});
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(prev + 1, 3));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleBack() {
    setStepError(null);
    setFieldErrors({});
    setStep((prev) => Math.max(prev - 1, 0));
  }

  async function handleCreateWalls(allowSessionRetry = true) {
    if (!validateStep(0)) {
      setStep(0);
      return;
    }
    if (!validateStep(3)) {
      return;
    }

    setSubmitting(true);
    setStepError(null);

    const revealIso = toIsoOrNull(draft.revealAtLocal);
    const closeIso = toIsoOrNull(draft.submissionsCloseAtLocal);
    const pinValue = draft.enablePin ? draft.pin.trim() : null;

    const wallsPayload: CreateWallInput[] = draft.recipients.map((recipient) => {
      const chosenLayout = draft.customizeLayoutPerWall
        ? recipient.layoutKey
        : draft.defaultLayout;
      return {
        recipient_display_name: recipient.recipientDisplayName.trim(),
        title: recipient.title.trim() || null,
        relationship_note: recipient.relationshipNote.trim() || null,
        campaign_year: MEMORY_YEAR,
        theme_key: draft.themeKey,
        layout_key: chosenLayout,
        cover_key: mapLayoutToCover(chosenLayout),
        topper_key: draft.topperKey,
        prompt_memory: draft.promptMemory.trim() || DEFAULT_MEMORY_PROMPT,
        prompt_wish: draft.promptWish.trim() || DEFAULT_WISH_PROMPT,
        visibility_mode: draft.visibilityMode,
        approval_mode: draft.approvalMode,
        allow_photos: draft.allowPhotos,
        allow_anonymous: draft.allowAnonymous,
        pin: pinValue,
        reveal_at: revealIso,
        submissions_close_at: closeIso,
      };
    });

    try {
      const response = await fetch("/api/walls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walls: wallsPayload }),
      });

      const data = (await response.json().catch(() => ({}))) as
        | CreateWallsResponse
        | ApiErrorResponse;

      if (response.status === 401) {
        if (allowSessionRetry) {
          const supabase = createSupabaseBrowserClient();
          if (supabase) {
            const { data: refreshed } = await supabase.auth
              .refreshSession()
              .catch(() => ({ data: { session: null } }));
            if (refreshed.session?.user) {
              setAuthStatus("signed_in");
              await handleCreateWalls(false);
              return;
            }
          }
        }
        setAuthStatus("signed_out");
        setSignedInUser(null);
        setStepError(
          "Please sign in first to save your wall. Your draft stays safely kept in this browser so you will not lose anything."
        );
        return;
      }

      if (response.status === 503) {
        const err = data as ApiErrorResponse;
        setAuthStatus("unconfigured");
        setStepError(
          err.error ||
            "Supabase is not configured on this server yet. No wall was saved."
        );
        return;
      }

      if (
        !response.ok ||
        !("walls" in data) ||
        !Array.isArray(data.walls) ||
        data.walls.length === 0
      ) {
        const err = data as ApiErrorResponse;
        const firstDetail = err.details
          ? Object.values(err.details).flat()[0]
          : null;
        setStepError(
          firstDetail ||
            err.error ||
            "Could not create your wall right now. Please check your entries and try again."
        );
        return;
      }

      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore cleanup error.
      }

      setCreatedWalls(data.walls);
      setStep(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setStepError(
        "Could not reach the server to create your wall. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignInToSave() {
    if (!validateStep(0)) {
      setStep(0);
      return;
    }
    if (!validateStep(3)) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthStatus("unconfigured");
      setStepError(
        "Supabase is not configured on this server yet. No wall was saved."
      );
      return;
    }

    setGoogleSigningIn(true);
    setStepError(null);
    try {
      const nextCreatePath =
        draft.mode === "gift-set" ? "/create?mode=gift-set" : "/create";
      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(
        nextCreatePath
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setStepError(formatSupabaseAuthError(error, "google"));
        setGoogleSigningIn(false);
      }
    } catch (err) {
      setStepError(formatSupabaseAuthError(err, "google"));
      setGoogleSigningIn(false);
    }
  }

  async function handleGuestSignInAndSave() {
    if (!validateStep(0)) {
      setStep(0);
      return;
    }
    if (!validateStep(3)) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthStatus("unconfigured");
      setStepError(
        "Supabase is not configured on this server yet. No wall was saved."
      );
      return;
    }

    setGuestSigningIn(true);
    setStepError(null);
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error || !data.user) {
        setStepError(formatSupabaseAuthError(error, "guest"));
        return;
      }
      setAuthStatus("signed_in");
      await handleCreateWalls();
    } catch (err) {
      setStepError(formatSupabaseAuthError(err, "guest"));
    } finally {
      setGuestSigningIn(false);
    }
  }

  function handleResetForMore() {
    setCreatedWalls(null);
    setDraft(createInitialDraft("single"));
    setStep(0);
    setStepError(null);
    setFieldErrors({});
  }

  const wallCount = draft.recipients.length;
  const activeTopperMeta =
    TOPPERS.find((t) => t.key === draft.topperKey) ?? TOPPERS[0];
  const singleRecipient = draft.recipients[0];
  const singleDisplayName = singleRecipient
    ? singleRecipient.recipientDisplayName.slice(0, SINGLE_NAME_SOFT_MAX)
    : "";
  const singleNameLength = singleDisplayName.length;
  const activeExtrasSummary: string[] = [];
  if (draft.visibilityMode === "recipient_reveal") {
    activeExtrasSummary.push("Surprise Reveal");
  } else if (draft.visibilityMode === "creator_only") {
    activeExtrasSummary.push("Creator Only");
  }
  if (draft.approvalMode === "creator_approval") {
    activeExtrasSummary.push("Approval");
  }
  if (draft.enablePin) {
    activeExtrasSummary.push("PIN");
  }
  if (draft.revealAtLocal) {
    activeExtrasSummary.push("Reveal date");
  }
  if (draft.submissionsCloseAtLocal) {
    activeExtrasSummary.push("Close date");
  }

  return (
    <PageShell fullBleed chrome="none" maxWidth="mobile">
      <div
        data-yw-wall-mood={draft.themeKey}
        data-yw-wall-scene={draft.defaultLayout}
        className="relative flex min-h-[100dvh] flex-col px-4 pt-3 pb-6 overflow-x-clip"
      >
        <WallAtmosphereOverlay
          mood={draft.themeKey}
          layoutKey={draft.defaultLayout}
          hideMoon
        />

        {/* Minimal DecoMyTree Top Bar: <- Back | Deco My Wall | X Close */}
        <header className="relative z-10 flex items-center justify-between gap-2 h-11">
          {step === 0 ? (
            <Link
              href="/"
              aria-label="Back to home"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f5f8f4] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <ArrowLeftIcon size={17} />
            </Link>
          ) : step < 4 ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go to previous step"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f5f8f4] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <ArrowLeftIcon size={17} />
            </button>
          ) : (
            <Link
              href="/dashboard"
              aria-label="Go to My Walls"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f5f8f4] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
            >
              <ArrowLeftIcon size={17} />
            </Link>
          )}

          <span className="yw-font-display text-sm font-semibold tracking-tight text-[#f5f8f4]">
            {BRAND_MOTTO}
          </span>

          <Link
            href={step === 4 ? "/dashboard" : "/"}
            aria-label="Close creator"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f5f8f4] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
          >
            <CloseIcon size={17} />
          </Link>
        </header>

        {/* Thin 5-segment gold progress bar (1/5 .. 5/5) */}
        <div
          role="progressbar"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={5}
          aria-label={`Step ${step + 1} of 5`}
          className="relative z-10 mt-2 grid grid-cols-5 gap-1.5"
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              className={[
                "h-1 rounded-full transition-colors duration-200",
                idx <= step ? "bg-[#d2b579]" : "bg-white/15",
              ].join(" ")}
            />
          ))}
        </div>

        {/* Step Content Area */}
        <div className="relative z-10 flex-1 flex flex-col justify-between pt-6">
          <div className="space-y-4">
            {/* Honest upfront config / auth notices */}
            {authStatus === "unconfigured" && step < 4 ? (
              <Alert variant="warning" title="Database not configured yet">
                <p className="text-xs">
                  You can preview every step, but saving a wall requires
                  Supabase environment variables on this server.
                </p>
                {health?.missingEnv && health.missingEnv.length > 0 ? (
                  <p className="mt-1 text-[11px] yw-font-mono">
                    Missing: {health.missingEnv.join(", ")}
                  </p>
                ) : null}
              </Alert>
            ) : null}

            {authStatus === "signed_in" &&
            signedInUser &&
            !signedInUser.isAnonymous &&
            step < 4 ? (
              <div className="flex items-center justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d2b579]/35 bg-white/[0.06] px-3 py-1 text-[11px] text-[#e4efe9]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#38c196]"
                  />
                  <span>
                    Signed in
                    {signedInUser.providerLabel
                      ? ` with ${signedInUser.providerLabel}`
                      : ""}{" "}
                    as{" "}
                    <strong className="font-semibold text-[#f5f8f4]">
                      {signedInUser.displayName ?? signedInUser.email ?? "Owner"}
                    </strong>
                  </span>
                </span>
              </div>
            ) : null}

            {authStatus === "signed_out" && step < 3 ? (
              <div className="flex items-center justify-between gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[11px] text-[#c2d4cd]">
                <span>Previewing freely — sign in or continue as guest on Step 4 to save.</span>
                <Link
                  href={
                    draft.mode === "gift-set"
                      ? "/auth?next=%2Fcreate%3Fmode%3Dgift-set"
                      : "/auth?next=/create"
                  }
                  className="shrink-0 font-semibold text-[#e4ca90] underline hover:text-white"
                >
                  Sign in
                </Link>
              </div>
            ) : null}

            {authStatus === "signed_out" && step === 3 ? (
              <Alert
                variant="info"
                title="Sign in with Google to keep your wall safe"
                action={
                  <Link
                    href={
                      draft.mode === "gift-set"
                        ? "/auth?next=%2Fcreate%3Fmode%3Dgift-set"
                        : "/auth?next=/create"
                    }
                    className={buttonClasses({ variant: "glass", size: "sm" })}
                  >
                    <span>Email &amp; Password</span>
                    <ArrowRightIcon size={13} />
                  </Link>
                }
              >
                <span className="text-xs">
                  Sign in with Google below so you can unwrap secret notes from
                  any phone or browser. Your draft stays safely saved here while
                  you sign in.
                </span>
              </Alert>
            ) : null}

            {stepError ? (
              <Alert variant="error" title="Quick fix needed">
                {stepError}
              </Alert>
            ) : null}

            {/* STEP 1/5 — What should we call you? */}
            {step === 0 ? (
              <div className="space-y-6 pt-4 yw-pop-in">
                <div className="text-center space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
                    Step 1 of 5
                  </p>
                  <h1 className="yw-font-display text-[1.7rem] font-bold text-[#f5f8f4] leading-tight">
                    {draft.mode === "gift-set"
                      ? "Who are these 3 walls for?"
                      : "What should we call you?"}
                  </h1>
                  <p className="text-xs text-[#c2d4cd]">
                    {draft.mode === "gift-set"
                      ? "Each friend gets their own separate link — display name only."
                      : singleDisplayName.trim()
                        ? `Your page will show "${getSceneStageTitle(singleDisplayName, draft.defaultLayout)}".`
                        : "Shows cleanly at the top, like Maya's tree."}
                  </p>
                </div>

                {draft.mode === "single" && singleRecipient ? (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label htmlFor="single-wall-name" className="sr-only">
                        Your name or recipient name
                      </label>
                      <input
                        id="single-wall-name"
                        name="recipientDisplayName"
                        type="text"
                        required
                        maxLength={SINGLE_NAME_SOFT_MAX}
                        placeholder="e.g., Maya"
                        value={singleDisplayName}
                        onChange={(e) =>
                          updateRecipient(0, {
                            recipientDisplayName: e.target.value,
                          })
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleNext();
                          }
                        }}
                        className="w-full rounded-[20px] border border-white/20 bg-white/[0.07] px-5 py-4 text-center yw-font-display text-xl font-semibold text-[#f5f8f4] placeholder:text-[#c2d4cd]/60 focus:border-[#d2b579] focus:bg-white/[0.11] focus:outline-none focus:ring-2 focus:ring-[#d2b579]/35 transition-colors"
                      />
                      <div className="flex items-center justify-between px-2 text-xs">
                        <span className="text-[#f08480]">
                          {fieldErrors["recipient-0"] ?? ""}
                        </span>
                        <span className="tabular-nums text-[#c2d4cd]">
                          {singleNameLength}/{SINGLE_NAME_SOFT_MAX}
                        </span>
                      </div>
                      {signedInUser?.displayName && !singleDisplayName.trim() ? (
                        <div className="flex justify-center pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateRecipient(0, {
                                recipientDisplayName: signedInUser.displayName!.slice(
                                  0,
                                  SINGLE_NAME_SOFT_MAX
                                ),
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#d2b579]/45 bg-[#d2b579]/15 px-3 py-1 text-xs font-semibold text-[#f3dfb1] hover:bg-[#d2b579]/25 transition-colors"
                          >
                            <UserIcon size={12} />
                            <span>
                              Use my name: {signedInUser.displayName.slice(0, SINGLE_NAME_SOFT_MAX)}
                            </span>
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {/* Optional custom title & welcome note */}
                    <div className="text-center">
                      <button
                        type="button"
                        aria-expanded={showCustomDetails}
                        onClick={() => setShowCustomDetails((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#c2d4cd] hover:text-[#f5f8f4]"
                      >
                        <ChevronDownIcon
                          size={13}
                          className={
                            showCustomDetails
                              ? "rotate-180 transition-transform"
                              : "transition-transform"
                          }
                        />
                        <span>
                          {showCustomDetails
                            ? "Hide optional poster note"
                            : "Add optional poster note"}
                        </span>
                      </button>
                    </div>

                    {showCustomDetails ? (
                      <div className="rounded-[22px] border border-white/14 bg-white/[0.05] p-4 space-y-3">
                        <Input
                          label="Custom poster title (optional)"
                          maxLength={FIELD_LIMITS.wallTitle}
                          placeholder={
                            singleRecipient.recipientDisplayName.trim()
                              ? getSceneStageTitle(
                                  singleRecipient.recipientDisplayName,
                                  draft.defaultLayout
                                )
                              : "My tree"
                          }
                          value={singleRecipient.title}
                          onChange={(e) =>
                            updateRecipient(0, { title: e.target.value })
                          }
                        />
                        <Textarea
                          label="Welcome note for friends (optional)"
                          rows={2}
                          maxLength={FIELD_LIMITS.relationshipNote}
                          placeholder={`Hang a free gift or ${WISH_YEAR} wish!`}
                          value={singleRecipient.relationshipNote}
                          onChange={(e) =>
                            updateRecipient(0, {
                              relationshipNote: e.target.value,
                            })
                          }
                        />
                      </div>
                    ) : null}

                    {/* Subtle pill link to 3-wall gift set */}
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => switchMode("gift-set")}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold yw-font-display text-[#e4ca90] hover:bg-white/12 transition-colors"
                      >
                        <GiftIcon size={13} />
                        <span>Or make a 3-wall gift set for 3 friends</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {draft.recipients.map((recipient, idx) => (
                      <div
                        key={recipient.key}
                        className="rounded-[22px] border border-white/14 bg-white/[0.05] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold yw-font-display text-[#e4ca90]">
                            Friend {idx + 1} (separate link)
                          </span>
                          {draft.recipients.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => removeRecipientSlot(idx)}
                              className="inline-flex items-center gap-1 text-xs text-[#c2d4cd] hover:text-[#f08480]"
                            >
                              <DeleteIcon size={13} />
                              <span>Remove</span>
                            </button>
                          ) : null}
                        </div>
                        <Input
                          label={`Friend ${idx + 1}'s display name`}
                          required
                          maxLength={FIELD_LIMITS.recipientDisplayName}
                          placeholder={
                            idx === 0
                              ? "e.g., Maya"
                              : idx === 1
                                ? "e.g., Sam"
                                : "e.g., Jordan"
                          }
                          value={recipient.recipientDisplayName}
                          error={fieldErrors[`recipient-${idx}`]}
                          onChange={(e) =>
                            updateRecipient(idx, {
                              recipientDisplayName: e.target.value,
                            })
                          }
                        />
                      </div>
                    ))}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => switchMode("single")}
                        className="text-xs font-semibold text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4]"
                      >
                        Just 1 wall instead
                      </button>

                      {draft.recipients.length < MAX_BATCH_WALLS ? (
                        <button
                          type="button"
                          onClick={addRecipientSlot}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#e4ca90] hover:underline"
                        >
                          <AddIcon size={13} />
                          <span>Add friend (up to {MAX_BATCH_WALLS})</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* STEP 2/5 — Pick a Wall, Tree, or House + Background & Tree Color Mood */}
            {step === 1 ? (
              <div className="space-y-4 yw-pop-in">
                <div className="text-center space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
                    Step 2 of 5
                  </p>
                  <h1 className="yw-font-display text-[1.6rem] font-bold text-[#f5f8f4] leading-tight">
                    Pick your scene &amp; background
                  </h1>
                  <p className="text-xs text-[#d0dfdb]">
                    Choose a Wall, Tree, or House and pick your winter sky &amp; tree mood.
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Choose 3D backdrop scene"
                  className="grid grid-cols-3 gap-2.5"
                >
                  {LAYOUTS.map((layout) => (
                    <StylePreviewCard
                      key={layout.key}
                      layout={layout}
                      topperKey={draft.topperKey}
                      mood={draft.themeKey}
                      selected={draft.defaultLayout === layout.key}
                      onSelect={() =>
                        setDraft((prev) => ({
                          ...prev,
                          defaultLayout: layout.key,
                          coverKey: mapLayoutToCover(layout.key),
                          recipients: prev.customizeLayoutPerWall
                            ? prev.recipients
                            : prev.recipients.map((r) => ({
                                ...r,
                                layoutKey: layout.key,
                              })),
                        }))
                      }
                    />
                  ))}
                </div>

                {/* Background Sky & Tree Color Mood Picker right beside scene selection */}
                <div className="rounded-[22px] border border-white/14 bg-black/25 p-3.5 backdrop-blur-md space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
                      Background &amp; tree color
                    </p>
                    <span className="text-[11px] font-medium text-[#d6e4e0]">
                      {getWallAtmosphere(draft.themeKey).treeMoodLabel}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Choose background sky and tree color mood"
                    className="grid grid-cols-5 gap-1.5"
                  >
                    {WALL_ATMOSPHERE_LIST.map((moodItem) => {
                      const selected = draft.themeKey === moodItem.key;
                      return (
                        <button
                          key={moodItem.key}
                          type="button"
                          aria-pressed={selected}
                          data-selected={selected ? "true" : undefined}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              themeKey: moodItem.key,
                            }))
                          }
                          className={[
                            "flex flex-col items-center gap-1 rounded-2xl border px-1 py-2 text-center transition-all",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
                            selected
                              ? "border-[#ebd399] bg-white/16 text-[#f8fbfa] shadow-sm"
                              : "border-white/12 bg-white/[0.04] text-[#c8d8d4] hover:border-white/30 hover:bg-white/[0.09]",
                          ].join(" ")}
                        >
                          <span
                            aria-hidden="true"
                            className="h-7 w-7 rounded-full border border-white/55 shadow-inner"
                            style={{
                              background: `linear-gradient(145deg, ${moodItem.previewSwatches[0]} 0%, ${moodItem.previewSwatches[1]} 52%, ${moodItem.previewSwatches[2]} 100%)`,
                            }}
                          />
                          <span className="text-[10px] font-semibold yw-font-display leading-none">
                            {moodItem.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-center text-[11px] leading-snug text-[#c8d8d4]">
                    {getWallAtmosphere(draft.themeKey).description}
                  </p>
                </div>

                {/* Optional per-friend scene toggle for 3-wall gift sets */}
                {draft.recipients.length > 1 ? (
                  <div className="rounded-2xl border border-white/14 bg-white/[0.05] p-3.5 space-y-2.5">
                    <Toggle
                      label="Pick a different scene per friend"
                      checked={draft.customizeLayoutPerWall}
                      onChange={(checked) =>
                        setDraft((prev) => ({
                          ...prev,
                          customizeLayoutPerWall: checked,
                        }))
                      }
                    />
                    {draft.customizeLayoutPerWall ? (
                      <div className="space-y-2 pt-1">
                        {draft.recipients.map((recipient, idx) => (
                          <div
                            key={recipient.key}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-semibold text-[#f5f8f4] truncate">
                              {recipient.recipientDisplayName ||
                                `Friend ${idx + 1}`}
                            </span>
                            <div className="flex gap-1">
                              {LAYOUTS.map((l) => (
                                <button
                                  key={l.key}
                                  type="button"
                                  onClick={() =>
                                    updateRecipient(idx, { layoutKey: l.key })
                                  }
                                  aria-pressed={recipient.layoutKey === l.key}
                                  className={[
                                    "rounded-full border px-2.5 py-1 text-[11px] font-semibold yw-font-display",
                                    recipient.layoutKey === l.key
                                      ? "border-[#d2b579] bg-[#d2b579] text-[#0b2522]"
                                      : "border-white/15 bg-white/[0.06] text-[#c2d4cd]",
                                  ].join(" ")}
                                >
                                  {l.shortLabel}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* STEP 3/5 — Choose a free topper */}
            {step === 2 ? (
              <div className="space-y-4 yw-pop-in">
                <div className="text-center space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
                    Step 3 of 5
                  </p>
                  <h1 className="yw-font-display text-[1.65rem] font-bold text-[#f5f8f4] leading-tight">
                    Choose a free topper
                  </h1>
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#c2d4cd]">
                    <span>{activeTopperMeta.label}</span>
                    <span className="rounded-full bg-[#d2b579]/20 border border-[#d2b579]/45 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e4ca90]">
                      Free
                    </span>
                  </p>
                </div>

                {/* Live scene + topper preview flanked by < / > chevrons */}
                <div className="relative flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => cycleTopper(-1)}
                    aria-label="Previous topper"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-[#f5f8f4] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    <ArrowLeftIcon size={16} />
                  </button>

                  <div className="w-full max-w-[235px] overflow-hidden rounded-[24px] border border-[#d2b579]/35 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.65)]">
                    <CuteSceneBackdrop
                      layoutKey={draft.defaultLayout}
                      topperKey={draft.topperKey}
                      mood={draft.themeKey}
                      topperSize={48}
                    >
                      {PREVIEW_CHARM_VARIANTS.map((variant, idx) => {
                        const sceneSlots = SCENE_GIFT_SLOTS[draft.defaultLayout];
                        const slot =
                          sceneSlots[PREVIEW_SLOT_INDICES[idx]] ??
                          sceneSlots[idx];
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
                            <CuteGiftCharm
                              variant={variant}
                              size={36}
                              shining
                              animated
                            />
                          </span>
                        );
                      })}
                    </CuteSceneBackdrop>
                  </div>

                  <button
                    type="button"
                    onClick={() => cycleTopper(1)}
                    aria-label="Next topper"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-[#f5f8f4] hover:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    <ChevronRightIcon size={17} />
                  </button>
                </div>

                {/* Responsive grid of all 6 FREE toppers (zero horizontal scrollbar) */}
                <div
                  role="group"
                  aria-label="Choose from 6 free toppers"
                  className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-0.5"
                >
                  {TOPPERS.map((topper) => {
                    const selected = draft.topperKey === topper.key;
                    return (
                      <button
                        key={topper.key}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            topperKey: topper.key,
                          }))
                        }
                        aria-pressed={selected}
                        data-selected={selected ? "true" : undefined}
                        className="yw-glass-tile relative flex flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                      >
                        <CuteTopper topperKey={topper.key} size={32} />
                        <span className="text-[10px] font-semibold yw-font-display text-[#f5f8f4] leading-none">
                          {TOPPER_SHORT_LABELS[topper.key]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* STEP 4/5 — Pick a mood & secret notes */}
            {step === 3 ? (
              <div className="space-y-4 yw-pop-in">
                <div className="text-center space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
                    Step 4 of 5
                  </p>
                  <h1 className="yw-font-display text-[1.6rem] font-bold text-[#f5f8f4] leading-tight">
                    Privacy &amp; secret notes
                  </h1>
                  <p className="text-xs text-[#c2d4cd]">
                    You can change your background or privacy any time from your wall.
                  </p>
                </div>

                {/* Horizontal strip of 5 sky & tree moods */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#c2d4cd]">
                    Background sky &amp; tree mood
                  </p>
                  <div
                    role="group"
                    aria-label="Choose a wall background mood"
                    className="flex flex-wrap gap-2"
                  >
                    {WALL_ATMOSPHERE_LIST.map((moodItem) => {
                      const selected = draft.themeKey === moodItem.key;
                      return (
                        <button
                          key={moodItem.key}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              themeKey: moodItem.key,
                            }))
                          }
                          aria-pressed={selected}
                          data-selected={selected ? "true" : undefined}
                          className="yw-glass-tile inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold yw-font-display text-[#f5f8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-white/55"
                            style={{
                              background: `linear-gradient(135deg, ${moodItem.previewSwatches[0]} 0%, ${moodItem.previewSwatches[2]} 100%)`,
                            }}
                          />
                          <span>{moodItem.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clean Secret Notes ON toggle card */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        visibilityMode: "gifts_only",
                      }))
                    }
                    aria-pressed={draft.visibilityMode === "gifts_only"}
                    data-selected={
                      draft.visibilityMode === "gifts_only" ? "true" : undefined
                    }
                    className="yw-glass-tile w-full rounded-[22px] p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/20 text-[#e4ca90] border border-[#d2b579]/40">
                        <LockIcon size={15} />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="yw-font-display text-sm font-semibold text-[#f5f8f4]">
                            Secret notes ON
                          </span>
                          <Badge
                            variant="scheduled"
                            size="sm"
                            showDefaultIcon={false}
                          >
                            Recommended
                          </Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-[#c2d4cd]">
                          Friends see your shining gifts, only you read the
                          messages!
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        visibilityMode: "link_can_view",
                      }))
                    }
                    aria-pressed={draft.visibilityMode === "link_can_view"}
                    data-selected={
                      draft.visibilityMode === "link_can_view"
                        ? "true"
                        : undefined
                    }
                    className="yw-glass-tile w-full rounded-[22px] p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#c2d4cd] border border-white/15">
                        <UnlockIcon size={15} />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="yw-font-display text-sm font-semibold text-[#f5f8f4] block">
                          Open wall (everyone with the link can read)
                        </span>
                        <p className="text-xs leading-relaxed text-[#c2d4cd]">
                          Great for a shared group keepsake where friends read
                          notes together.
                        </p>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Honest unlisted link assurance */}
                <p className="flex items-start gap-2 rounded-2xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#c2d4cd]">
                  <ShieldIcon
                    size={14}
                    className="mt-0.5 shrink-0 text-[#e4ca90]"
                  />
                  <span>
                    Every wall gets an unlisted link excluded from search
                    engines. Open &ldquo;Optional PIN, reveal date &amp;
                    approval&rdquo; below for extra locks.
                  </span>
                </p>

                {/* Collapsible optional PIN / reveal date / approval drawer */}
                <div className="rounded-[22px] border border-white/14 bg-white/[0.04] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowMoreOptions((prev) => !prev)}
                    aria-expanded={showMoreOptions}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold yw-font-display text-[#f5f8f4] hover:bg-white/[0.07] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <SparkIcon
                        size={14}
                        className="text-[#e4ca90] shrink-0"
                      />
                      <span className="truncate">
                        Optional PIN, reveal date &amp; approval
                      </span>
                      {activeExtrasSummary.length > 0 ? (
                        <Badge
                          variant="scheduled"
                          size="sm"
                          showDefaultIcon={false}
                        >
                          {activeExtrasSummary.length} on
                        </Badge>
                      ) : null}
                    </span>
                    <ChevronDownIcon
                      size={15}
                      className={
                        showMoreOptions
                          ? "rotate-180 transition-transform shrink-0"
                          : "transition-transform shrink-0"
                      }
                    />
                  </button>

                  {showMoreOptions ? (
                    <div className="border-t border-white/12 p-4 space-y-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#f5f8f4]">
                          Special viewing modes
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              {
                                value: "recipient_reveal" as VisibilityMode,
                                label: "Surprise Reveal",
                              },
                              {
                                value: "creator_only" as VisibilityMode,
                                label: "Creator Only",
                              },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  visibilityMode: opt.value,
                                }))
                              }
                              aria-pressed={draft.visibilityMode === opt.value}
                              className={[
                                "rounded-xl border px-3 py-2 text-xs font-semibold yw-font-display transition-colors",
                                draft.visibilityMode === opt.value
                                  ? "border-[#d2b579] bg-[#d2b579]/20 text-[#f5f8f4]"
                                  : "border-white/15 bg-white/[0.05] text-[#c2d4cd]",
                              ].join(" ")}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <Toggle
                        label="Approve gifts before they hang"
                        description="New gifts wait in your private pending queue until approved."
                        checked={draft.approvalMode === "creator_approval"}
                        onChange={(checked) =>
                          setDraft((prev) => ({
                            ...prev,
                            approvalMode: checked
                              ? "creator_approval"
                              : "immediate",
                          }))
                        }
                      />

                      <div className="space-y-2.5 border-t border-white/10 pt-3">
                        <Toggle
                          label="Require a shared PIN to open wall"
                          description="Stored as a salted hash. Visitors enter this PIN first."
                          checked={draft.enablePin}
                          onChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              enablePin: checked,
                              pin: checked ? prev.pin : "",
                            }))
                          }
                        />
                        {draft.enablePin ? (
                          <Input
                            label="Wall PIN (4 to 12 characters)"
                            type="text"
                            autoComplete="off"
                            minLength={FIELD_LIMITS.pinMin}
                            maxLength={FIELD_LIMITS.pinMax}
                            placeholder="e.g., 2026"
                            value={draft.pin}
                            error={fieldErrors.pin}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                pin: e.target.value,
                              }))
                            }
                          />
                        ) : null}
                      </div>

                      <div className="space-y-3 border-t border-white/10 pt-3">
                        <Toggle
                          label="Allow optional photo uploads"
                          description="Up to 3 JPEG/PNG/WebP photos per gift. EXIF stripped."
                          checked={draft.allowPhotos}
                          onChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              allowPhotos: checked,
                            }))
                          }
                        />
                        <Toggle
                          label="Allow secret anonymous nicknames"
                          description="Let friends choose to sign as Secret."
                          checked={draft.allowAnonymous}
                          onChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              allowAnonymous: checked,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-3 border-t border-white/10 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#e4ca90]">
                            Quick New Year preset
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  revealAtLocal: NEW_YEAR_2027_LOCAL_INPUT,
                                }))
                              }
                              aria-pressed={
                                draft.revealAtLocal === NEW_YEAR_2027_LOCAL_INPUT
                              }
                              className={[
                                "rounded-full border px-2.5 py-1 text-[11px] font-semibold yw-font-display transition-colors",
                                draft.revealAtLocal === NEW_YEAR_2027_LOCAL_INPUT
                                  ? "border-[#e4ca90] bg-[#d2b579]/25 text-[#fff9f2]"
                                  : "border-white/15 bg-white/[0.06] text-[#f3dfb1] hover:border-[#e4ca90]/60",
                              ].join(" ")}
                            >
                              Jan 1, {WISH_YEAR} · 12:00 AM
                            </button>
                            {draft.revealAtLocal ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    revealAtLocal: "",
                                  }))
                                }
                                className="text-[11px] font-medium text-[#c2d4cd] underline underline-offset-2 hover:text-white"
                              >
                                Clear
                              </button>
                            ) : null}
                          </div>
                        </div>
                        <Input
                          label="Surprise Reveal date & time (optional)"
                          type="datetime-local"
                          value={draft.revealAtLocal}
                          error={fieldErrors.revealAt}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              revealAtLocal: e.target.value,
                            }))
                          }
                          hint="Keeps messages sealed with a countdown until this time."
                        />
                        <Input
                          label="Submissions close date & time (optional)"
                          type="datetime-local"
                          value={draft.submissionsCloseAtLocal}
                          error={fieldErrors.submissionsCloseAt}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              submissionsCloseAtLocal: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-3 border-t border-white/10 pt-3">
                        <Input
                          label={`${MEMORY_YEAR} memory prompt`}
                          maxLength={FIELD_LIMITS.prompt}
                          value={draft.promptMemory}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              promptMemory: e.target.value,
                            }))
                          }
                        />
                        <Input
                          label={`${WISH_YEAR} wish prompt`}
                          maxLength={FIELD_LIMITS.prompt}
                          value={draft.promptWish}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              promptWish: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* STEP 5/5 — Instant Share Screen */}
            {step === 4 && createdWalls ? (
              <ShareCreatedWallsStep
                walls={createdWalls}
                origin={origin}
                onCreateMore={handleResetForMore}
              />
            ) : null}
          </div>

          {/* Anchored Bottom Action CTA for Steps 1..4 */}
          {step < 4 ? (
            <div className="pt-6 space-y-2.5">
              {step < 3 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  rightIcon={<ArrowRightIcon size={17} />}
                  onClick={handleNext}
                >
                  Next
                </Button>
              ) : authStatus === "signed_out" ? (
                <>
                  <Button
                    type="button"
                    variant="gold"
                    size="lg"
                    fullWidth
                    leftIcon={<GoogleGlyphIcon size={18} />}
                    loading={googleSigningIn}
                    loadingText="Opening Google sign-in..."
                    disabled={guestSigningIn || submitting}
                    onClick={() => void handleGoogleSignInToSave()}
                  >
                    {wallCount > 1
                      ? `Sign in with Google & Save ${wallCount} Walls`
                      : "Sign in with Google & Save Wall"}
                  </Button>

                  <Button
                    type="button"
                    variant="glass"
                    size="md"
                    fullWidth
                    leftIcon={<UserIcon size={15} />}
                    loading={guestSigningIn || submitting}
                    loadingText={
                      wallCount > 1
                        ? `Starting guest session & saving ${wallCount} walls...`
                        : "Starting guest session & saving..."
                    }
                    disabled={googleSigningIn}
                    onClick={() => void handleGuestSignInAndSave()}
                  >
                    {wallCount > 1
                      ? `Continue as Guest & Save ${wallCount} Walls`
                      : "Continue as Guest (This browser only)"}
                  </Button>

                  <div className="pt-1 text-center">
                    <Link
                      href={
                        draft.mode === "gift-set"
                          ? "/auth?next=%2Fcreate%3Fmode%3Dgift-set"
                          : "/auth?next=/create"
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4]"
                    >
                      <span>Or sign in with Email &amp; Password</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                  </div>
                </>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                  loadingText={
                    wallCount > 1
                      ? `Saving ${wallCount} walls...`
                      : "Saving your wall..."
                  }
                  disabled={authStatus === "unconfigured"}
                  rightIcon={<ArrowRightIcon size={17} />}
                  onClick={() => void handleCreateWalls()}
                >
                  {wallCount > 1
                    ? `Save ${wallCount} separate walls`
                    : "Save my wall"}
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </PageShell>
  );
}
