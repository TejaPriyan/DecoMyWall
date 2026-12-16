export type AuthFlowKind =
  | "guest"
  | "google"
  | "password"
  | "signup"
  | "magic_link"
  | "upgrade_email"
  | "upgrade_google";

export interface PublicAuthProviderFlags {
  anonymousEnabled: boolean | null;
  googleEnabled: boolean | null;
  emailEnabled: boolean | null;
  mailerAutoconfirm: boolean | null;
}

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const SCHEME_PREFIX_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const MAX_DISPLAY_NAME_LENGTH = 80;

const IN_APP_BROWSER_RE =
  /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Snapchat|Line\/|MicroMessenger|BytedanceWebview|musical_ly/i;

/**
 * Detects mobile social in-app WebViews (Instagram, Facebook, WhatsApp, TikTok, etc.)
 * where Google OAuth cookies/state frequently expire or are blocked by Google WebView policies.
 */
export function isInAppBrowserUserAgent(
  userAgent: string | null | undefined
): boolean {
  if (typeof userAgent !== "string" || !userAgent.trim()) {
    return false;
  }
  return IN_APP_BROWSER_RE.test(userAgent);
}

/**
 * Validates that a redirect target is a relative app path starting with `/`.
 * Preserves query strings and fragments while rejecting open redirects, backslashes,
 * protocol schemes, and control characters.
 */
export function resolveSafeNextPath(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (typeof raw !== "string") {
    return fallback;
  }
  const trimmed = raw.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    CONTROL_CHARS_RE.test(trimmed) ||
    SCHEME_PREFIX_RE.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Extracts a clean display name from Supabase `user_metadata` (`display_name`,
 * `full_name`, `name`, `given_name`, `preferred_username`), clipped to 80 characters.
 */
export function extractUserDisplayName(
  userMetadata: Record<string, unknown> | null | undefined
): string | null {
  if (!userMetadata || typeof userMetadata !== "object") {
    return null;
  }

  for (const key of [
    "display_name",
    "full_name",
    "name",
    "given_name",
    "preferred_username",
  ] as const) {
    const raw = userMetadata[key];
    if (typeof raw !== "string") {
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      continue;
    }
    return trimmed.slice(0, MAX_DISPLAY_NAME_LENGTH).trim() || null;
  }

  return null;
}

/**
 * Returns a short, friendly first name (or email prefix) for header pills and greetings.
 */
export function getShortUserName(
  displayName: string | null | undefined,
  email?: string | null
): string | null {
  const cleanName = displayName?.trim();
  if (cleanName) {
    const firstWord = cleanName.split(/\s+/)[0] ?? cleanName;
    return firstWord.slice(0, 18);
  }
  const cleanEmail = email?.trim();
  if (cleanEmail && cleanEmail.includes("@")) {
    const prefix = cleanEmail.split("@")[0]?.trim();
    if (prefix) return prefix.slice(0, 18);
  }
  return null;
}

/**
 * Resolves a human-readable sign-in provider label (e.g. "Google", "Email", "Guest").
 */
export function getAuthProviderLabel(user: {
  is_anonymous?: boolean;
  app_metadata?: Record<string, unknown>;
} | null | undefined): string {
  if (!user) return "";
  if (user.is_anonymous) return "Guest";
  const provider =
    typeof user.app_metadata?.provider === "string"
      ? user.app_metadata.provider.toLowerCase()
      : "";
  if (provider === "google") return "Google";
  const providers = Array.isArray(user.app_metadata?.providers)
    ? user.app_metadata.providers
    : [];
  if (providers.some((p) => String(p).toLowerCase() === "google")) {
    return "Google";
  }
  return "Email";
}

function readErrorMeta(err: unknown): {
  code: string;
  message: string;
  status: number | null;
} {
  if (typeof err === "string") {
    return { code: "", message: err, status: null };
  }
  if (!err || typeof err !== "object") {
    return { code: "", message: "", status: null };
  }
  const record = err as Record<string, unknown>;
  const code = typeof record.code === "string" ? record.code.trim().toLowerCase() : "";
  const message =
    typeof record.message === "string" ? record.message.trim() : "";
  const status = typeof record.status === "number" ? record.status : null;
  return { code, message, status };
}

/**
 * Maps Supabase Auth errors into crisp, actionable, zero-emoji user messages.
 */
export function formatSupabaseAuthError(
  err: unknown,
  flow?: AuthFlowKind
): string {
  const { code, message, status } = readErrorMeta(err);
  const lowerMsg = message.toLowerCase();

  if (
    code === "anonymous_provider_disabled" ||
    lowerMsg.includes("anonymous sign-ins are disabled")
  ) {
    return "Guest sign-in is not turned on yet in Supabase. Enable Authentication -> Providers -> Anonymous Sign-Ins in your Supabase Dashboard, or continue with Google or Email below.";
  }

  if (
    code === "validation_failed" ||
    lowerMsg.includes("unsupported provider") ||
    lowerMsg.includes("provider is not enabled")
  ) {
    if (flow === "google" || flow === "upgrade_google" || lowerMsg.includes("google")) {
      return "Google sign-in is not turned on yet in Supabase. Enable Authentication -> Providers -> Google with your OAuth Client ID and Secret in your Supabase Dashboard, or use Email sign-in.";
    }
    if (flow === "guest" || lowerMsg.includes("anonymous")) {
      return "Guest sign-in is not turned on yet in Supabase. Enable Authentication -> Providers -> Anonymous Sign-Ins in your Supabase Dashboard, or continue with Google or Email below.";
    }
    return "This sign-in provider is not enabled yet in Supabase Authentication -> Providers.";
  }

  if (
    code === "over_email_send_rate_limit" ||
    lowerMsg.includes("rate limit") ||
    status === 429
  ) {
    return "Too many email sign-in requests recently. Use Continue with Google for instant sign-in, or wait a few minutes and try email again.";
  }

  if (
    lowerMsg.includes("oauth state") ||
    lowerMsg.includes("state not found")
  ) {
    return "Your Google sign-in session expired (this often happens inside Instagram or WhatsApp's built-in browser). Open this page in Chrome or Safari and tap Continue with Google.";
  }

  if (
    code === "invalid_credentials" ||
    lowerMsg.includes("invalid login credentials")
  ) {
    return "Incorrect email or password. Double-check your details, or switch to a one-time Magic Link.";
  }

  if (
    code === "email_not_confirmed" ||
    lowerMsg.includes("email not confirmed")
  ) {
    return "Your email address is not confirmed yet. Check your inbox for the confirmation link, or request a Magic Link.";
  }

  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    lowerMsg.includes("already registered") ||
    lowerMsg.includes("already been registered")
  ) {
    if (flow === "upgrade_email") {
      return "That email address already belongs to another account. Sign in to that account instead, or use a different email to save this guest session.";
    }
    return "An account with that email already exists. Try signing in with your password or a Magic Link instead.";
  }

  if (
    code === "weak_password" ||
    lowerMsg.includes("at least 6 characters")
  ) {
    return "Password must be at least 6 characters long.";
  }

  if (
    code === "email_address_invalid" ||
    lowerMsg.includes("unable to validate email") ||
    lowerMsg.includes("invalid email")
  ) {
    return "Please enter a valid email address.";
  }

  if (
    code === "identity_already_exists" ||
    lowerMsg.includes("already linked")
  ) {
    return "This Google account is already linked to an existing Deco My Wall account. Use 'Sign in with existing Google account' below to open your walls.";
  }

  if (
    code === "manual_linking_disabled" ||
    lowerMsg.includes("manual linking")
  ) {
    return "Account linking is disabled in Supabase. Enable Manual Linking under Authentication -> Settings in your Supabase Dashboard, or sign in with Google directly.";
  }

  if (message && message.length <= 220 && !message.startsWith("{")) {
    return message;
  }

  if (flow === "google" || flow === "upgrade_google") {
    return "Could not connect with Google right now. Please try again or use Email sign-in.";
  }
  if (flow === "guest") {
    return "Could not start a quick guest session right now. Please try Google or Email sign-in.";
  }
  if (flow === "magic_link") {
    return "Could not send the magic sign-in link right now. Please check your email and try again.";
  }
  return "Authentication could not be completed. Please try again.";
}

/**
 * Fetches public Supabase GoTrue provider availability flags from `/auth/v1/settings`.
 * Never throws; returns all `null` fields when unconfigured, offline, or non-JSON.
 */
export async function fetchPublicAuthProviderFlags(
  supabaseUrl?: string,
  anonKey?: string
): Promise<PublicAuthProviderFlags> {
  const empty: PublicAuthProviderFlags = {
    anonymousEnabled: null,
    googleEnabled: null,
    emailEnabled: null,
    mailerAutoconfirm: null,
  };

  const url = supabaseUrl?.trim().replace(/\/+$/, "");
  const key = anonKey?.trim();
  if (!url || !key) {
    return empty;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 2500);

  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      method: "GET",
      headers: {
        apikey: key,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return empty;
    }

    const payload = (await response.json()) as {
      external?: Record<string, unknown>;
      mailer_autoconfirm?: unknown;
    } | null;

    if (!payload || typeof payload !== "object") {
      return empty;
    }

    const external =
      payload.external && typeof payload.external === "object"
        ? payload.external
        : {};

    return {
      anonymousEnabled:
        typeof external.anonymous_users === "boolean"
          ? external.anonymous_users
          : null,
      googleEnabled:
        typeof external.google === "boolean" ? external.google : null,
      emailEnabled:
        typeof external.email === "boolean" ? external.email : null,
      mailerAutoconfirm:
        typeof payload.mailer_autoconfirm === "boolean"
          ? payload.mailer_autoconfirm
          : null,
    };
  } catch {
    return empty;
  } finally {
    clearTimeout(timeoutId);
  }
}
