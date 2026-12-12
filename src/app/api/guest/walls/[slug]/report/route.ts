import { cookies } from "next/headers";
import {
  getConfiguredWallService,
  handleRouteError,
  jsonNoStore,
  parseJsonBody,
} from "@/lib/db/api-helpers";
import { getClientIp } from "@/lib/security/rate-limit";
import { getPinCookieName } from "@/lib/security/tokens";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const svc = getConfiguredWallService();
    if (!svc.ok) return svc.response;

    const { slug } = await context.params;
    const trimmedSlug = slug.trim();
    const body = await parseJsonBody<{
      contribution_id?: string;
      contributionId?: string;
      reason?: string;
      details?: string | null;
    }>(request);

    const clientIp = getClientIp(request);
    const [cookieStore, user] = await Promise.all([
      cookies(),
      getAuthenticatedUser().catch(() => null),
    ]);
    const pinCookieValue =
      cookieStore.get(getPinCookieName(trimmedSlug))?.value ?? null;

    const report = await svc.service.submitGuestReport(
      trimmedSlug,
      {
        contribution_id: body.contribution_id ?? body.contributionId ?? "",
        reason: body.reason ?? "",
        details: body.details ?? null,
      },
      {
        clientIp,
        pinCookieValue,
        viewerUserId: user?.id ?? null,
      }
    );

    return jsonNoStore(
      {
        report,
        message:
          "Thank you. Your report has been sent to the wall creator for review.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
