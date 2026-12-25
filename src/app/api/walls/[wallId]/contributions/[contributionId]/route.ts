import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  parseJsonBody,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";
import type { ModerationStatus } from "@/types/yearwoven";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ wallId: string; contributionId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId, contributionId } = await context.params;
    if (!isValidUuid(wallId) || !isValidUuid(contributionId)) {
      throw new ServiceError(404, "NOT_FOUND", "Contribution not found.");
    }

    const body = await parseJsonBody<{
      moderation_status?: ModerationStatus;
      open_when_reveal_at?: string | null;
      scheduled_reveal_at?: string | null;
      is_anonymous?: boolean;
    }>(request);

    const contribution = await auth.service.moderateContribution(
      auth.user.id,
      wallId,
      contributionId,
      body
    );

    return jsonNoStore({ contribution });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId, contributionId } = await context.params;
    if (!isValidUuid(wallId) || !isValidUuid(contributionId)) {
      throw new ServiceError(404, "NOT_FOUND", "Contribution not found.");
    }

    const result = await auth.service.deleteContribution(
      auth.user.id,
      wallId,
      contributionId
    );

    return jsonNoStore({
      deleted: true,
      contributionId: result.deletedContributionId,
      deletedMediaCount: result.deletedMediaPaths.length,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
