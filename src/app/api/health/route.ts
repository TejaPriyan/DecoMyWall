import { jsonNoStore } from "@/lib/db/api-helpers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseConfigStatus } from "@/lib/supabase/config";
import type { ConfigHealthResponse } from "@/types/yearwoven";

export const dynamic = "force-dynamic";

const WALL_PHOTOS_BUCKET = "wall-photos";

export async function GET(request: Request) {
  const status = getSupabaseConfigStatus();
  const region = process.env.VERCEL_REGION?.trim() || "local";

  const basePayload: ConfigHealthResponse = {
    ok: true,
    supabaseConfigured: status.supabaseConfigured,
    supabaseAdminConfigured: status.adminConfigured,
    turnstileConfigured: status.turnstileConfigured,
    pinSecretConfigured: status.pinCookieSecretConfigured,
    missingEnv: status.missingAdminEnv,
    timestamp: new Date().toISOString(),
    region,
  };

  let isDeep = false;
  try {
    isDeep = new URL(request.url).searchParams.get("deep") === "1";
  } catch {
    isDeep = false;
  }

  if (!isDeep) {
    return jsonNoStore(basePayload);
  }

  const startedAt = performance.now();
  const admin =
    status.supabaseConfigured && status.adminConfigured
      ? createSupabaseAdminClient()
      : null;

  if (!status.supabaseConfigured || !status.adminConfigured || !admin) {
    const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
    return jsonNoStore(
      {
        ...basePayload,
        ok: false,
        databaseOk: false,
        storageOk: false,
        latencyMs,
      },
      { status: 503 }
    );
  }

  try {
    const [dbResult, bucketResult] = await Promise.all([
      admin.from("walls").select("id", { count: "exact", head: true }),
      admin.storage.getBucket(WALL_PHOTOS_BUCKET),
    ]);

    const databaseOk = !dbResult.error;
    const storageOk = !bucketResult.error && Boolean(bucketResult.data);
    const ok =
      status.supabaseConfigured &&
      status.adminConfigured &&
      databaseOk &&
      storageOk;
    const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));

    return jsonNoStore(
      {
        ...basePayload,
        ok,
        databaseOk,
        storageOk,
        latencyMs,
      },
      { status: ok ? 200 : 503 }
    );
  } catch {
    const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
    return jsonNoStore(
      {
        ...basePayload,
        ok: false,
        databaseOk: false,
        storageOk: false,
        latencyMs,
      },
      { status: 503 }
    );
  }
}
