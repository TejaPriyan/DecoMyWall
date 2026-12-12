import { jsonNoStore } from "@/lib/db/api-helpers";
import { getSupabaseConfigStatus } from "@/lib/supabase/config";
import type { ConfigHealthResponse } from "@/types/yearwoven";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = getSupabaseConfigStatus();
  const payload: ConfigHealthResponse = {
    ok: true,
    supabaseConfigured: status.supabaseConfigured,
    supabaseAdminConfigured: status.adminConfigured,
    turnstileConfigured: status.turnstileConfigured,
    pinSecretConfigured: status.pinCookieSecretConfigured,
    missingEnv: status.missingAdminEnv,
    timestamp: new Date().toISOString(),
  };

  return jsonNoStore(payload);
}
