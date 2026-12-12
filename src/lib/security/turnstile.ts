export interface TurnstileVerificationResult {
  active: boolean;
  success: boolean;
  errorCodes?: string[];
  reason?: string;
}

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Verifies a Cloudflare Turnstile response token ONLY when TURNSTILE_SECRET_KEY is configured.
 * Explicitly reports `{ active: false }` when unconfigured instead of faking verification.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      active: false,
      success: true,
      reason: "Turnstile secret key is not configured.",
    };
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return {
      active: true,
      success: false,
      errorCodes: ["missing-input-response"],
      reason: "Please complete the verification challenge before submitting.",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secretKey);
    formData.set("response", trimmedToken);
    if (remoteIp && remoteIp !== "unknown") {
      formData.set("remoteip", remoteIp);
    }

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    if (!response.ok) {
      return {
        active: true,
        success: false,
        errorCodes: [`http-${response.status}`],
        reason: "Could not reach the verification service. Please try again.",
      };
    }

    const payload = (await response.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!payload.success) {
      return {
        active: true,
        success: false,
        errorCodes: payload["error-codes"] ?? ["verification-failed"],
        reason: "Verification challenge failed. Please try again.",
      };
    }

    return {
      active: true,
      success: true,
    };
  } catch {
    return {
      active: true,
      success: false,
      errorCodes: ["network-error"],
      reason: "Verification service request failed. Please try again.",
    };
  }
}
