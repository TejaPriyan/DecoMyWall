import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { ImageValidationError } from "@/lib/media/process-image";
import {
  createSupabaseNotConfiguredPayload,
  isAdminConfigured,
  isSupabaseConfigured,
  SupabaseNotConfiguredError,
} from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  createSupabaseWallService,
  ServiceError,
  type WallService,
} from "@/lib/db/wall-service";
import type { ApiErrorResponse } from "@/types/yearwoven";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}

export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, max-age=0",
};

export function jsonNoStore<T>(
  data: T,
  init?: { status?: number; headers?: Record<string, string> }
): NextResponse<T> {
  return NextResponse.json(data, {
    status: init?.status ?? 200,
    headers: {
      ...NO_STORE_HEADERS,
      ...(init?.headers ?? {}),
    },
  });
}

export function notConfiguredResponse(
  requireAdmin = true
): NextResponse<ApiErrorResponse> {
  return jsonNoStore(createSupabaseNotConfiguredPayload(requireAdmin), {
    status: 503,
  });
}

export function handleRouteError(
  error: unknown
): NextResponse<ApiErrorResponse> {
  if (error instanceof SupabaseNotConfiguredError) {
    return jsonNoStore(
      {
        error: error.message,
        code: error.code,
        missingEnv: error.missingEnv,
      },
      { status: 503 }
    );
  }

  if (error instanceof ServiceError) {
    const headers: Record<string, string> = {};
    if (error.retryAfterSeconds) {
      headers["Retry-After"] = String(error.retryAfterSeconds);
    }
    return jsonNoStore(
      {
        error: error.message,
        code: error.code,
        ...(error.details ? { details: error.details } : {}),
        ...(error.retryAfterSeconds
          ? { retryAfterSeconds: error.retryAfterSeconds }
          : {}),
        ...(error.missingEnv ? { missingEnv: error.missingEnv } : {}),
      },
      { status: error.status, headers }
    );
  }

  if (error instanceof ImageValidationError) {
    return jsonNoStore(
      {
        error: error.message,
        code: error.code,
      },
      { status: 400 }
    );
  }

  return jsonNoStore(
    {
      error: "An unexpected server error occurred. Please try again.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}

export function getConfiguredWallService():
  | { ok: true; service: WallService }
  | { ok: false; response: NextResponse<ApiErrorResponse> } {
  if (!isAdminConfigured()) {
    return { ok: false, response: notConfiguredResponse(true) };
  }
  return { ok: true, service: createSupabaseWallService() };
}

export async function requireCreatorContext(): Promise<
  | { ok: true; user: User; service: WallService }
  | { ok: false; response: NextResponse<ApiErrorResponse> }
> {
  if (!isSupabaseConfigured() || !isAdminConfigured()) {
    return { ok: false, response: notConfiguredResponse(true) };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      ok: false,
      response: jsonNoStore(
        {
          error: "Please sign in to manage your memory walls.",
          code: "UNAUTHORIZED",
        },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    user,
    service: createSupabaseWallService(),
  };
}

export async function parseJsonBody<T = unknown>(
  request: Request
): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new ServiceError(
      400,
      "INVALID_JSON",
      "Request body must be valid JSON."
    );
  }
}
