import type { SupabaseClient } from "@supabase/supabase-js";

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export interface RateLimitStore {
  consume(
    key: string,
    limit: number,
    windowMs: number,
    nowMs: number
  ): Promise<RateLimitResult>;
}

/**
 * Deterministic in-memory sliding-window rate-limit store.
 * Ideal for single-instance servers and deterministic automated tests.
 */
export class InMemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxKeys: number;

  constructor(maxKeys = 10_000) {
    this.maxKeys = maxKeys;
  }

  async consume(
    key: string,
    limit: number,
    windowMs: number,
    nowMs: number
  ): Promise<RateLimitResult> {
    const cutoff = nowMs - windowMs;
    const existing = this.buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= limit) {
      const oldest = active[0] ?? nowMs;
      const resetAt = oldest + windowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((resetAt - nowMs) / 1000)
      );
      this.buckets.set(key, active);
      return {
        allowed: false,
        count: active.length,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }

    active.push(nowMs);
    this.buckets.set(key, active);
    this.pruneIfNeeded(nowMs, windowMs);

    const oldest = active[0] ?? nowMs;
    const resetAt = oldest + windowMs;
    return {
      allowed: true,
      count: active.length,
      limit,
      remaining: Math.max(0, limit - active.length),
      resetAt,
      retryAfterSeconds: 0,
    };
  }

  clear(): void {
    this.buckets.clear();
  }

  private pruneIfNeeded(nowMs: number, windowMs: number): void {
    if (this.buckets.size <= this.maxKeys) {
      return;
    }
    const cutoff = nowMs - windowMs;
    for (const [k, timestamps] of this.buckets.entries()) {
      const remaining = timestamps.filter((ts) => ts > cutoff);
      if (remaining.length === 0) {
        this.buckets.delete(k);
      } else {
        this.buckets.set(k, remaining);
      }
      if (this.buckets.size <= this.maxKeys * 0.8) {
        break;
      }
    }
  }
}

/**
 * PostgreSQL-backed rate-limit store using the `consume_rate_limit` RPC.
 * Falls back to an in-memory store if the RPC is unavailable.
 */
export class SupabaseRateLimitStore implements RateLimitStore {
  private readonly supabase: SupabaseClient;
  private readonly fallback: InMemoryRateLimitStore;

  constructor(
    supabase: SupabaseClient,
    fallback = defaultInMemoryRateLimitStore
  ) {
    this.supabase = supabase;
    this.fallback = fallback;
  }

  async consume(
    key: string,
    limit: number,
    windowMs: number,
    nowMs: number
  ): Promise<RateLimitResult> {
    try {
      const { data, error } = await this.supabase.rpc("consume_rate_limit", {
        p_key: key,
        p_limit: limit,
        p_window_ms: windowMs,
      });

      if (error || !Array.isArray(data) || data.length === 0) {
        return this.fallback.consume(key, limit, windowMs, nowMs);
      }

      const row = data[0] as {
        allowed: boolean;
        current_count: number;
        reset_at: string;
      };
      const resetAt = new Date(row.reset_at).getTime();
      const allowed = Boolean(row.allowed);
      const count = Number(row.current_count ?? 0);
      const retryAfterSeconds = allowed
        ? 0
        : Math.max(1, Math.ceil((resetAt - nowMs) / 1000));

      return {
        allowed,
        count,
        limit,
        remaining: Math.max(0, limit - count),
        resetAt,
        retryAfterSeconds,
      };
    } catch {
      return this.fallback.consume(key, limit, windowMs, nowMs);
    }
  }
}

export const defaultInMemoryRateLimitStore = new InMemoryRateLimitStore();

export function createMemoryRateLimitStore(): InMemoryRateLimitStore {
  return new InMemoryRateLimitStore();
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options?: { store?: RateLimitStore; nowMs?: number }
): Promise<RateLimitResult> {
  const store = options?.store ?? defaultInMemoryRateLimitStore;
  const nowMs = options?.nowMs ?? Date.now();
  return store.consume(key, limit, windowMs, nowMs);
}

/**
 * Extracts a best-effort client IP address for rate-limiting keys.
 */
export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return cfIp;
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}
