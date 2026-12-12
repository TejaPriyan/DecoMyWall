import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAnonKey, getSupabaseUrl } from "./config";

let cachedBrowserClient: SupabaseClient | null = null;

/**
 * Returns a browser-scoped Supabase client using the public anon key,
 * or null when Supabase environment variables are not configured.
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) {
    return null;
  }

  if (typeof window !== "undefined") {
    if (!cachedBrowserClient) {
      cachedBrowserClient = createBrowserClient(url, anonKey);
    }
    return cachedBrowserClient;
  }

  return createBrowserClient(url, anonKey);
}
