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
  params: Promise<{ slug: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const svc = getConfiguredWallService();
    if (!svc.ok) return svc.response;

    const { slug } = await context.params;
    const trimmedSlug = slug.trim();
    const url = new URL(request.url);
    const revealToken = url.searchParams.get("reveal");
    const includeUnpublished =
      url.searchParams.get("includeUnpublished") === "1" ||
      url.searchParams.get("includeUnpublished") === "true";

    const [cookieStore, user] = await Promise.all([
      cookies(),
      getAuthenticatedUser().catch(() => null),
    ]);

    const pinCookieValue =
      cookieStore.get(getPinCookieName(trimmedSlug))?.value ?? null;

    const response = await svc.service.getGuestWallBySlug(trimmedSlug, {
      viewerUserId: user?.id ?? null,
      pinCookieValue,
      revealToken,
      includeUnpublishedForCreator: includeUnpublished,
    });

    return jsonNoStore(response);
  } catch (error) {
    return handleRouteError(error);
  }
}
