import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ wallId: string; inviteId: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId, inviteId } = await context.params;
    if (!isValidUuid(wallId) || !isValidUuid(inviteId)) {
      throw new ServiceError(404, "NOT_FOUND", "Invite link not found.");
    }

    await auth.service.revokeWallInvite(auth.user.id, wallId, inviteId);
    return jsonNoStore({ revoked: true, inviteId });
  } catch (error) {
    return handleRouteError(error);
  }
}
