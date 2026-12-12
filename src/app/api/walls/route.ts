import {
  handleRouteError,
  jsonNoStore,
  parseJsonBody,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";
import {
  createWallsPayloadSchema,
  formatZodErrors,
} from "@/lib/security/sanitize";
import { extractUserDisplayName } from "@/lib/supabase/auth-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const walls = await auth.service.listCreatorWalls(auth.user.id);
    return jsonNoStore({ walls });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const rawBody = await parseJsonBody(request);
    const parsed = createWallsPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Please check your wall details and try again.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    const displayName = extractUserDisplayName(auth.user.user_metadata);

    const walls = await auth.service.createWalls(
      auth.user.id,
      parsed.data.walls,
      { creatorDisplayName: displayName }
    );

    return jsonNoStore({ walls }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
