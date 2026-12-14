"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  CuteGiftCharm,
  EnvelopeIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleGlyphIcon,
  KeyIcon,
  LockIcon,
  ShieldIcon,
  SparkIcon,
  UserIcon,
} from "@/components/artwork";
import { Alert, Button, Input, Tabs, buttonClasses } from "@/components/ui";
import type { TabItem } from "@/components/ui";
import { BRAND_MOTTO, BRAND_NAME, MEMORY_YEAR } from "@/config/brand";
import {
  extractUserDisplayName,
  fetchPublicAuthProviderFlags,
  formatSupabaseAuthError,
  getAuthProviderLabel,
  resolveSafeNextPath,
  type PublicAuthProviderFlags,
} from "@/lib/supabase/auth-helpers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ConfigHealthResponse } from "@/types/yearwoven";

const CALLBACK_ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    "Supabase authentication is not configured on this server yet. Add the required environment variables before signing in.",
  missing_code:
    "That sign-in link was incomplete or already used. Please request a fresh magic link or choose another sign-in option below.",
  auth_callback_failed:
    "We could not verify that sign-in link (it may have expired). Please request a new magic link or sign in below.",
  oauth_canceled:
    "Google sign-in was canceled before finishing. Try again or pick another sign-in option below.",
  oauth_error:
    "Google sign-in could not be completed. Please try again or use Email or Guest mode below.",
};

interface CurrentAuthUser {
  id: string;
  email: string | null;
  isAnonymous: boolean;
  displayName: string | null;
  providerLabel: string;
}

const MIN_PASSWORD_LENGTH = 6;

export function AuthClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = resolveSafeNextPath(searchParams.get("next"));
  const callbackErrorCode = searchParams.get("error");

  const [health, setHealth] = useState<ConfigHealthResponse | null>(null);
  const [providerFlags, setProviderFlags] =
    useState<PublicAuthProviderFlags | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [currentUser, setCurrentUser] = useState<CurrentAuthUser | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (!callbackErrorCode) return null;
    if (Object.prototype.hasOwnProperty.call(CALLBACK_ERROR_MESSAGES, callbackErrorCode)) {
      return CALLBACK_ERROR_MESSAGES[callbackErrorCode];
    }
    return "Sign-in could not be completed. Please try again.";
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Quick 1-tap & email sign-in state
  const [activeEmailTab, setActiveEmailTab] = useState<"password" | "magic">(
    "password"
  );
  const [passwordMode, setPasswordMode] = useState<"signin" | "signup">(
    "signin"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");

  const [guestLoading, setGuestLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);
  const [signupConfirmEmail, setSignupConfirmEmail] = useState<string | null>(
    null
  );

  // Guest account upgrade state
  const [upgradeGoogleLoading, setUpgradeGoogleLoading] = useState(false);
  const [upgradeEmail, setUpgradeEmail] = useState("");
  const [upgradePassword, setUpgradePassword] = useState("");
  const [upgradeConfirmPassword, setUpgradeConfirmPassword] = useState("");
  const [upgradeDisplayName, setUpgradeDisplayName] = useState("");
  const [showUpgradePassword, setShowUpgradePassword] = useState(false);
  const [upgradeEmailLoading, setUpgradeEmailLoading] = useState(false);
  const [upgradeConfirmationEmail, setUpgradeConfirmationEmail] = useState<
    string | null
  >(null);
  const [confirmGuestSignOut, setConfirmGuestSignOut] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();

    const applySessionUser = (
      user:
        | {
            id: string;
            email?: string | null;
            is_anonymous?: boolean;
            user_metadata?: Record<string, unknown>;
            app_metadata?: Record<string, unknown>;
          }
        | null
        | undefined,
      autoRedirectPermanent = false
    ) => {
      if (!active) return;
      if (!user) {
        setCurrentUser(null);
        return;
      }
      const resolved: CurrentAuthUser = {
        id: user.id,
        email: user.email ?? null,
        isAnonymous: Boolean(user.is_anonymous),
        displayName: extractUserDisplayName(user.user_metadata),
        providerLabel: getAuthProviderLabel(user),
      };
      setCurrentUser(resolved);
      if (!resolved.isAnonymous && autoRedirectPermanent) {
        window.location.assign(nextPath);
      } else if (resolved.isAnonymous && resolved.displayName) {
        setUpgradeDisplayName(resolved.displayName);
      }
    };

    async function checkConfigAndSession() {
      const [healthRes, flags, resolvedUser] = await Promise.all([
        fetch("/api/health", { cache: "no-store" }).catch(() => null),
        fetchPublicAuthProviderFlags(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ),
        supabase
          ? supabase.auth
              .getSession()
              .then(async ({ data }) => {
                if (data.session?.user) return data.session.user;
                const res = await supabase.auth.getUser().catch(() => null);
                return res?.data?.user ?? null;
              })
              .catch(() => null)
          : Promise.resolve(null),
      ]);

      if (!active) return;

      setProviderFlags(flags);

      if (healthRes && healthRes.ok) {
        const data = (await healthRes.json().catch(() => null)) as
          | ConfigHealthResponse
          | null;
        if (active && data) {
          setHealth(data);
        }
      }

      if (resolvedUser) {
        applySessionUser(resolvedUser, true);
      }

      setCheckingSession(false);
    }

    void checkConfigAndSession();

    const subscription = supabase
      ? supabase.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_IN" && session?.user) {
            applySessionUser(session.user, !session.user.is_anonymous);
          } else if (event === "SIGNED_OUT") {
            applySessionUser(null, false);
          }
        }).data.subscription
      : null;

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [nextPath, router]);

  const supabaseClient = useMemo(() => createSupabaseBrowserClient(), []);
  const isUnconfigured =
    !supabaseClient ||
    (health !== null &&
      (!health.supabaseConfigured || !health.supabaseAdminConfigured));
  const anyActionBusy =
    guestLoading ||
    googleLoading ||
    emailLoading ||
    upgradeGoogleLoading ||
    upgradeEmailLoading;

  async function handleGuestSignIn() {
    setErrorMessage(null);
    setStatusMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setGuestLoading(true);
    try {
      const trimmedName = displayName.trim();
      const { data, error } = await supabase.auth.signInAnonymously(
        trimmedName
          ? { options: { data: { display_name: trimmedName } } }
          : undefined
      );

      if (error || !data.user) {
        setErrorMessage(formatSupabaseAuthError(error, "guest"));
        return;
      }

      window.location.assign(nextPath);
    } catch (err) {
      setErrorMessage(formatSupabaseAuthError(err, "guest"));
    } finally {
      setGuestLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setStatusMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });

      if (error) {
        setErrorMessage(formatSupabaseAuthError(error, "google"));
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMessage(formatSupabaseAuthError(err, "google"));
      setGoogleLoading(false);
    }
  }

  async function handlePasswordAuthSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
      );
      return;
    }

    if (passwordMode === "signup" && password !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please check and try again.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setEmailLoading(true);
    try {
      if (passwordMode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          setErrorMessage(formatSupabaseAuthError(error, "password"));
          return;
        }

        window.location.assign(nextPath);
        return;
      }

      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const trimmedName = displayName.trim();
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: redirectTo,
          ...(trimmedName ? { data: { display_name: trimmedName } } : {}),
        },
      });

      if (error) {
        setErrorMessage(formatSupabaseAuthError(error, "signup"));
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMessage(
          formatSupabaseAuthError({ code: "user_already_exists" }, "signup")
        );
        return;
      }

      if (data.session) {
        window.location.assign(nextPath);
        return;
      }

      setSignupConfirmEmail(trimmedEmail);
    } catch (err) {
      setErrorMessage(
        formatSupabaseAuthError(
          err,
          passwordMode === "signin" ? "password" : "signup"
        )
      );
    } finally {
      setEmailLoading(false);
    }
  }

  async function handleMagicLinkSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured in this environment. No sign-in email was sent."
      );
      return;
    }

    setEmailLoading(true);
    try {
      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const trimmedName = displayName.trim();
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          emailRedirectTo: redirectTo,
          data: trimmedName ? { display_name: trimmedName } : undefined,
        },
      });

      if (error) {
        setErrorMessage(formatSupabaseAuthError(error, "magic_link"));
        return;
      }

      setSentToEmail(trimmedEmail);
    } catch (err) {
      setErrorMessage(formatSupabaseAuthError(err, "magic_link"));
    } finally {
      setEmailLoading(false);
    }
  }

  async function handleLinkGoogle() {
    setErrorMessage(null);
    setStatusMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setUpgradeGoogleLoading(true);
    try {
      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error } = await supabase.auth.linkIdentity({
        provider: "google",
        options: { redirectTo },
      });

      if (error) {
        setErrorMessage(formatSupabaseAuthError(error, "upgrade_google"));
        setUpgradeGoogleLoading(false);
      }
    } catch (err) {
      setErrorMessage(formatSupabaseAuthError(err, "upgrade_google"));
      setUpgradeGoogleLoading(false);
    }
  }

  async function handleUpgradeWithEmail(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = upgradeEmail.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (upgradePassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
      );
      return;
    }

    if (upgradePassword !== upgradeConfirmPassword) {
      setErrorMessage("Passwords do not match. Please check and try again.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase authentication is not configured in this environment."
      );
      return;
    }

    setUpgradeEmailLoading(true);
    try {
      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const trimmedName = upgradeDisplayName.trim();
      const { data, error } = await supabase.auth.updateUser(
        {
          email: trimmedEmail,
          password: upgradePassword,
          ...(trimmedName ? { data: { display_name: trimmedName } } : {}),
        },
        { emailRedirectTo: redirectTo }
      );

      if (error) {
        setErrorMessage(formatSupabaseAuthError(error, "upgrade_email"));
        return;
      }

      if (data.user && !data.user.is_anonymous && data.user.email) {
        setCurrentUser({
          id: data.user.id,
          email: data.user.email,
          isAnonymous: false,
          displayName: extractUserDisplayName(data.user.user_metadata),
          providerLabel: getAuthProviderLabel(data.user),
        });
        setStatusMessage(
          `Your guest walls are now saved permanently under ${data.user.email}.`
        );
        window.location.assign(nextPath);
        return;
      }

      setUpgradeConfirmationEmail(trimmedEmail);
      setStatusMessage(
        `Confirmation sent to ${trimmedEmail}. Open the link in your inbox to finish saving your guest walls.`
      );
    } catch (err) {
      setErrorMessage(formatSupabaseAuthError(err, "upgrade_email"));
    } finally {
      setUpgradeEmailLoading(false);
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setCurrentUser(null);
    setConfirmGuestSignOut(false);
    setSentToEmail(null);
    setSignupConfirmEmail(null);
    setUpgradeConfirmationEmail(null);
    setStatusMessage(null);
    setErrorMessage(null);
    router.refresh();
  }

  const emailTabItems: TabItem[] = [
    {
      id: "password",
      label: "Email & Password",
      icon: <KeyIcon size={14} />,
      content: signupConfirmEmail ? (
        <div className="rounded-[22px] border border-white/12 bg-[#0b2522]/75 p-4 text-center space-y-3 yw-pop-in">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#d2b579]/20 text-[#e4ca90] border border-[#d2b579]/35">
            <EnvelopeIcon size={20} />
          </div>
          <h3 className="yw-font-display text-lg font-semibold text-[#f5f8f4]">
            Check your inbox to confirm your email
          </h3>
          <p className="text-xs leading-relaxed text-[#c2d4cd]">
            We sent a confirmation link to{" "}
            <strong className="font-semibold text-[#f5f8f4]">
              {signupConfirmEmail}
            </strong>
            . Confirm it to jump straight to your {MEMORY_YEAR} walls.
          </p>
          <Button
            variant="glass"
            size="sm"
            onClick={() => {
              setSignupConfirmEmail(null);
              setPasswordMode("signin");
              setErrorMessage(null);
            }}
          >
            Back to sign in
          </Button>
        </div>
      ) : (
        <form onSubmit={handlePasswordAuthSubmit} className="space-y-4" noValidate>
          <div
            role="group"
            aria-label="Choose password sign in or create account"
            className="grid grid-cols-2 gap-1.5 rounded-full border border-white/15 bg-[#081a17]/80 p-1"
          >
            <button
              type="button"
              aria-pressed={passwordMode === "signin"}
              onClick={() => {
                setPasswordMode("signin");
                setErrorMessage(null);
              }}
              className={[
                "rounded-full px-3 py-1.5 text-xs font-semibold yw-font-display transition-colors",
                passwordMode === "signin"
                  ? "bg-[#d2b579] text-[#0b2522]"
                  : "text-[#c2d4cd] hover:text-white",
              ].join(" ")}
            >
              Sign in
            </button>
            <button
              type="button"
              aria-pressed={passwordMode === "signup"}
              onClick={() => {
                setPasswordMode("signup");
                setErrorMessage(null);
              }}
              className={[
                "rounded-full px-3 py-1.5 text-xs font-semibold yw-font-display transition-colors",
                passwordMode === "signup"
                  ? "bg-[#d2b579] text-[#0b2522]"
                  : "text-[#c2d4cd] hover:text-white",
              ].join(" ")}
            >
              Create account
            </button>
          </div>

          <Input
            id="auth-password-email"
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isUnconfigured || anyActionBusy}
            leftAdornment={<EnvelopeIcon size={16} />}
          />

          <Input
            id="auth-password-input"
            label="Password"
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete={
              passwordMode === "signin" ? "current-password" : "new-password"
            }
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isUnconfigured || anyActionBusy}
            leftAdornment={<LockIcon size={16} />}
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
              >
                {showPassword ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
              </button>
            }
          />

          {passwordMode === "signup" ? (
            <>
              <Input
                id="auth-password-confirm"
                label="Confirm password"
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isUnconfigured || anyActionBusy}
                leftAdornment={<LockIcon size={16} />}
              />

              <Input
                id="auth-signup-display-name"
                label="Your nickname (optional)"
                type="text"
                name="displayName"
                autoComplete="name"
                placeholder="e.g., Maya"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={isUnconfigured || anyActionBusy}
              />
            </>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={emailLoading}
            loadingText={
              passwordMode === "signin"
                ? "Signing in..."
                : "Creating account..."
            }
            disabled={isUnconfigured || anyActionBusy}
          >
            {passwordMode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>
      ),
    },
    {
      id: "magic",
      label: "Magic Link",
      icon: <EnvelopeIcon size={14} />,
      content: sentToEmail ? (
        <div className="rounded-[22px] border border-white/12 bg-[#0b2522]/75 p-4 text-center space-y-3 yw-pop-in">
          <div className="flex justify-center">
            <CuteGiftCharm variant="love-letter" size={58} animated />
          </div>
          <h3 className="yw-font-display text-lg font-semibold text-[#f5f8f4]">
            Magic link sent!
          </h3>
          <p className="text-xs leading-relaxed text-[#c2d4cd]">
            Check{" "}
            <strong className="font-semibold text-[#f5f8f4]">
              {sentToEmail}
            </strong>{" "}
            and tap the sign-in button to jump straight into your walls.
          </p>
          <Button
            variant="glass"
            size="sm"
            onClick={() => {
              setSentToEmail(null);
              setErrorMessage(null);
            }}
          >
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleMagicLinkSubmit} className="space-y-4" noValidate>
          <Input
            id="auth-magic-email"
            label="Your email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isUnconfigured || anyActionBusy}
            leftAdornment={<EnvelopeIcon size={16} />}
            hint="We will send a passwordless one-time sign-in link."
          />

          <Input
            id="auth-magic-display-name"
            label="Your nickname (optional)"
            type="text"
            name="displayName"
            autoComplete="name"
            placeholder="e.g., Maya"
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={isUnconfigured || anyActionBusy}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={emailLoading}
            loadingText="Sending magic link..."
            disabled={isUnconfigured || anyActionBusy}
          >
            Send magic link
          </Button>
        </form>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-1">
          <CuteGiftCharm variant="crystal-bunny" size={44} shining animated />
          <CuteGiftCharm variant="velvet-choco-box" size={50} shining animated />
          <CuteGiftCharm variant="sparkle-bear" size={44} shining animated />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
          Wall owner sign-in
        </p>
        <h1 className="yw-font-display text-2xl sm:text-3xl font-bold text-[#f5f8f4]">
          Sign in to {BRAND_MOTTO}
        </h1>
        <p className="text-xs sm:text-sm text-[#c2d4cd] leading-relaxed max-w-xs mx-auto">
          Start as an instant Guest or sign in with Google or Email to deco
          your {MEMORY_YEAR} {BRAND_NAME} wall and unwrap secret notes. Friends
          never need an account!
        </p>
      </div>

      {isUnconfigured ? (
        <Alert
          variant="warning"
          title="Supabase authentication is not configured"
        >
          <p className="text-xs">
            Owner sign-in needs Supabase environment variables configured on
            this server before saving walls or sending emails.
          </p>
          {health?.missingEnv && health.missingEnv.length > 0 ? (
            <p className="mt-1.5 text-[11px] yw-font-mono">
              Missing: {health.missingEnv.join(", ")}
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] yw-font-mono">
              Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
              SUPABASE_SERVICE_ROLE_KEY
            </p>
          )}
          <div className="mt-3">
            <Link
              href="/sample"
              className={buttonClasses({ variant: "gold", size: "sm" })}
            >
              <span>Play with Sample Wall</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>
        </Alert>
      ) : null}

      {errorMessage ? (
        <Alert variant="error" title="Sign-in notice">
          {errorMessage}
        </Alert>
      ) : null}

      {statusMessage ? (
        <Alert variant="success" title="Account update">
          {statusMessage}
        </Alert>
      ) : null}

      {/* Case A: Permanent signed-in user */}
      {currentUser && !currentUser.isAnonymous ? (
        <div className="rounded-[26px] border border-white/15 bg-[#102e2a]/92 p-5 text-center space-y-4 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)]">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#79d8ba]/18 text-[#79d8ba] border border-[#79d8ba]/35 mx-auto">
            <CheckIcon size={20} />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#e4ca90]">
              Signed in
              {currentUser.providerLabel
                ? ` with ${currentUser.providerLabel}`
                : ""}
            </p>
            <p className="yw-font-display text-lg font-semibold text-[#f5f8f4]">
              {currentUser.displayName ?? currentUser.email ?? "Signed-in owner"}
            </p>
            {currentUser.displayName && currentUser.email ? (
              <p className="text-xs text-[#c2d4cd]">{currentUser.email}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <Link
              href={nextPath}
              className={buttonClasses({
                variant: "primary",
                size: "md",
                fullWidth: true,
              })}
            >
              <span>Continue to My {MEMORY_YEAR} Walls</span>
              <ArrowRightIcon size={15} />
            </Link>
            <Button
              variant="glass"
              size="sm"
              fullWidth
              onClick={() => void handleSignOut()}
            >
              Sign out
            </Button>
          </div>
        </div>
      ) : currentUser && currentUser.isAnonymous ? (
        /* Case B: Anonymous Guest session active — offer permanent linking */
        <div className="space-y-4">
          <div className="rounded-[26px] border border-[#d2b579]/35 bg-[#102e2a]/92 p-5 space-y-4 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)]">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/20 text-[#e4ca90] border border-[#d2b579]/35">
                <SparkIcon size={17} />
              </span>
              <div className="space-y-1">
                <h2 className="yw-font-display text-lg font-semibold text-[#f5f8f4]">
                  Guest session active — save your walls permanently
                </h2>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  Your guest walls work in this browser session right now. Link
                  Google or add an email &amp; password so you can unwrap secret
                  notes and manage them from any device.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                variant="glass"
                size="lg"
                fullWidth
                leftIcon={<GoogleGlyphIcon size={18} />}
                loading={upgradeGoogleLoading}
                loadingText="Connecting Google..."
                disabled={isUnconfigured || anyActionBusy}
                onClick={() => void handleLinkGoogle()}
              >
                Link Google Account
              </Button>
              {providerFlags?.googleEnabled === false ? (
                <p className="text-[11px] text-[#f2c978] px-1">
                  Needs Google provider enabled in Supabase Auth -&gt; Providers
                  (with Manual Linking enabled in Auth Settings).
                </p>
              ) : null}
            </div>

            <div className="border-t border-white/12 pt-4 space-y-3">
              <p className="yw-font-display text-sm font-semibold text-[#f5f8f4]">
                Save with Email &amp; Password
              </p>

              {upgradeConfirmationEmail ? (
                <div className="rounded-2xl border border-[#79d8ba]/35 bg-[#79d8ba]/10 p-3.5 text-xs leading-relaxed text-[#f5f8f4] space-y-1.5">
                  <p className="font-semibold text-[#79d8ba]">
                    Confirmation email sent!
                  </p>
                  <p>
                    Open the verification link sent to{" "}
                    <strong>{upgradeConfirmationEmail}</strong> to finish
                    linking your email and password.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleUpgradeWithEmail}
                  className="space-y-3"
                  noValidate
                >
                  <Input
                    id="upgrade-email"
                    label="Email address"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={upgradeEmail}
                    onChange={(e) => setUpgradeEmail(e.target.value)}
                    required
                    disabled={isUnconfigured || anyActionBusy}
                    leftAdornment={<EnvelopeIcon size={16} />}
                  />

                  <Input
                    id="upgrade-password"
                    label="Password"
                    type={showUpgradePassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={upgradePassword}
                    onChange={(e) => setUpgradePassword(e.target.value)}
                    required
                    disabled={isUnconfigured || anyActionBusy}
                    leftAdornment={<LockIcon size={16} />}
                    rightAdornment={
                      <button
                        type="button"
                        onClick={() =>
                          setShowUpgradePassword((prev) => !prev)
                        }
                        aria-label={
                          showUpgradePassword
                            ? "Hide password"
                            : "Show password"
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                      >
                        {showUpgradePassword ? (
                          <EyeOffIcon size={15} />
                        ) : (
                          <EyeIcon size={15} />
                        )}
                      </button>
                    }
                  />

                  <Input
                    id="upgrade-password-confirm"
                    label="Confirm password"
                    type={showUpgradePassword ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={upgradeConfirmPassword}
                    onChange={(e) => setUpgradeConfirmPassword(e.target.value)}
                    required
                    disabled={isUnconfigured || anyActionBusy}
                    leftAdornment={<LockIcon size={16} />}
                  />

                  <Input
                    id="upgrade-display-name"
                    label="Display name (optional)"
                    type="text"
                    name="displayName"
                    autoComplete="name"
                    placeholder="e.g., Maya"
                    maxLength={80}
                    value={upgradeDisplayName}
                    onChange={(e) => setUpgradeDisplayName(e.target.value)}
                    disabled={isUnconfigured || anyActionBusy}
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    fullWidth
                    loading={upgradeEmailLoading}
                    loadingText="Saving email..."
                    disabled={isUnconfigured || anyActionBusy}
                  >
                    Save with Email &amp; Password
                  </Button>
                </form>
              )}
            </div>

            <div className="border-t border-white/12 pt-4 flex flex-col gap-2">
              <Link
                href={nextPath}
                className={buttonClasses({
                  variant: "gold",
                  size: "md",
                  fullWidth: true,
                })}
              >
                <span>Continue to My {MEMORY_YEAR} Walls</span>
                <ArrowRightIcon size={15} />
              </Link>

              {confirmGuestSignOut ? (
                <div className="rounded-2xl border border-[#f08480]/40 bg-[#f08480]/12 p-3 space-y-2 text-center">
                  <p className="text-xs text-[#f5f8f4]">
                    Signing out ends this guest browser session. Link an account
                    above first if you want to keep access from any device.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="glass"
                      size="sm"
                      onClick={() => setConfirmGuestSignOut(false)}
                    >
                      <CloseIcon size={13} />
                      <span>Cancel</span>
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => void handleSignOut()}
                    >
                      Confirm sign out
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmGuestSignOut(true)}
                  className="py-1.5 text-xs font-semibold text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4]"
                >
                  Sign out or switch account
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Case C: Signed-out user — Quick 1-Tap Sign-In + Email Tabs */
        <div className="space-y-4">
          {checkingSession && !isUnconfigured ? (
            <p
              role="status"
              className="text-center text-[11px] text-[#c2d4cd]"
            >
              Checking existing session in background — you can sign in right
              away.
            </p>
          ) : null}

          {/* Card 1: Quick 1-Tap Sign-In */}
          <div className="rounded-[26px] border border-white/15 bg-[#102e2a]/92 p-5 space-y-3 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
              Quick 1-tap start
            </p>

            <div className="space-y-1.5">
              <Button
                type="button"
                variant="gold"
                size="lg"
                fullWidth
                leftIcon={<UserIcon size={17} />}
                loading={guestLoading}
                loadingText="Starting guest session..."
                disabled={isUnconfigured || anyActionBusy}
                onClick={() => void handleGuestSignIn()}
              >
                Continue as Guest (Instant)
              </Button>
              {providerFlags?.anonymousEnabled === false ? (
                <p className="text-[11px] text-[#f2c978] px-1">
                  Needs &lsquo;Allow anonymous sign-ins&rsquo; enabled in
                  Supabase Auth Settings.
                </p>
              ) : (
                <p className="text-[11px] text-[#c2d4cd] px-1">
                  No email needed to start — you can link Google or Email later.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Button
                type="button"
                variant="glass"
                size="lg"
                fullWidth
                leftIcon={<GoogleGlyphIcon size={18} />}
                loading={googleLoading}
                loadingText="Connecting Google..."
                disabled={isUnconfigured || anyActionBusy}
                onClick={() => void handleGoogleSignIn()}
              >
                Continue with Google
              </Button>
              {providerFlags?.googleEnabled === false ? (
                <p className="text-[11px] text-[#f2c978] px-1">
                  Needs Google provider enabled in Supabase Auth -&gt; Providers.
                </p>
              ) : null}
            </div>
          </div>

          {/* Card 2: Email & Password / Magic Link Tabs */}
          <div className="rounded-[26px] border border-white/15 bg-[#102e2a]/92 p-5 space-y-4 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)] [--yw-surface-elevated:#1d4a41] [--yw-border:rgba(245,248,244,0.22)]">
            <Tabs
              ariaLabel="Email sign-in options"
              variant="pills"
              value={activeEmailTab}
              onChange={(nextId) => {
                setActiveEmailTab(nextId === "magic" ? "magic" : "password");
                setErrorMessage(null);
              }}
              listClassName="grid grid-cols-2 bg-[#081a17]/80 border-white/15"
              items={emailTabItems}
            />

            <p className="pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] leading-relaxed text-[#c2d4cd]">
              <ShieldIcon
                size={14}
                className="mt-0.5 shrink-0 text-[#e4ca90]"
              />
              <span>
                Only wall owners sign in — friends hanging gifts never need an
                account. Your email stays private and never appears on wall
                links.{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-[#e4ca90] underline"
                >
                  Privacy guide
                </Link>
                .
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
