import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  extractUserDisplayName,
  resolveSafeNextPath,
} from "@/lib/supabase/auth-helpers";
import {
  getSupabaseAnonKey,
  getSupabaseUrl,
  isAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseWallService } from "@/lib/db/wall-service";

export const dynamic = "force-dynamic";

const ALLOWED_EMAIL_OTP_TYPES = new Set<string>([
  "email",
  "signup",
  "magiclink",
  "recovery",
  "email_change",
  "invite",
]);

function resolveRequestOrigin(request: Request, url: URL): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.trim();
  if (forwardedHost && !forwardedHost.includes(",")) {
    const proto = forwardedProto === "http" ? "http" : "https";
    return `${proto}://${forwardedHost}`;
  }
  return url.origin;
}

function buildAuthErrorRedirect(
  origin: string,
  errorKey: string,
  safeNextPath: string
): NextResponse {
  const target = new URL("/auth", origin);
  target.searchParams.set("error", errorKey);
  if (safeNextPath && safeNextPath !== "/dashboard") {
    target.searchParams.set("next", safeNextPath);
  }
  return NextResponse.redirect(target);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = resolveRequestOrigin(request, url);
  const nextPath = resolveSafeNextPath(url.searchParams.get("next"));
  const oauthError = url.searchParams.get("error");
  const oauthErrorCode = url.searchParams.get("error_code");
  const oauthErrorDescription = url.searchParams.get("error_description");

  if (oauthError || oauthErrorCode || oauthErrorDescription) {
    const isCanceled =
      oauthError === "access_denied" || oauthErrorCode === "access_denied";
    return buildAuthErrorRedirect(
      origin,
      isCanceled ? "oauth_canceled" : "oauth_error",
      nextPath
    );
  }

  if (!isSupabaseConfigured()) {
    return buildAuthErrorRedirect(origin, "not_configured", nextPath);
  }

  const supabaseUrl = getSupabaseUrl();
  const supabaseAnonKey = getSupabaseAnonKey();
  if (!supabaseUrl || !supabaseAnonKey) {
    return buildAuthErrorRedirect(origin, "not_configured", nextPath);
  }

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpTypeParam = url.searchParams.get("type");

  const hasValidTokenOtp =
    Boolean(tokenHash && otpTypeParam) &&
    ALLOWED_EMAIL_OTP_TYPES.has(otpTypeParam ?? "");

  if (!code && !hasValidTokenOtp) {
    return buildAuthErrorRedirect(origin, "missing_code", nextPath);
  }

  const cookieStore = await cookies();
  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: CookieOptions;
  }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options?: CookieOptions;
        }>
      ) {
        for (const item of cookiesToSet) {
          pendingCookies.push(item);
          try {
            cookieStore.set(item.name, item.value, item.options);
          } catch {
            // Cookies are explicitly attached onto the redirect NextResponse below.
          }
        }
      },
    },
  });

  let authenticatedUser: {
    id: string;
    user_metadata?: Record<string, unknown>;
  } | null = null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return buildAuthErrorRedirect(origin, "auth_callback_failed", nextPath);
    }
    authenticatedUser = data.user;
  } else if (tokenHash && otpTypeParam) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpTypeParam as EmailOtpType,
    });
    if (error || !data.user) {
      return buildAuthErrorRedirect(origin, "auth_callback_failed", nextPath);
    }
    authenticatedUser = data.user;
  }

  if (!authenticatedUser) {
    return buildAuthErrorRedirect(origin, "auth_callback_failed", nextPath);
  }

  // Ensure a matching profile row exists even if the auth trigger ran asynchronously.
  if (isAdminConfigured()) {
    try {
      const service = createSupabaseWallService();
      const displayName = extractUserDisplayName(authenticatedUser.user_metadata);
      await service.repository.ensureProfile(authenticatedUser.id, displayName);
    } catch {
      // Do not block sign-in redirect; wall creation also ensures profile existence.
    }
  }

  // Explicitly copy every auth session cookie onto the redirect response so browsers
  // (including Safari, mobile webviews, and reverse proxies) persist the login reliably.
  const response = NextResponse.redirect(new URL(nextPath, origin));
  response.headers.set("Cache-Control", "no-store, max-age=0");
  for (const { name, value, options } of pendingCookies) {
    response.cookies.set(name, value, {
      ...options,
      path: options?.path ?? "/",
      sameSite: options?.sameSite ?? "lax",
    });
  }

  return response;
}
