import {
  handleRouteError,
  jsonNoStore,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function DELETE() {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const result = await auth.service.deleteCreatorAccount(auth.user.id);

    // Sign out the current session cookies after the account and walls are deleted.
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }

    return jsonNoStore({
      deleted: true,
      deletedWallCount: result.deletedWallIds.length,
      deletedMediaCount: result.deletedMediaPaths.length,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
