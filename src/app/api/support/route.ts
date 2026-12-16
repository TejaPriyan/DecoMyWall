import {
  handleRouteError,
  jsonNoStore,
  notConfiguredResponse,
  parseJsonBody,
} from "@/lib/db/api-helpers";
import {
  checkRateLimit,
  getClientIp,
  SupabaseRateLimitStore,
} from "@/lib/security/rate-limit";
import { formatZodErrors } from "@/lib/security/sanitize";
import { createSupportRequestSchema } from "@/lib/support/support-request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const SUPPORT_RATE_LIMIT_MAX = 5;
const SUPPORT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  try {
    if (!isAdminConfigured()) {
      return notConfiguredResponse(true);
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return notConfiguredResponse(true);
    }

    const rawBody = await parseJsonBody<Record<string, unknown>>(request);

    // Silent honeypot check for automated form bots
    if (
      rawBody &&
      typeof rawBody === "object" &&
      typeof rawBody.company_website === "string" &&
      rawBody.company_website.trim().length > 0
    ) {
      return jsonNoStore(
        {
          ok: true,
          ticketId: "00000000-0000-0000-0000-000000000000",
          shortRef: "RECEIVED",
        },
        { status: 201 }
      );
    }

    const clientIp = getClientIp(request);
    const rate = await checkRateLimit(
      `support:${clientIp}`,
      SUPPORT_RATE_LIMIT_MAX,
      SUPPORT_RATE_LIMIT_WINDOW_MS,
      { store: new SupabaseRateLimitStore(admin) }
    );

    if (!rate.allowed) {
      return jsonNoStore(
        {
          error:
            "You have sent several help requests recently. Please wait a little while before sending another.",
          code: "RATE_LIMITED",
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
          },
        }
      );
    }

    const parsed = createSupportRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const details = formatZodErrors(parsed.error);
      const firstError =
        Object.values(details)[0]?.[0] ??
        "Please check the required fields and try again.";
      return jsonNoStore(
        {
          error: firstError,
          code: "VALIDATION_ERROR",
          details,
        },
        { status: 400 }
      );
    }

    const currentUser = await getAuthenticatedUser().catch(() => null);
    const payload = parsed.data;

    const { data, error } = await admin
      .from("support_requests")
      .insert({
        issue_type: payload.issue_type,
        wall_slug: payload.wall_slug,
        wall_url: payload.wall_url,
        contact_email: payload.contact_email,
        message: payload.message,
        requester_user_id: currentUser?.id ?? null,
      })
      .select("id")
      .single();

    if (error || !data?.id) {
      return jsonNoStore(
        {
          error: "Could not save your request right now. Please try again in a moment.",
          code: "SUPPORT_INSERT_FAILED",
        },
        { status: 500 }
      );
    }

    const ticketId = String(data.id);
    const shortRef = ticketId.replace(/-/g, "").slice(0, 8).toUpperCase();

    return jsonNoStore(
      {
        ok: true,
        ticketId,
        shortRef,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
