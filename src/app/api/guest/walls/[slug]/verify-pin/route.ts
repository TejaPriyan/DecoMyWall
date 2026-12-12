import {
  getConfiguredWallService,
  handleRouteError,
  jsonNoStore,
  parseJsonBody,
} from "@/lib/db/api-helpers";
import { getClientIp } from "@/lib/security/rate-limit";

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
    const body = await parseJsonBody<{ pin?: string }>(request);
    const clientIp = getClientIp(request);

    const { cookie } = await svc.service.verifyWallPin(
      trimmedSlug,
      typeof body.pin === "string" ? body.pin : "",
      { clientIp }
    );

    const response = jsonNoStore({ ok: true, unlocked: true });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
