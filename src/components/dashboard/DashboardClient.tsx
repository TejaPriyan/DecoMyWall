"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AddIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  CuteGiftCharm,
  DeleteIcon,
  EmptyDashboardIllustration,
  GiftIcon,
  GoogleGlyphIcon,
  RefreshIcon,
  ShareIcon,
  ShieldIcon,
  SparkIcon,
  UserIcon,
} from "@/components/artwork";
import {
  Alert,
  Button,
  CopyButton,
  EmptyState,
  LoadingSkeleton,
  Modal,
  QRCodeCard,
  buttonClasses,
} from "@/components/ui";
import {
  BRAND_NAME,
  MEMORY_YEAR,
  contributorInvite,
  contributorInviteText,
  getSceneShareLabel,
  recipientReveal,
} from "@/config/brand";
import { SharePreviewBanner } from "@/components/wall/SharePreviewBanner";
import { InstagramStorySharePanel } from "@/components/wall/InstagramStorySharePanel";
import { SupportNotificationsBanner } from "@/components/support/SupportNotificationsBanner";
import {
  extractUserDisplayName,
  formatSupabaseAuthError,
  getAuthProviderLabel,
} from "@/lib/supabase/auth-helpers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ApiErrorResponse, WallSummary } from "@/types/yearwoven";
import { DeleteAccountModal } from "./DeleteAccountModal";
import { WallCard } from "./WallCard";

type LoadState =
  | { status: "loading" }
  | { status: "unconfigured"; message: string; missingEnv?: string[] }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; walls: WallSummary[] };

export function DashboardClient() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string | null>(null);
  const [authProvider, setAuthProvider] = useState<string>("");
  const [isAnonymousGuest, setIsAnonymousGuest] = useState(false);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [guestSigningIn, setGuestSigningIn] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const [confirmGuestSignOut, setConfirmGuestSignOut] = useState(false);
  const [origin, setOrigin] = useState<string>("");
  const [supportsNativeShare, setSupportsNativeShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [qrWall, setQrWall] = useState<WallSummary | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [accountDeletedMessage, setAccountDeletedMessage] = useState<
    string | null
  >(null);

  const fetchWalls = useCallback(async (allowSessionRetry = true) => {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/walls", { cache: "no-store" });
      const payload = (await response.json().catch(() => ({}))) as
        | { walls?: WallSummary[] }
        | ApiErrorResponse;

      if (response.status === 503) {
        const err = payload as ApiErrorResponse;
        setState({
          status: "unconfigured",
          message:
            err.error ||
            "Supabase is not configured on this server. Add your Supabase environment variables to create and save walls.",
          missingEnv: err.missingEnv,
        });
        return;
      }

      if (response.status === 401) {
        if (allowSessionRetry) {
          const supabase = createSupabaseBrowserClient();
          if (supabase) {
            const { data: refreshed } = await supabase.auth
              .refreshSession()
              .catch(() => ({ data: { session: null } }));
            if (refreshed.session?.user) {
              setIsAnonymousGuest(Boolean(refreshed.session.user.is_anonymous));
              setUserEmail(refreshed.session.user.email ?? null);
              setUserDisplayName(
                extractUserDisplayName(refreshed.session.user.user_metadata)
              );
              setAuthProvider(getAuthProviderLabel(refreshed.session.user));
              await fetchWalls(false);
              return;
            }
          }
        }
        setState({ status: "unauthenticated" });
        return;
      }

      if (
        !response.ok ||
        !("walls" in payload) ||
        !Array.isArray(payload.walls)
      ) {
        const err = payload as ApiErrorResponse;
        setState({
          status: "error",
          message:
            err.error || "Could not load your walls right now. Please try again.",
        });
        return;
      }

      setState({ status: "ready", walls: payload.walls });
    } catch {
      setState({
        status: "error",
        message: "Could not reach the server. Please check your connection.",
      });
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    setSupportsNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    const syncUser = (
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
      if (!user) {
        setIsAnonymousGuest(false);
        setUserEmail(null);
        setUserDisplayName(null);
        setAuthProvider("");
        return;
      }
      setIsAnonymousGuest(Boolean(user.is_anonymous));
      setUserEmail(user.email ?? null);
      setUserDisplayName(extractUserDisplayName(user.user_metadata));
      setAuthProvider(getAuthProviderLabel(user));
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (data.session?.user) {
          syncUser(data.session.user);
        } else {
          return supabase.auth
            .getUser()
            .then(({ data: userData }) => syncUser(userData.user ?? null));
        }
      })
      .catch(() => undefined);

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      syncUser(session?.user ?? null);
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        void fetchWalls(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchWalls]);

  useEffect(() => {
    void fetchWalls();
  }, [fetchWalls]);

  async function handleGoogleSignIn() {
    setGuestError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setGuestError(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setGoogleSigningIn(true);
    try {
      const redirectTo = `${window.location.origin}/api/auth/callback?next=%2Fdashboard`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setGuestError(formatSupabaseAuthError(error, "google"));
        setGoogleSigningIn(false);
      }
    } catch (err) {
      setGuestError(formatSupabaseAuthError(err, "google"));
      setGoogleSigningIn(false);
    }
  }

  async function handleContinueAsGuest() {
    setGuestError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setGuestError(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setGuestSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error || !data.user) {
        setGuestError(formatSupabaseAuthError(error, "guest"));
        return;
      }
      setIsAnonymousGuest(true);
      setUserEmail(null);
      setConfirmGuestSignOut(false);
      await fetchWalls();
    } catch (err) {
      setGuestError(formatSupabaseAuthError(err, "guest"));
    } finally {
      setGuestSigningIn(false);
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setUserEmail(null);
    setUserDisplayName(null);
    setAuthProvider("");
    setIsAnonymousGuest(false);
    setConfirmGuestSignOut(false);
    if (typeof window !== "undefined") {
      window.location.assign("/auth");
    } else {
      router.push("/auth");
      router.refresh();
    }
  }

  async function handleNativeShare(wall: WallSummary) {
    if (!supportsNativeShare) return;
    const baseOrigin =
      origin || (typeof window !== "undefined" ? window.location.origin : "");
    const shareUrl = `${baseOrigin}/w/${wall.random_slug}`;
    const scene = getSceneShareLabel(wall.layout_key);
    try {
      await navigator.share({
        title: `Deco ${wall.recipient_display_name}'s ${scene} — Wish me a New Year!`,
        text: contributorInviteText(
          wall.recipient_display_name,
          wall.layout_key
        ),
        url: shareUrl,
      });
      setShareFeedback("Shared via your device share sheet.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setShareFeedback("Could not open share sheet. Use Copy link instead.");
    }
  }

  const walls = state.status === "ready" ? state.walls : [];
  const totalGifts = walls.reduce((sum, w) => sum + w.published_count, 0);
  const totalPending = walls.reduce((sum, w) => sum + w.pending_count, 0);
  const qrShareUrl = qrWall ? `${origin}/w/${qrWall.random_slug}` : "";
  const qrInviteMessage = qrWall
    ? contributorInvite(
        qrWall.recipient_display_name,
        qrShareUrl,
        qrWall.layout_key
      )
    : "";
  const qrRevealMessage = qrWall
    ? recipientReveal(qrShareUrl, qrWall.recipient_display_name)
    : "";

  return (
    <div className="space-y-5">
      {/* Compact cozy pocket header */}
      <div className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
          My {MEMORY_YEAR} Walls
        </p>
        <h1 className="yw-font-display text-2xl sm:text-[1.85rem] font-bold text-[#f5f8f4] leading-tight">
          {!isAnonymousGuest && userDisplayName
            ? `Welcome, ${userDisplayName}`
            : `People who made my ${MEMORY_YEAR}`}
        </h1>
        {state.status === "ready" && !isAnonymousGuest && (userDisplayName || userEmail) ? (
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d2b579]/35 bg-white/[0.07] px-3 py-1 text-[11px] text-[#e4efe9]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#38c196]"
              />
              <span>
                Signed in{authProvider ? ` with ${authProvider}` : ""} as{" "}
                <strong className="font-semibold text-[#f5f8f4]">
                  {userDisplayName ?? userEmail}
                </strong>
              </span>
            </span>
          </div>
        ) : null}
        {state.status === "ready" && walls.length > 0 ? (
          <p className="text-xs text-[#c2d4cd]">
            {walls.length} {walls.length === 1 ? "wall" : "walls"} ·{" "}
            {totalGifts} {totalGifts === 1 ? "gift hanging" : "gifts hanging"}
            {totalPending > 0 ? ` · ${totalPending} awaiting approval` : ""}
          </p>
        ) : null}

        <div className="flex flex-col gap-2 pt-2">
          <Link
            href="/create"
            className={buttonClasses({
              variant: "primary",
              size: "md",
              fullWidth: true,
            })}
          >
            <AddIcon size={16} />
            <span>
              {walls.length > 0 ? "Deco another wall" : `Deco a ${MEMORY_YEAR} wall`}
            </span>
          </Link>
          <Link
            href="/create?mode=gift-set"
            className={buttonClasses({
              variant: "glass",
              size: "sm",
              fullWidth: true,
            })}
          >
            <GiftIcon size={14} className="text-[#e4ca90]" />
            <span>3-Wall Gift Set</span>
          </Link>
        </div>
      </div>

      {accountDeletedMessage ? (
        <Alert variant="success" title="Account deleted">
          {accountDeletedMessage}
        </Alert>
      ) : null}

      {/* Loading state */}
      {state.status === "loading" ? (
        <LoadingSkeleton variant="list" />
      ) : null}

      {/* Unconfigured Supabase state */}
      {state.status === "unconfigured" ? (
        <div className="space-y-4">
          <Alert variant="warning" title="Database not configured yet">
            <p className="text-xs">{state.message}</p>
            {state.missingEnv && state.missingEnv.length > 0 ? (
              <p className="mt-1.5 text-[11px] yw-font-mono">
                Missing: {state.missingEnv.join(", ")}
              </p>
            ) : null}
          </Alert>
          <EmptyState
            illustration={
              <EmptyDashboardIllustration className="w-full h-auto" />
            }
            eyebrow="Sample playground"
            title="Peek at Maya's 2026 Wish Tree"
            description="Once Supabase environment variables are added in .env.local, your saved walls will appear right in this pocket list."
            action={
              <Link
                href="/sample"
                className={buttonClasses({ variant: "gold", size: "md" })}
              >
                <span>Open Sample Wall</span>
                <ArrowRightIcon size={15} />
              </Link>
            }
          />
        </div>
      ) : null}

      {/* Signed-out state */}
      {state.status === "unauthenticated" ? (
        <div className="space-y-4">
          {guestError ? (
            <Alert variant="error" title="Could not start guest session">
              {guestError}
            </Alert>
          ) : null}

          <EmptyState
            illustration={
              <div className="flex items-center justify-center gap-1.5 py-2">
                <CuteGiftCharm variant="crystal-bunny" size={50} shining animated />
                <CuteGiftCharm variant="velvet-choco-box" size={56} shining animated />
                <CuteGiftCharm variant="sparkle-bear" size={50} shining animated />
              </div>
            }
            eyebrow="Owner sign-in"
            title={`Sign in to see your ${MEMORY_YEAR} walls`}
            description="Sign in with Google to unwrap secret notes and manage your walls from any device, or use Email or a temporary Guest session."
            action={
              <div className="flex flex-col items-center justify-center gap-2.5 w-full max-w-xs mx-auto">
                <Button
                  type="button"
                  variant="gold"
                  size="lg"
                  fullWidth
                  leftIcon={<GoogleGlyphIcon size={18} />}
                  loading={googleSigningIn}
                  loadingText="Opening Google sign-in..."
                  disabled={guestSigningIn}
                  onClick={() => void handleGoogleSignIn()}
                >
                  Continue with Google
                </Button>
                <Link
                  href="/auth?next=/dashboard"
                  className={buttonClasses({
                    variant: "glass",
                    size: "md",
                    fullWidth: true,
                  })}
                >
                  <span>Sign in with Email</span>
                  <ArrowRightIcon size={15} />
                </Link>
                <Button
                  type="button"
                  variant="glass"
                  size="sm"
                  fullWidth
                  leftIcon={<UserIcon size={14} />}
                  loading={guestSigningIn}
                  loadingText="Starting guest session..."
                  disabled={googleSigningIn}
                  onClick={() => void handleContinueAsGuest()}
                >
                  Continue as Guest (This browser only)
                </Button>
              </div>
            }
            secondaryAction={
              <Link
                href="/sample"
                className={buttonClasses({ variant: "glass", size: "sm" })}
              >
                Try sample wall
              </Link>
            }
          />
        </div>
      ) : null}

      {/* Error state */}
      {state.status === "error" ? (
        <Alert
          variant="error"
          title="Could not load your walls"
          action={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshIcon size={14} />}
              onClick={() => void fetchWalls()}
            >
              Retry
            </Button>
          }
        >
          {state.message}
        </Alert>
      ) : null}

      {/* Ready state */}
      {state.status === "ready" ? (
        <>
          <SupportNotificationsBanner context="dashboard" />

          {isAnonymousGuest ? (
            <Alert
              variant="info"
              icon={<SparkIcon size={18} />}
              title="Guest session active — keep your walls"
              action={
                <Link
                  href="/auth?next=/dashboard"
                  className={buttonClasses({ variant: "gold", size: "sm" })}
                >
                  <span>Link Google or Email to keep walls</span>
                  <ArrowRightIcon size={13} />
                </Link>
              }
            >
              <p className="text-xs">
                Your walls are tied to this browser session. Link a Google
                account or email &amp; password to keep access across devices.
              </p>
            </Alert>
          ) : null}

          {walls.length === 0 ? (
            <EmptyState
              illustration={
                <div className="flex items-center justify-center gap-1.5 py-2">
                  <CuteGiftCharm variant="crystal-bunny" size={48} shining animated />
                  <CuteGiftCharm variant="golden-heart" size={54} shining animated />
                  <CuteGiftCharm variant="fairy-jar" size={48} shining animated />
                </div>
              }
              eyebrow="Ready to decorate"
              title={`Start your first ${MEMORY_YEAR} wall`}
              description="Deco a Cozy Fairy Wall, 2026 Wish Tree, or Cozy Gift House — or craft a 3-wall gift set for three special friends."
              action={
                <Link
                  href="/create"
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  <AddIcon size={15} />
                  <span>Deco my first wall</span>
                </Link>
              }
              secondaryAction={
                <Link
                  href="/help?issue=recover_wall"
                  className="text-xs font-semibold text-[#e4ca90] underline underline-offset-4 hover:text-[#f5f8f4]"
                >
                  Missing a wall you made as Guest? Recover it here
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {walls.map((wall) => (
                <WallCard
                  key={wall.id}
                  wall={wall}
                  origin={origin}
                  onOpenQr={(selected) => {
                    setShareFeedback(null);
                    setQrWall(selected);
                  }}
                />
              ))}
            </div>
          )}

          {/* Tucked-away Account & Delete Account drawer */}
          <div className="rounded-[24px] border border-white/14 bg-[#102e2a]/85 overflow-hidden">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-expanded={accountOpen}
              className="flex w-full items-center justify-between gap-2 px-4 py-3.5 text-left text-xs font-semibold yw-font-display text-[#f5f8f4] hover:bg-white/[0.06] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldIcon size={15} className="text-[#e4ca90]" />
                <span>Account &amp; privacy controls</span>
              </span>
              <ChevronDownIcon
                size={15}
                className={
                  accountOpen
                    ? "rotate-180 transition-transform"
                    : "transition-transform"
                }
              />
            </button>

            {accountOpen ? (
              <div className="border-t border-white/10 bg-[#0b2522]/70 px-4 py-4 space-y-3">
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  {isAnonymousGuest ? (
                    <>
                      <strong className="font-semibold text-[#f5f8f4]">
                        Guest browser session (no email linked)
                      </strong>
                      .{" "}
                    </>
                  ) : userDisplayName || userEmail ? (
                    <>
                      Signed in{authProvider ? ` with ${authProvider}` : ""} as{" "}
                      <strong className="font-semibold text-[#f5f8f4]">
                        {userDisplayName ?? userEmail}
                      </strong>
                      {userDisplayName && userEmail ? ` (${userEmail})` : ""}.{" "}
                    </>
                  ) : null}
                  You can sign out or permanently delete your account, walls,
                  notes, and uploaded photos at any time.
                </p>

                {isAnonymousGuest ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/auth?next=/dashboard"
                        className={buttonClasses({ variant: "gold", size: "sm" })}
                      >
                        <span>Link Google or Email to keep walls</span>
                        <ArrowRightIcon size={13} />
                      </Link>

                      {!confirmGuestSignOut ? (
                        <Button
                          type="button"
                          variant="glass"
                          size="sm"
                          onClick={() => setConfirmGuestSignOut(true)}
                        >
                          End guest session
                        </Button>
                      ) : null}

                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        leftIcon={<DeleteIcon size={14} />}
                        onClick={() => setDeleteModalOpen(true)}
                      >
                        Delete my account
                      </Button>
                    </div>

                    {confirmGuestSignOut ? (
                      <div className="rounded-2xl border border-[#f08480]/40 bg-[#f08480]/12 p-3 space-y-2">
                        <p className="text-xs text-[#f5f8f4]">
                          Ending this guest session signs you out of this
                          browser. Link an account first if you want to keep
                          managing these walls later.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => void handleSignOut()}
                          >
                            Confirm end guest session
                          </Button>
                          <Button
                            type="button"
                            variant="glass"
                            size="sm"
                            onClick={() => setConfirmGuestSignOut(false)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {userEmail ? (
                      <Button
                        type="button"
                        variant="glass"
                        size="sm"
                        onClick={() => void handleSignOut()}
                      >
                        Sign out
                      </Button>
                    ) : null}

                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      leftIcon={<DeleteIcon size={14} />}
                      onClick={() => setDeleteModalOpen(true)}
                    >
                      Delete my account
                    </Button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {/* QR & Invitation Modal */}
      <Modal
        open={Boolean(qrWall)}
        onClose={() => {
          setQrWall(null);
          setShareFeedback(null);
        }}
        title={
          qrWall
            ? `Share ${qrWall.recipient_display_name}'s wall`
            : "Share wall"
        }
        description="Save a cute QR code or copy an invitation message for friends."
        size="sm"
      >
        {qrWall ? (
          <div className="space-y-4">
            {supportsNativeShare ? (
              <div className="space-y-1.5">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  fullWidth
                  leftIcon={<ShareIcon size={15} />}
                  onClick={() => void handleNativeShare(qrWall)}
                >
                  Share via device
                </Button>
                {shareFeedback ? (
                  <p
                    role="status"
                    className="text-center text-xs text-[var(--yw-ink-muted)]"
                  >
                    {shareFeedback}
                  </p>
                ) : null}
              </div>
            ) : null}

            <SharePreviewBanner
              recipientName={qrWall.recipient_display_name}
              slug={qrWall.random_slug}
              layoutKey={qrWall.layout_key}
              topperKey={qrWall.topper_key}
              tone="paper"
            />

            <InstagramStorySharePanel
              recipientName={qrWall.recipient_display_name}
              slug={qrWall.random_slug}
              layoutKey={qrWall.layout_key}
              tone="paper"
            />

            <QRCodeCard
              url={qrShareUrl}
              title={`Scan for ${qrWall.recipient_display_name}`}
              subtitle={`${BRAND_NAME} ${MEMORY_YEAR} keepsake`}
              filename={`yearwoven-${qrWall.recipient_display_name}`}
              size={168}
              compact
            />

            <div className="rounded-2xl border border-[var(--yw-border)] bg-[var(--yw-bg)] p-3.5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--yw-ink-muted)]">
                Friend invitation message
              </p>
              <p className="text-xs leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                {qrInviteMessage}
              </p>
              <CopyButton
                text={qrInviteMessage}
                label="Copy invite message"
                copiedLabel="Copied!"
                size="sm"
              />
            </div>

            <div className="rounded-2xl border border-[var(--yw-border)] bg-[var(--yw-bg)] p-3.5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--yw-ink-muted)]">
                Recipient reveal message
              </p>
              <p className="text-xs leading-relaxed text-[var(--yw-ink)] whitespace-pre-wrap">
                {qrRevealMessage}
              </p>
              <CopyButton
                text={qrRevealMessage}
                label="Copy recipient note"
                copiedLabel="Copied!"
                size="sm"
              />
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Delete Account Modal */}
      <DeleteAccountModal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        wallCount={walls.length}
        onDeleted={() => {
          setDeleteModalOpen(false);
          setUserEmail(null);
          setIsAnonymousGuest(false);
          setConfirmGuestSignOut(false);
          setAccountDeletedMessage(
            "Your creator account, walls, and stored photos have been permanently deleted."
          );
          setState({ status: "unauthenticated" });
        }}
      />
    </div>
  );
}
