import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "./config";

interface CookieToSet {
  name: string;
  value: string;
  options: CookieOptions;
}

/**
 * Creates a cookie-backed Supabase SSR client for server components and route handlers.
 * Returns null if Supabase is not configured.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component render where cookies are read-only.
          // Middleware handles session cookie persistence on responses.
        }
      },
    },
  });
}

export interface AuthSessionResult {
  configured: boolean;
  user: User | null;
  error: string | null;
}

/**
 * Reads the currently authenticated Supabase user from request cookies using
 * server-verified `auth.getUser()` (never trusting unverified JWT claims alone).
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  const context = await getAuthSession();
  return context.user;
}

export async function getAuthSession(): Promise<AuthSessionResult> {
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  if (!hasAuthCookie) {
    return { configured: isSupabaseConfigured(), user: null, error: null };
  }

  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, error: null };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { configured: false, user: null, error: null };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error) {
    return { configured: true, user: null, error: error.message };
  }

  return { configured: true, user: data.user ?? null, error: null };
}
