import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
  SupabaseNotConfiguredError,
} from "./config";

if (typeof window !== "undefined") {
  throw new Error(
    "Security violation: src/lib/supabase/admin.ts must never be imported in browser code."
  );
}

let cachedAdminClient: SupabaseClient | null = null;
let cachedConfigFingerprint: string | null = null;

/**
 * Server-only Supabase client authenticated with SUPABASE_SERVICE_ROLE_KEY.
 * Never expose this client or its key to client bundles.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error(
      "Security violation: createSupabaseAdminClient cannot run in the browser."
    );
  }

  const url = getSupabaseUrl();
  const serviceRoleKey = getSupabaseServiceRoleKey();
  if (!url || !serviceRoleKey) {
    return null;
  }

  const fingerprint = `${url}:${serviceRoleKey.slice(0, 8)}`;
  if (!cachedAdminClient || cachedConfigFingerprint !== fingerprint) {
    cachedAdminClient = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
    cachedConfigFingerprint = fingerprint;
  }

  return cachedAdminClient;
}

export function requireSupabaseAdminClient(): SupabaseClient {
  const client = createSupabaseAdminClient();
  if (!client) {
    throw new SupabaseNotConfiguredError(true);
  }
  return client;
}
