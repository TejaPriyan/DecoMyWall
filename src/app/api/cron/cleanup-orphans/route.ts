import crypto from "node:crypto";
import {
  getConfiguredWallService,
  handleRouteError,
  jsonNoStore,
} from "@/lib/db/api-helpers";
import { cleanupOrphanedMedia } from "@/lib/media/storage";

export const dynamic = "force-dynamic";

function verifyCronSecret(request: Request): {
  configured: boolean;
  authorized: boolean;
} {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) {
    return { configured: false, authorized: false };
  }

  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerToken = request.headers.get("x-cron-secret")?.trim() ?? "";
  const provided = bearerToken || headerToken;

  if (!provided) {
    return { configured: true, authorized: false };
  }

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return { configured: true, authorized: false };
  }

  return {
    configured: true,
    authorized: crypto.timingSafeEqual(expectedBuf, providedBuf),
  };
}

export async function POST(request: Request) {
  try {
    const auth = verifyCronSecret(request);
    if (!auth.configured) {
      return jsonNoStore(
        {
          error: "CRON_SECRET is not configured on this server.",
          code: "CRON_NOT_CONFIGURED",
          missingEnv: ["CRON_SECRET"],
        },
        { status: 503 }
      );
    }

    if (!auth.authorized) {
      return jsonNoStore(
        {
          error: "Invalid or missing cron authorization secret.",
          code: "UNAUTHORIZED",
        },
        { status: 401 }
      );
    }

    const svc = getConfiguredWallService();
    if (!svc.ok) return svc.response;

    const url = new URL(request.url);
    const minutesParam = url.searchParams.get("olderThanMinutes");
    const parsedMinutes = minutesParam ? Number(minutesParam) : 60;
    const olderThanMinutes =
      Number.isFinite(parsedMinutes) && parsedMinutes >= 1
        ? Math.min(parsedMinutes, 60 * 24 * 30)
        : 60;

    const result = await cleanupOrphanedMedia({
      repository: svc.service.repository,
      storage: svc.service.storage,
      olderThanMinutes,
    });

    let prunedRateLimitBuckets = 0;
    if (svc.service.repository.pruneExpiredRateLimits) {
      const rateLimitCutoffIso = new Date(
        Date.now() - 24 * 60 * 60 * 1000
      ).toISOString();
      prunedRateLimitBuckets =
        await svc.service.repository.pruneExpiredRateLimits(rateLimitCutoffIso);
    }

    return jsonNoStore({
      ok: true,
      olderThanMinutes,
      prunedRateLimitBuckets,
      ...result,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
