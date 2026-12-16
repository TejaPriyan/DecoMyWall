import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  extractUserDisplayName,
  fetchPublicAuthProviderFlags,
  formatSupabaseAuthError,
  getAuthProviderLabel,
  getShortUserName,
  isInAppBrowserUserAgent,
  resolveSafeNextPath,
} from "@/lib/supabase/auth-helpers";

const ROOT = path.resolve(__dirname, "..");

const EMOJI_PATTERN =
  /(?:[\u00A9\u00AE\u2122]\uFE0F|(?!\u00A9|\u00AE|\u2122)\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u20E3)/u;

describe("Auth Helpers, Provider Flags, and Multi-Method Auth Contracts", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("resolveSafeNextPath permits safe relative app paths and rejects open redirects, backslashes, schemes, and control characters", () => {
    expect(resolveSafeNextPath("/dashboard")).toBe("/dashboard");
    expect(resolveSafeNextPath("/create?mode=gift-set")).toBe(
      "/create?mode=gift-set"
    );
    expect(resolveSafeNextPath("/w/some-wall-slug-123")).toBe(
      "/w/some-wall-slug-123"
    );
    expect(resolveSafeNextPath("  /w/slug?view=tree#top  ")).toBe(
      "/w/slug?view=tree#top"
    );

    expect(resolveSafeNextPath("https://evil.example/steal")).toBe("/dashboard");
    expect(resolveSafeNextPath("http://evil.example/steal")).toBe("/dashboard");
    expect(resolveSafeNextPath("javascript:alert(1)")).toBe("/dashboard");
    expect(resolveSafeNextPath("//evil.com")).toBe("/dashboard");
    expect(resolveSafeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(resolveSafeNextPath("/dashboard\\..\\secret")).toBe("/dashboard");
    expect(resolveSafeNextPath("/dashboard\nSet-Cookie: bad=1")).toBe(
      "/dashboard"
    );
    expect(resolveSafeNextPath("/dashboard\u0000")).toBe("/dashboard");
    expect(resolveSafeNextPath("", "/create")).toBe("/create");
    expect(resolveSafeNextPath(null, "/create")).toBe("/create");
    expect(resolveSafeNextPath(undefined, "/create")).toBe("/create");
  });

  it("extractUserDisplayName resolves display_name, Google full_name, and name with trimming and 80-char clipping", () => {
    expect(
      extractUserDisplayName({
        display_name: "  Maya Lin  ",
        full_name: "Maya Full",
        name: "Maya Name",
      })
    ).toBe("Maya Lin");

    expect(
      extractUserDisplayName({
        full_name: "  Alex Rivera  ",
        name: "Alex R.",
      })
    ).toBe("Alex Rivera");

    expect(
      extractUserDisplayName({
        display_name: "   ",
        name: "  Samira Patel ",
      })
    ).toBe("Samira Patel");

    const longName = "A".repeat(120);
    const clipped = extractUserDisplayName({ full_name: longName });
    expect(clipped).not.toBeNull();
    expect(clipped?.length).toBe(80);

    expect(
      extractUserDisplayName({
        given_name: "  Teja ",
      })
    ).toBe("Teja");

    expect(getShortUserName("Teja Priyan", "teja@example.com")).toBe("Teja");
    expect(getShortUserName(null, "maya.lin@example.com")).toBe("maya.lin");
    expect(getShortUserName(null, null)).toBeNull();

    expect(
      getAuthProviderLabel({ is_anonymous: false, app_metadata: { provider: "google" } })
    ).toBe("Google");
    expect(
      getAuthProviderLabel({
        is_anonymous: false,
        app_metadata: { provider: "email", providers: ["email", "google"] },
      })
    ).toBe("Google");
    expect(
      getAuthProviderLabel({ is_anonymous: true, app_metadata: { provider: "anonymous" } })
    ).toBe("Guest");
    expect(
      getAuthProviderLabel({ is_anonymous: false, app_metadata: { provider: "email" } })
    ).toBe("Email");

    expect(extractUserDisplayName(null)).toBeNull();
    expect(extractUserDisplayName(undefined)).toBeNull();
    expect(extractUserDisplayName({ display_name: "   ", name: 42 })).toBeNull();
  });

  it("formatSupabaseAuthError returns crisp, actionable, zero-emoji messages for all documented error codes", () => {
    const cases: Array<{
      input: unknown;
      flow?: Parameters<typeof formatSupabaseAuthError>[1];
      expectedSubstring: RegExp;
    }> = [
      {
        input: { code: "anonymous_provider_disabled" },
        flow: "guest",
        expectedSubstring: /Anonymous Sign-Ins/i,
      },
      {
        input: { message: "Anonymous sign-ins are disabled" },
        flow: "guest",
        expectedSubstring: /Anonymous Sign-Ins/i,
      },
      {
        input: { code: "validation_failed", message: "Unsupported provider: provider is not enabled" },
        flow: "google",
        expectedSubstring: /Google/i,
      },
      {
        input: { code: "over_email_send_rate_limit", status: 429 },
        flow: "magic_link",
        expectedSubstring: /Too many/i,
      },
      {
        input: { status: 429, message: "Too many requests" },
        flow: "password",
        expectedSubstring: /Too many/i,
      },
      {
        input: { code: "invalid_credentials" },
        flow: "password",
        expectedSubstring: /Incorrect email or password/i,
      },
      {
        input: { code: "email_not_confirmed" },
        flow: "password",
        expectedSubstring: /not confirmed/i,
      },
      {
        input: { code: "user_already_exists" },
        flow: "signup",
        expectedSubstring: /already exists/i,
      },
      {
        input: { code: "user_already_exists" },
        flow: "upgrade_email",
        expectedSubstring: /already belongs/i,
      },
      {
        input: { code: "weak_password" },
        flow: "signup",
        expectedSubstring: /at least 6 characters/i,
      },
      {
        input: { code: "identity_already_exists" },
        flow: "upgrade_google",
        expectedSubstring: /already linked/i,
      },
      {
        input: { message: "OAuth state not found or expired" },
        flow: "google",
        expectedSubstring: /Chrome or Safari/i,
      },
      {
        input: { code: "manual_linking_disabled" },
        flow: "upgrade_google",
        expectedSubstring: /Manual Linking/i,
      },
      {
        input: { message: '{"raw":"json"}' },
        flow: "google",
        expectedSubstring: /Could not connect with Google/i,
      },
      {
        input: null,
        expectedSubstring: /could not be completed/i,
      },
    ];

    for (const c of cases) {
      const formatted = formatSupabaseAuthError(c.input, c.flow);
      expect(formatted.trim().length).toBeGreaterThan(10);
      expect(formatted).toMatch(c.expectedSubstring);
      expect(formatted).not.toMatch(/^\s*\{/);
      expect(EMOJI_PATTERN.test(formatted)).toBe(false);
    }
  });

  it("fetchPublicAuthProviderFlags parses GoTrue /auth/v1/settings and falls back safely on missing args, HTTP 500, or network failure", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          external: {
            anonymous_users: true,
            google: false,
            email: true,
          },
          mailer_autoconfirm: false,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await fetchPublicAuthProviderFlags(
      "https://example.supabase.co/",
      "anon-key-123"
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/settings",
      expect.objectContaining({
        method: "GET",
        headers: { apikey: "anon-key-123" },
        cache: "no-store",
      })
    );
    expect(parsed).toEqual({
      anonymousEnabled: true,
      googleEnabled: false,
      emailEnabled: true,
      mailerAutoconfirm: false,
    });

    // Missing URL or anon key skips fetch and returns null flags
    fetchMock.mockClear();
    expect(await fetchPublicAuthProviderFlags(undefined, "key")).toEqual({
      anonymousEnabled: null,
      googleEnabled: null,
      emailEnabled: null,
      mailerAutoconfirm: null,
    });
    expect(await fetchPublicAuthProviderFlags("https://example.supabase.co", "")).toEqual({
      anonymousEnabled: null,
      googleEnabled: null,
      emailEnabled: null,
      mailerAutoconfirm: null,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // HTTP 500 returns null flags cleanly
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("Server error", { status: 500 }))
    );
    expect(
      await fetchPublicAuthProviderFlags("https://example.supabase.co", "anon")
    ).toEqual({
      anonymousEnabled: null,
      googleEnabled: null,
      emailEnabled: null,
      mailerAutoconfirm: null,
    });

    // Thrown network error returns null flags cleanly
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network down"))
    );
    expect(
      await fetchPublicAuthProviderFlags("https://example.supabase.co", "anon")
    ).toEqual({
      anonymousEnabled: null,
      googleEnabled: null,
      emailEnabled: null,
      mailerAutoconfirm: null,
    });
  });

  it("integrates all multi-method creator auth flows across AuthClient, CreateWallWizard, DashboardClient, and /api/auth/callback", () => {
    const authClientSrc = fs.readFileSync(
      path.join(ROOT, "src", "app", "auth", "AuthClient.tsx"),
      "utf8"
    );
    for (const method of [
      "signInAnonymously",
      "signInWithOAuth",
      "signInWithPassword",
      "signUp",
      "signInWithOtp",
      "updateUser",
      "linkIdentity",
      "handleSwitchToExistingGoogle",
      "handleSwitchToExistingEmail",
      "isInAppBrowserUserAgent",
    ]) {
      expect(authClientSrc, `AuthClient missing ${method}`).toContain(method);
    }

    expect(isInAppBrowserUserAgent("Mozilla/5.0 Instagram 345.0 Android")).toBe(true);
    expect(isInAppBrowserUserAgent("Mozilla/5.0 [FBAN/FBIOS;FBAV/440.0]")).toBe(true);
    expect(isInAppBrowserUserAgent("WhatsApp/2.24.10")).toBe(true);
    expect(
      isInAppBrowserUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
      )
    ).toBe(false);
    expect(isInAppBrowserUserAgent(null)).toBe(false);

    const wizardSrc = fs.readFileSync(
      path.join(ROOT, "src", "components", "wizard", "CreateWallWizard.tsx"),
      "utf8"
    );
    expect(wizardSrc).toContain("signInAnonymously");

    const dashboardSrc = fs.readFileSync(
      path.join(ROOT, "src", "components", "dashboard", "DashboardClient.tsx"),
      "utf8"
    );
    expect(dashboardSrc).toContain("signInAnonymously");
    expect(dashboardSrc).toContain("/auth?next=/dashboard");
    expect(dashboardSrc).toContain("Link Google or Email to keep walls");

    const callbackSrc = fs.readFileSync(
      path.join(ROOT, "src", "app", "api", "auth", "callback", "route.ts"),
      "utf8"
    );
    expect(callbackSrc).toContain("oauth_canceled");
    expect(callbackSrc).toContain("oauth_error");
    expect(callbackSrc).toContain("exchangeCodeForSession");
    expect(callbackSrc).toContain("verifyOtp");
    expect(callbackSrc).toContain("response.cookies.set");

    const middlewareSrc = fs.readFileSync(
      path.join(ROOT, "src", "middleware.ts"),
      "utf8"
    );
    expect(middlewareSrc).toContain('callbackUrl.pathname = "/api/auth/callback"');
    expect(middlewareSrc).toContain('pathname === "/"');

    const headerSrc = fs.readFileSync(
      path.join(ROOT, "src", "components", "layout", "SiteHeader.tsx"),
      "utf8"
    );
    expect(headerSrc).toContain("onAuthStateChange");
    expect(headerSrc).toContain("extractUserDisplayName");
    expect(headerSrc).toContain("Signed in with");

    expect(dashboardSrc).toContain("extractUserDisplayName");
    expect(dashboardSrc).toContain("refreshSession");
    expect(wizardSrc).toContain("extractUserDisplayName");
    expect(wizardSrc).toContain("refreshSession");

    const configSrc = fs.readFileSync(
      path.join(ROOT, "src", "lib", "supabase", "config.ts"),
      "utf8"
    );
    expect(configSrc).toContain("process.env.NEXT_PUBLIC_SUPABASE_URL");
    expect(configSrc).toContain("process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY");
    expect(configSrc).not.toMatch(/process\.env\[/);
  });
});
