import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  extractUserDisplayName,
  resolveSafeNextPath,
} from "@/lib/supabase/auth-helpers";
import {
  isAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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
  const nextPath = resolveSafeNextPath(url.searchParams.get("next"));
  const oauthError = url.searchParams.get("error");
  const oauthErrorCode = url.searchParams.get("error_code");
  const oauthErrorDescription = url.searchParams.get("error_description");

  if (oauthError || oauthErrorCode || oauthErrorDescription) {
    const isCanceled =
      oauthError === "access_denied" || oauthErrorCode === "access_denied";
    return buildAuthErrorRedirect(
      url.origin,
      isCanceled ? "oauth_canceled" : "oauth_error",
      nextPath
    );
  }

  if (!isSupabaseConfigured()) {
    return buildAuthErrorRedirect(url.origin, "not_configured", nextPath);
  }

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpTypeParam = url.searchParams.get("type");

  const hasValidTokenOtp =
    Boolean(tokenHash && otpTypeParam) &&
    ALLOWED_EMAIL_OTP_TYPES.has(otpTypeParam ?? "");

  if (!code && !hasValidTokenOtp) {
    return buildAuthErrorRedirect(url.origin, "missing_code", nextPath);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return buildAuthErrorRedirect(url.origin, "not_configured", nextPath);
  }

  let authenticatedUser: {
    id: string;
    user_metadata?: Record<string, unknown>;
  } | null = null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return buildAuthErrorRedirect(url.origin, "auth_callback_failed", nextPath);
    }
    authenticatedUser = data.user;
  } else if (tokenHash && otpTypeParam) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpTypeParam as EmailOtpType,
    });
    if (error || !data.user) {
      return buildAuthErrorRedirect(url.origin, "auth_callback_failed", nextPath);
    }
    authenticatedUser = data.user;
  }

  if (!authenticatedUser) {
    return buildAuthErrorRedirect(url.origin, "auth_callback_failed", nextPath);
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

  return NextResponse.redirect(new URL(nextPath, url.origin));
}
