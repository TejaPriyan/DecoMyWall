export interface SupabaseConfigStatus {
  supabaseConfigured: boolean;
  adminConfigured: boolean;
  turnstileConfigured: boolean;
  pinCookieSecretConfigured: boolean;
  missingPublicEnv: string[];
  missingAdminEnv: string[];
}

export interface SupabaseNotConfiguredPayload {
  error: string;
  code: "SUPABASE_NOT_CONFIGURED";
  missingEnv: string[];
}

function readEnv(name: string): string | null {
  if (typeof process === "undefined" || !process.env) {
    return null;
  }
  const value = process.env[name]?.trim();
  if (!value) {
    return null;
  }
  return value;
}

function readServerEnv(name: string): string | null {
  if (typeof window !== "undefined") {
    return null;
  }
  return readEnv(name);
}

export function getSupabaseUrl(): string | null {
  return readEnv("NEXT_PUBLIC_SUPABASE_URL");
}

export function getSupabaseAnonKey(): string | null {
  return readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

export function getSupabaseServiceRoleKey(): string | null {
  return readServerEnv("SUPABASE_SERVICE_ROLE_KEY");
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function isAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function isTurnstileConfigured(): boolean {
  const hasSecret = Boolean(readServerEnv("TURNSTILE_SECRET_KEY"));
  const hasSiteKey = Boolean(readEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY"));
  if (typeof window !== "undefined") {
    return hasSiteKey;
  }
  return hasSecret;
}

export function isPinCookieSecretConfigured(): boolean {
  return Boolean(readServerEnv("PIN_COOKIE_SECRET"));
}

export function getMissingSupabaseEnv(requireAdmin = false): string[] {
  const missing: string[] = [];
  if (!getSupabaseUrl()) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!getSupabaseAnonKey()) {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  if (requireAdmin && !getSupabaseServiceRoleKey()) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  return missing;
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  return {
    supabaseConfigured: isSupabaseConfigured(),
    adminConfigured: isAdminConfigured(),
    turnstileConfigured: isTurnstileConfigured(),
    pinCookieSecretConfigured: isPinCookieSecretConfigured(),
    missingPublicEnv: getMissingSupabaseEnv(false),
    missingAdminEnv: getMissingSupabaseEnv(true),
  };
}

export function createSupabaseNotConfiguredPayload(
  requireAdmin = false
): SupabaseNotConfiguredPayload {
  const missingEnv = getMissingSupabaseEnv(requireAdmin);
  const envList =
    missingEnv.length > 0
      ? ` Missing environment variable(s): ${missingEnv.join(", ")}.`
      : "";
  return {
    error: `Supabase is not configured on this server.${envList}`,
    code: "SUPABASE_NOT_CONFIGURED",
    missingEnv,
  };
}

export class SupabaseNotConfiguredError extends Error {
  readonly code = "SUPABASE_NOT_CONFIGURED" as const;
  readonly missingEnv: string[];

  constructor(requireAdmin = false) {
    const payload = createSupabaseNotConfiguredPayload(requireAdmin);
    super(payload.error);
    this.name = "SupabaseNotConfiguredError";
    this.missingEnv = payload.missingEnv;
  }
}
