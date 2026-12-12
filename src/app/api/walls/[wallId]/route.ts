import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  parseJsonBody,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";
import type { UpdateWallInput } from "@/types/yearwoven";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ wallId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const result = await auth.service.getCreatorWall(auth.user.id, wallId);
    return jsonNoStore(result);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const body = await parseJsonBody<UpdateWallInput>(request);
    const wall = await auth.service.updateWall(auth.user.id, wallId, body);
    return jsonNoStore({ wall });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const result = await auth.service.deleteWall(auth.user.id, wallId);
    return jsonNoStore({
      deleted: true,
      wallId: result.deletedWallId,
      deletedMediaCount: result.deletedMediaPaths.length,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
