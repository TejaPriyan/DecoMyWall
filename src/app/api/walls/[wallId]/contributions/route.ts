import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";
import type { ModerationStatus } from "@/types/yearwoven";

export const dynamic = "force-dynamic";

const ALLOWED_STATUS_FILTERS = new Set<ModerationStatus>([
  "published",
  "pending",
  "hidden",
  "removed",
]);

interface RouteContext {
  params: Promise<{ wallId: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status");
    const contributions = await auth.service.listCreatorContributions(
      auth.user.id,
      wallId
    );

    const filtered =
      statusParam && ALLOWED_STATUS_FILTERS.has(statusParam as ModerationStatus)
        ? contributions.filter((c) => c.moderation_status === statusParam)
        : contributions;

    return jsonNoStore({ contributions: filtered });
  } catch (error) {
    return handleRouteError(error);
  }
}
