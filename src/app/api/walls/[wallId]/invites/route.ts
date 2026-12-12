import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  parseJsonBody,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";
import type { InviteRole } from "@/types/yearwoven";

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

    const { invites } = await auth.service.getCreatorWall(auth.user.id, wallId);
    return jsonNoStore({ invites });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    let body: {
      role?: InviteRole;
      expires_at?: string | null;
      revoke_existing?: boolean;
    } = {};
    const contentLength = request.headers.get("content-length");
    if (contentLength !== "0") {
      try {
        body = await parseJsonBody(request);
      } catch {
        // Allow empty body to default to creating a recipient_reveal invite.
        body = {};
      }
    }

    const { invite, token } = await auth.service.createWallInvite(
      auth.user.id,
      wallId,
      body
    );

    return jsonNoStore(
      {
        invite,
        token,
        revealPath: invite.role === "recipient_reveal" ? `/reveal/${token}` : null,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const url = new URL(request.url);
    let inviteId = url.searchParams.get("inviteId") ?? url.searchParams.get("invite_id");

    if (!inviteId) {
      const body = await parseJsonBody<{
        inviteId?: string;
        invite_id?: string;
      }>(request);
      inviteId = body.inviteId ?? body.invite_id ?? null;
    }

    if (!inviteId || !isValidUuid(inviteId)) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Provide a valid inviteId to revoke."
      );
    }

    await auth.service.revokeWallInvite(auth.user.id, wallId, inviteId);
    return jsonNoStore({ revoked: true, inviteId });
  } catch (error) {
    return handleRouteError(error);
  }
}
