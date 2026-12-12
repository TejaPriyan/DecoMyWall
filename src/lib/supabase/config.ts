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

function normalizeEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function getSupabaseUrl(): string | null {
  return normalizeEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function getSupabaseAnonKey(): string | null {
  return normalizeEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSupabaseServiceRoleKey(): string | null {
  if (typeof window !== "undefined") {
    return null;
  }
  return normalizeEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function isAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function isTurnstileConfigured(): boolean {
  const hasSiteKey = Boolean(
    normalizeEnv(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
  );
  if (typeof window !== "undefined") {
    return hasSiteKey;
  }
  return Boolean(normalizeEnv(process.env.TURNSTILE_SECRET_KEY));
}

export function isPinCookieSecretConfigured(): boolean {
  if (typeof window !== "undefined") {
    return false;
  }
  return Boolean(normalizeEnv(process.env.PIN_COOKIE_SECRET));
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
