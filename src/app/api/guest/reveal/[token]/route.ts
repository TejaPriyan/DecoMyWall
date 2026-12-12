import { cookies } from "next/headers";
import {
  getConfiguredWallService,
  handleRouteError,
  jsonNoStore,
} from "@/lib/db/api-helpers";
import { getPinCookieName } from "@/lib/security/tokens";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const svc = getConfiguredWallService();
    if (!svc.ok) return svc.response;

    const { token } = await context.params;
    const [cookieStore, user] = await Promise.all([
      cookies(),
      getAuthenticatedUser().catch(() => null),
    ]);

    const response = await svc.service.getGuestWallByRevealToken(token, {
      viewerUserId: user?.id ?? null,
      getPinCookieValue: (wallSlug) =>
        cookieStore.get(getPinCookieName(wallSlug))?.value,
    });

    return jsonNoStore(response);
  } catch (error) {
    return handleRouteError(error);
  }
}
