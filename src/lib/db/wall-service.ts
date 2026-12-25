import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_MEMORY_PROMPT,
  DEFAULT_WISH_PROMPT,
  MEMORY_YEAR,
} from "@/config/brand";
import {
  ImageValidationError,
  processUploadedImage,
  validateImageBatchCount,
  type ProcessedImage,
} from "@/lib/media/process-image";
import {
  buildMediaStoragePaths,
  SIGNED_URL_TTL_SECONDS,
  SupabaseMediaStorageAdapter,
  type MediaStorageAdapter,
} from "@/lib/media/storage";
import {
  checkRateLimit,
  defaultInMemoryRateLimitStore,
  SupabaseRateLimitStore,
  type RateLimitStore,
} from "@/lib/security/rate-limit";
import {
  createInviteSchema,
  createReportSchema,
  createWallSchema,
  formatZodErrors,
  guestContributionSchema,
  photoAltTextSchema,
  updateContributionModerationSchema,
  updateReportStatusSchema,
  updateWallSchema,
  verifyPinSchema,
} from "@/lib/security/sanitize";
import {
  createPinUnlockCookie,
  generateInviteToken,
  generateRandomSlug,
  getPinFingerprint,
  hashPin,
  hashToken,
  verifyPin,
  verifyPinUnlockCookie,
  type PinUnlockCookieDescriptor,
} from "@/lib/security/tokens";
import { requireSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  Contribution,
  ContributionMedia,
  CreateWallInput,
  CreatorContributionDTO,
  GuestContributionInput,
  InviteRole,
  ModerationStatus,
  Profile,
  PublicContributionDTO,
  PublicMediaDTO,
  PublicWallDTO,
  Report,
  ReportStatus,
  ReportWithContribution,
  SubmitContributionResponse,
  UpdateWallInput,
  Wall,
  WallAccessResponse,
  WallContributionCounts,
  WallInvite,
  WallInviteSummary,
  WallSummary,
} from "@/types/yearwoven";

export class ServiceError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;
  readonly missingEnv?: string[];

  constructor(
    status: number,
    code: string,
    message: string,
    extra?: {
      details?: Record<string, string[]>;
      retryAfterSeconds?: number;
      missingEnv?: string[];
    }
  ) {
    super(message);
    this.name = "ServiceError";
    this.status = status;
    this.code = code;
    this.details = extra?.details;
    this.retryAfterSeconds = extra?.retryAfterSeconds;
    this.missingEnv = extra?.missingEnv;
  }
}

export interface WallRepository {
  ensureProfile(userId: string, displayName?: string | null): Promise<Profile>;
  deleteProfile(userId: string): Promise<void>;

  createWall(
    input: Omit<Wall, "id" | "created_at" | "updated_at">
  ): Promise<Wall>;
  getWallById(wallId: string): Promise<Wall | null>;
  getWallBySlug(slug: string): Promise<Wall | null>;
  listWallsByCreator(creatorId: string): Promise<Wall[]>;
  updateWall(
    wallId: string,
    creatorId: string,
    patch: Partial<Omit<Wall, "id" | "creator_id" | "created_at">>
  ): Promise<Wall | null>;
  deleteWall(wallId: string, creatorId: string): Promise<boolean>;

  createContribution(
    input: Omit<Contribution, "id" | "created_at" | "updated_at">
  ): Promise<Contribution>;
  getContributionById(
    wallId: string,
    contributionId: string
  ): Promise<Contribution | null>;
  listContributionsByWall(
    wallId: string,
    options?: { moderationStatus?: ModerationStatus }
  ): Promise<Contribution[]>;
  listContributionSummariesByWallIds?(
    wallIds: string[]
  ): Promise<
    Array<
      Pick<
        Contribution,
        | "id"
        | "wall_id"
        | "moderation_status"
        | "memory_text"
        | "wish_text"
        | "shared_plan_text"
        | "open_when_prompt"
      >
    >
  >;
  updateContribution(
    wallId: string,
    contributionId: string,
    patch: Partial<Omit<Contribution, "id" | "wall_id" | "created_at">>
  ): Promise<Contribution | null>;
  setNamedContributionsAnonymous(
    wallId: string,
    isAnonymous: boolean
  ): Promise<void>;
  deleteContribution(wallId: string, contributionId: string): Promise<boolean>;

  createMediaRecords(
    records: Array<Omit<ContributionMedia, "id" | "created_at">>
  ): Promise<ContributionMedia[]>;
  listMediaByWall(wallId: string): Promise<ContributionMedia[]>;
  listMediaByContribution(
    wallId: string,
    contributionId: string
  ): Promise<ContributionMedia[]>;
  listOrphanedMedia(olderThanIso: string): Promise<ContributionMedia[]>;
  deleteMediaRecords(ids: string[]): Promise<void>;

  createWallInvite(
    input: Omit<WallInvite, "id" | "created_at">
  ): Promise<WallInvite>;
  getWallInviteByTokenHash(tokenHash: string): Promise<WallInvite | null>;
  listWallInvites(wallId: string): Promise<WallInvite[]>;
  revokeWallInvite(
    wallId: string,
    inviteId: string,
    revokedAtIso: string
  ): Promise<boolean>;
  revokeWallInvitesByRole(
    wallId: string,
    role: InviteRole,
    revokedAtIso: string
  ): Promise<void>;

  createReport(input: Omit<Report, "id" | "created_at">): Promise<Report>;
  listReportsByWall(wallId: string): Promise<Report[]>;
  listReportsByWallIds?(
    wallIds: string[]
  ): Promise<Array<Pick<Report, "id" | "wall_id" | "status">>>;
  updateReportStatus(
    wallId: string,
    reportId: string,
    status: ReportStatus
  ): Promise<Report | null>;
  pruneExpiredRateLimits?(olderThanIso: string): Promise<number>;
}

/**
 * Production PostgreSQL repository backed by Supabase.
 */
export class SupabaseWallRepository implements WallRepository {
  private readonly db: SupabaseClient;

  constructor(supabase: SupabaseClient) {
    this.db = supabase;
  }

  async ensureProfile(
    userId: string,
    displayName?: string | null
  ): Promise<Profile> {
    const existing = await this.db
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (existing.error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to load profile: ${existing.error.message}`
      );
    }

    if (existing.data) {
      return existing.data as Profile;
    }

    const { data, error } = await this.db
      .from("profiles")
      .upsert(
        { id: userId, display_name: displayName ?? null },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error || !data) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to create profile: ${error?.message ?? "Unknown error"}`
      );
    }
    return data as Profile;
  }

  async deleteProfile(userId: string): Promise<void> {
    const { error } = await this.db.from("profiles").delete().eq("id", userId);
    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to delete profile: ${error.message}`
      );
    }
  }

  async createWall(
    input: Omit<Wall, "id" | "created_at" | "updated_at">
  ): Promise<Wall> {
    const { data, error } = await this.db
      .from("walls")
      .insert(input)
      .select("*")
      .single();

    if (error || !data) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to create wall: ${error?.message ?? "Unknown error"}`
      );
    }
    return data as Wall;
  }

  async getWallById(wallId: string): Promise<Wall | null> {
    const { data, error } = await this.db
      .from("walls")
      .select("*")
      .eq("id", wallId)
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to load wall: ${error.message}`
      );
    }
    return (data as Wall | null) ?? null;
  }

  async getWallBySlug(slug: string): Promise<Wall | null> {
    const { data, error } = await this.db
      .from("walls")
      .select("*")
      .eq("random_slug", slug)
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to look up wall: ${error.message}`
      );
    }
    return (data as Wall | null) ?? null;
  }

  async listWallsByCreator(creatorId: string): Promise<Wall[]> {
    const { data, error } = await this.db
      .from("walls")
      .select("*")
      .eq("creator_id", creatorId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to list walls: ${error.message}`
      );
    }
    return (data as Wall[]) ?? [];
  }

  async updateWall(
    wallId: string,
    creatorId: string,
    patch: Partial<Omit<Wall, "id" | "creator_id" | "created_at">>
  ): Promise<Wall | null> {
    const { data, error } = await this.db
      .from("walls")
      .update(patch)
      .eq("id", wallId)
      .eq("creator_id", creatorId)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to update wall: ${error.message}`
      );
    }
    return (data as Wall | null) ?? null;
  }

  async deleteWall(wallId: string, creatorId: string): Promise<boolean> {
    const { data, error } = await this.db
      .from("walls")
      .delete()
      .eq("id", wallId)
      .eq("creator_id", creatorId)
      .select("id");

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to delete wall: ${error.message}`
      );
    }
    return Array.isArray(data) && data.length > 0;
  }

  async createContribution(
    input: Omit<Contribution, "id" | "created_at" | "updated_at">
  ): Promise<Contribution> {
    const { data, error } = await this.db
      .from("contributions")
      .insert(input)
      .select("*")
      .single();

    if (
      error &&
      error.code === "23514" &&
      error.message.includes("contributions_ornament_variant_check") &&
      input.ornament_variant !== "ribbon-gift-box"
    ) {
      // Zero-downtime fallback if live Supabase has not yet applied migration 0007
      const retry = await this.db
        .from("contributions")
        .insert({ ...input, ornament_variant: "ribbon-gift-box" })
        .select("*")
        .single();
      if (!retry.error && retry.data) {
        return retry.data as Contribution;
      }
    }

    if (error || !data) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to save contribution: ${error?.message ?? "Unknown error"}`
      );
    }
    return data as Contribution;
  }

  async getContributionById(
    wallId: string,
    contributionId: string
  ): Promise<Contribution | null> {
    const { data, error } = await this.db
      .from("contributions")
      .select("*")
      .eq("wall_id", wallId)
      .eq("id", contributionId)
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to load contribution: ${error.message}`
      );
    }
    return (data as Contribution | null) ?? null;
  }

  async listContributionsByWall(
    wallId: string,
    options?: { moderationStatus?: ModerationStatus }
  ): Promise<Contribution[]> {
    const pageSize = 1000;
    const allRows: Contribution[] = [];
    let offset = 0;

    while (true) {
      let query = this.db
        .from("contributions")
        .select("*")
        .eq("wall_id", wallId)
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1);

      if (options?.moderationStatus) {
        query = query.eq("moderation_status", options.moderationStatus);
      }

      const { data, error } = await query;
      if (error) {
        throw new ServiceError(
          500,
          "DB_ERROR",
          `Failed to list contributions: ${error.message}`
        );
      }
      const batch = (data as Contribution[]) ?? [];
      allRows.push(...batch);
      if (batch.length < pageSize) {
        break;
      }
      offset += pageSize;
    }

    return allRows;
  }

  async listContributionSummariesByWallIds(
    wallIds: string[]
  ): Promise<
    Array<
      Pick<
        Contribution,
        | "id"
        | "wall_id"
        | "moderation_status"
        | "memory_text"
        | "wish_text"
        | "shared_plan_text"
        | "open_when_prompt"
      >
    >
  > {
    const uniqueIds = Array.from(new Set(wallIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const chunkSize = 200;
    const pageSize = 1000;
    const results: Array<
      Pick<
        Contribution,
        | "id"
        | "wall_id"
        | "moderation_status"
        | "memory_text"
        | "wish_text"
        | "shared_plan_text"
        | "open_when_prompt"
      >
    > = [];

    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
      const idChunk = uniqueIds.slice(i, i + chunkSize);
      let offset = 0;

      while (true) {
        const { data, error } = await this.db
          .from("contributions")
          .select(
            "id, wall_id, moderation_status, memory_text, wish_text, shared_plan_text, open_when_prompt"
          )
          .in("wall_id", idChunk)
          .range(offset, offset + pageSize - 1);

        if (error) {
          throw new ServiceError(
            500,
            "DB_ERROR",
            `Failed to list contribution summaries: ${error.message}`
          );
        }

        const batch =
          (data as Array<
            Pick<
              Contribution,
              | "id"
              | "wall_id"
              | "moderation_status"
              | "memory_text"
              | "wish_text"
              | "shared_plan_text"
              | "open_when_prompt"
            >
          >) ?? [];
        results.push(...batch);
        if (batch.length < pageSize) {
          break;
        }
        offset += pageSize;
      }
    }

    return results;
  }

  async updateContribution(
    wallId: string,
    contributionId: string,
    patch: Partial<Omit<Contribution, "id" | "wall_id" | "created_at">>
  ): Promise<Contribution | null> {
    const { data, error } = await this.db
      .from("contributions")
      .update(patch)
      .eq("wall_id", wallId)
      .eq("id", contributionId)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to update contribution: ${error.message}`
      );
    }
    return (data as Contribution | null) ?? null;
  }

  async setNamedContributionsAnonymous(
    wallId: string,
    isAnonymous: boolean
  ): Promise<void> {
    const { error } = await this.db
      .from("contributions")
      .update({ is_anonymous: isAnonymous })
      .eq("wall_id", wallId)
      .not("display_name", "is", null);

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to update sender name visibility: ${error.message}`
      );
    }
  }

  async deleteContribution(
    wallId: string,
    contributionId: string
  ): Promise<boolean> {
    const { data, error } = await this.db
      .from("contributions")
      .delete()
      .eq("wall_id", wallId)
      .eq("id", contributionId)
      .select("id");

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to delete contribution: ${error.message}`
      );
    }
    return Array.isArray(data) && data.length > 0;
  }

  async createMediaRecords(
    records: Array<Omit<ContributionMedia, "id" | "created_at">>
  ): Promise<ContributionMedia[]> {
    if (records.length === 0) {
      return [];
    }
    const { data, error } = await this.db
      .from("contribution_media")
      .insert(records)
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to record uploaded media: ${error?.message ?? "Unknown error"}`
      );
    }
    return data as ContributionMedia[];
  }

  async listMediaByWall(wallId: string): Promise<ContributionMedia[]> {
    const pageSize = 1000;
    const allRows: ContributionMedia[] = [];
    let offset = 0;

    while (true) {
      const { data, error } = await this.db
        .from("contribution_media")
        .select("*")
        .eq("wall_id", wallId)
        .eq("status", "attached")
        .order("sort_order", { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error) {
        throw new ServiceError(
          500,
          "DB_ERROR",
          `Failed to list wall media: ${error.message}`
        );
      }
      const batch = (data as ContributionMedia[]) ?? [];
      allRows.push(...batch);
      if (batch.length < pageSize) {
        break;
      }
      offset += pageSize;
    }

    return allRows;
  }

  async listMediaByContribution(
    wallId: string,
    contributionId: string
  ): Promise<ContributionMedia[]> {
    const { data, error } = await this.db
      .from("contribution_media")
      .select("*")
      .eq("wall_id", wallId)
      .eq("contribution_id", contributionId)
      .order("sort_order", { ascending: true });

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to list contribution media: ${error.message}`
      );
    }
    return (data as ContributionMedia[]) ?? [];
  }

  async listOrphanedMedia(olderThanIso: string): Promise<ContributionMedia[]> {
    const pageSize = 1000;
    const allRows: ContributionMedia[] = [];
    let offset = 0;

    while (true) {
      const { data, error } = await this.db
        .from("contribution_media")
        .select("*")
        .eq("status", "orphaned")
        .lt("created_at", olderThanIso)
        .order("created_at", { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error) {
        throw new ServiceError(
          500,
          "DB_ERROR",
          `Failed to query orphaned media: ${error.message}`
        );
      }
      const batch = (data as ContributionMedia[]) ?? [];
      allRows.push(...batch);
      if (batch.length < pageSize) {
        break;
      }
      offset += pageSize;
    }

    return allRows;
  }

  async deleteMediaRecords(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await this.db
      .from("contribution_media")
      .delete()
      .in("id", ids);

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to delete media records: ${error.message}`
      );
    }
  }

  async createWallInvite(
    input: Omit<WallInvite, "id" | "created_at">
  ): Promise<WallInvite> {
    const { data, error } = await this.db
      .from("wall_invites")
      .insert(input)
      .select("*")
      .single();

    if (error || !data) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to create invite link: ${error?.message ?? "Unknown error"}`
      );
    }
    return data as WallInvite;
  }

  async getWallInviteByTokenHash(tokenHash: string): Promise<WallInvite | null> {
    const { data, error } = await this.db
      .from("wall_invites")
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to look up invite link: ${error.message}`
      );
    }
    return (data as WallInvite | null) ?? null;
  }

  async listWallInvites(wallId: string): Promise<WallInvite[]> {
    const { data, error } = await this.db
      .from("wall_invites")
      .select("*")
      .eq("wall_id", wallId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to list wall invites: ${error.message}`
      );
    }
    return (data as WallInvite[]) ?? [];
  }

  async revokeWallInvite(
    wallId: string,
    inviteId: string,
    revokedAtIso: string
  ): Promise<boolean> {
    const { data, error } = await this.db
      .from("wall_invites")
      .update({ revoked_at: revokedAtIso })
      .eq("wall_id", wallId)
      .eq("id", inviteId)
      .select("id");

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to revoke invite: ${error.message}`
      );
    }
    return Array.isArray(data) && data.length > 0;
  }

  async revokeWallInvitesByRole(
    wallId: string,
    role: InviteRole,
    revokedAtIso: string
  ): Promise<void> {
    const { error } = await this.db
      .from("wall_invites")
      .update({ revoked_at: revokedAtIso })
      .eq("wall_id", wallId)
      .eq("role", role)
      .is("revoked_at", null);

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to revoke previous invites: ${error.message}`
      );
    }
  }

  async createReport(
    input: Omit<Report, "id" | "created_at">
  ): Promise<Report> {
    const { data, error } = await this.db
      .from("reports")
      .insert(input)
      .select("*")
      .single();

    if (error || !data) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to submit report: ${error?.message ?? "Unknown error"}`
      );
    }
    return data as Report;
  }

  async listReportsByWall(wallId: string): Promise<Report[]> {
    const { data, error } = await this.db
      .from("reports")
      .select("*")
      .eq("wall_id", wallId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to list reports: ${error.message}`
      );
    }
    return (data as Report[]) ?? [];
  }

  async listReportsByWallIds(
    wallIds: string[]
  ): Promise<Array<Pick<Report, "id" | "wall_id" | "status">>> {
    const uniqueIds = Array.from(new Set(wallIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const chunkSize = 200;
    const pageSize = 1000;
    const results: Array<Pick<Report, "id" | "wall_id" | "status">> = [];

    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
      const idChunk = uniqueIds.slice(i, i + chunkSize);
      let offset = 0;

      while (true) {
        const { data, error } = await this.db
          .from("reports")
          .select("id, wall_id, status")
          .in("wall_id", idChunk)
          .range(offset, offset + pageSize - 1);

        if (error) {
          throw new ServiceError(
            500,
            "DB_ERROR",
            `Failed to list wall reports: ${error.message}`
          );
        }

        const batch =
          (data as Array<Pick<Report, "id" | "wall_id" | "status">>) ?? [];
        results.push(...batch);
        if (batch.length < pageSize) {
          break;
        }
        offset += pageSize;
      }
    }

    return results;
  }

  async updateReportStatus(
    wallId: string,
    reportId: string,
    status: ReportStatus
  ): Promise<Report | null> {
    const { data, error } = await this.db
      .from("reports")
      .update({ status })
      .eq("wall_id", wallId)
      .eq("id", reportId)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to update report: ${error.message}`
      );
    }
    return (data as Report | null) ?? null;
  }

  async pruneExpiredRateLimits(olderThanIso: string): Promise<number> {
    const { data, error } = await this.db
      .from("rate_limit_buckets")
      .delete()
      .lt("window_start", olderThanIso)
      .select("key");

    if (error) {
      throw new ServiceError(
        500,
        "DB_ERROR",
        `Failed to prune expired rate-limit buckets: ${error.message}`
      );
    }
    return Array.isArray(data) ? data.length : 0;
  }
}

/**
 * Deterministic in-memory relational repository mirroring PostgreSQL foreign keys and cascades.
 * Used exclusively by automated unit and integration tests.
 */
export class InMemoryWallRepository implements WallRepository {
  readonly profiles = new Map<string, Profile>();
  readonly walls = new Map<string, Wall>();
  readonly contributions = new Map<string, Contribution>();
  readonly media = new Map<string, ContributionMedia>();
  readonly invites = new Map<string, WallInvite>();
  readonly reports = new Map<string, Report>();

  async ensureProfile(
    userId: string,
    displayName?: string | null
  ): Promise<Profile> {
    const existing = this.profiles.get(userId);
    if (existing) return { ...existing };
    const now = new Date().toISOString();
    const profile: Profile = {
      id: userId,
      display_name: displayName ?? null,
      created_at: now,
      updated_at: now,
    };
    this.profiles.set(userId, profile);
    return { ...profile };
  }

  async deleteProfile(userId: string): Promise<void> {
    for (const wall of Array.from(this.walls.values())) {
      if (wall.creator_id === userId) {
        await this.deleteWall(wall.id, userId);
      }
    }
    this.profiles.delete(userId);
  }

  async createWall(
    input: Omit<Wall, "id" | "created_at" | "updated_at">
  ): Promise<Wall> {
    for (const existing of this.walls.values()) {
      if (existing.random_slug === input.random_slug) {
        throw new ServiceError(409, "DUPLICATE_SLUG", "Wall slug already exists.");
      }
    }
    const now = new Date().toISOString();
    const wall: Wall = {
      ...input,
      topper_key: input.topper_key ?? "star",
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    this.walls.set(wall.id, wall);
    return { ...wall };
  }

  async getWallById(wallId: string): Promise<Wall | null> {
    const w = this.walls.get(wallId);
    return w ? { ...w } : null;
  }

  async getWallBySlug(slug: string): Promise<Wall | null> {
    for (const w of this.walls.values()) {
      if (w.random_slug === slug) {
        return { ...w };
      }
    }
    return null;
  }

  async listWallsByCreator(creatorId: string): Promise<Wall[]> {
    return Array.from(this.walls.values())
      .filter((w) => w.creator_id === creatorId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((w) => ({ ...w }));
  }

  async updateWall(
    wallId: string,
    creatorId: string,
    patch: Partial<Omit<Wall, "id" | "creator_id" | "created_at">>
  ): Promise<Wall | null> {
    const existing = this.walls.get(wallId);
    if (!existing || existing.creator_id !== creatorId) {
      return null;
    }
    if (patch.random_slug && patch.random_slug !== existing.random_slug) {
      for (const other of this.walls.values()) {
        if (other.id !== wallId && other.random_slug === patch.random_slug) {
          throw new ServiceError(409, "DUPLICATE_SLUG", "Wall slug already exists.");
        }
      }
    }
    const updated: Wall = {
      ...existing,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    this.walls.set(wallId, updated);
    return { ...updated };
  }

  async deleteWall(wallId: string, creatorId: string): Promise<boolean> {
    const existing = this.walls.get(wallId);
    if (!existing || existing.creator_id !== creatorId) {
      return false;
    }
    this.walls.delete(wallId);
    for (const [id, c] of this.contributions.entries()) {
      if (c.wall_id === wallId) this.contributions.delete(id);
    }
    for (const [id, m] of this.media.entries()) {
      if (m.wall_id === wallId) this.media.delete(id);
    }
    for (const [id, inv] of this.invites.entries()) {
      if (inv.wall_id === wallId) this.invites.delete(id);
    }
    for (const [id, rep] of this.reports.entries()) {
      if (rep.wall_id === wallId) this.reports.delete(id);
    }
    return true;
  }

  async createContribution(
    input: Omit<Contribution, "id" | "created_at" | "updated_at">
  ): Promise<Contribution> {
    if (!this.walls.has(input.wall_id)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }
    const now = new Date().toISOString();
    const record: Contribution = {
      ...input,
      message_font: input.message_font ?? "handwritten",
      paper_style: input.paper_style ?? "cream-lined",
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    this.contributions.set(record.id, record);
    return { ...record };
  }

  async getContributionById(
    wallId: string,
    contributionId: string
  ): Promise<Contribution | null> {
    const c = this.contributions.get(contributionId);
    if (!c || c.wall_id !== wallId) return null;
    return { ...c };
  }

  async listContributionsByWall(
    wallId: string,
    options?: { moderationStatus?: ModerationStatus }
  ): Promise<Contribution[]> {
    return Array.from(this.contributions.values())
      .filter(
        (c) =>
          c.wall_id === wallId &&
          (!options?.moderationStatus ||
            c.moderation_status === options.moderationStatus)
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((c) => ({ ...c }));
  }

  async updateContribution(
    wallId: string,
    contributionId: string,
    patch: Partial<Omit<Contribution, "id" | "wall_id" | "created_at">>
  ): Promise<Contribution | null> {
    const existing = this.contributions.get(contributionId);
    if (!existing || existing.wall_id !== wallId) {
      return null;
    }
    const updated: Contribution = {
      ...existing,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    this.contributions.set(contributionId, updated);
    return { ...updated };
  }

  async setNamedContributionsAnonymous(
    wallId: string,
    isAnonymous: boolean
  ): Promise<void> {
    const nowIso = new Date().toISOString();
    for (const [id, item] of this.contributions.entries()) {
      if (item.wall_id === wallId && item.display_name !== null) {
        this.contributions.set(id, {
          ...item,
          is_anonymous: isAnonymous,
          updated_at: nowIso,
        });
      }
    }
  }

  async deleteContribution(
    wallId: string,
    contributionId: string
  ): Promise<boolean> {
    const existing = this.contributions.get(contributionId);
    if (!existing || existing.wall_id !== wallId) {
      return false;
    }
    this.contributions.delete(contributionId);
    for (const [id, m] of this.media.entries()) {
      if (m.contribution_id === contributionId) this.media.delete(id);
    }
    for (const [id, r] of this.reports.entries()) {
      if (r.contribution_id === contributionId) this.reports.delete(id);
    }
    return true;
  }

  async createMediaRecords(
    records: Array<Omit<ContributionMedia, "id" | "created_at">>
  ): Promise<ContributionMedia[]> {
    const now = new Date().toISOString();
    const created: ContributionMedia[] = [];
    for (const rec of records) {
      const item: ContributionMedia = {
        ...rec,
        id: crypto.randomUUID(),
        created_at: now,
      };
      this.media.set(item.id, item);
      created.push({ ...item });
    }
    return created.sort((a, b) => a.sort_order - b.sort_order);
  }

  async listMediaByWall(wallId: string): Promise<ContributionMedia[]> {
    return Array.from(this.media.values())
      .filter((m) => m.wall_id === wallId && m.status === "attached")
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((m) => ({ ...m }));
  }

  async listMediaByContribution(
    wallId: string,
    contributionId: string
  ): Promise<ContributionMedia[]> {
    return Array.from(this.media.values())
      .filter(
        (m) => m.wall_id === wallId && m.contribution_id === contributionId
      )
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((m) => ({ ...m }));
  }

  async listOrphanedMedia(olderThanIso: string): Promise<ContributionMedia[]> {
    return Array.from(this.media.values())
      .filter((m) => m.status === "orphaned" && m.created_at < olderThanIso)
      .map((m) => ({ ...m }));
  }

  async deleteMediaRecords(ids: string[]): Promise<void> {
    for (const id of ids) {
      this.media.delete(id);
    }
  }

  async createWallInvite(
    input: Omit<WallInvite, "id" | "created_at">
  ): Promise<WallInvite> {
    const invite: WallInvite = {
      ...input,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.invites.set(invite.id, invite);
    return { ...invite };
  }

  async getWallInviteByTokenHash(tokenHash: string): Promise<WallInvite | null> {
    for (const inv of this.invites.values()) {
      if (inv.token_hash === tokenHash) {
        return { ...inv };
      }
    }
    return null;
  }

  async listWallInvites(wallId: string): Promise<WallInvite[]> {
    return Array.from(this.invites.values())
      .filter((i) => i.wall_id === wallId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((i) => ({ ...i }));
  }

  async revokeWallInvite(
    wallId: string,
    inviteId: string,
    revokedAtIso: string
  ): Promise<boolean> {
    const inv = this.invites.get(inviteId);
    if (!inv || inv.wall_id !== wallId) return false;
    inv.revoked_at = revokedAtIso;
    this.invites.set(inviteId, inv);
    return true;
  }

  async revokeWallInvitesByRole(
    wallId: string,
    role: InviteRole,
    revokedAtIso: string
  ): Promise<void> {
    for (const [id, inv] of this.invites.entries()) {
      if (inv.wall_id === wallId && inv.role === role && !inv.revoked_at) {
        this.invites.set(id, { ...inv, revoked_at: revokedAtIso });
      }
    }
  }

  async createReport(
    input: Omit<Report, "id" | "created_at">
  ): Promise<Report> {
    const report: Report = {
      ...input,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    this.reports.set(report.id, report);
    return { ...report };
  }

  async listReportsByWall(wallId: string): Promise<Report[]> {
    return Array.from(this.reports.values())
      .filter((r) => r.wall_id === wallId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((r) => ({ ...r }));
  }

  async updateReportStatus(
    wallId: string,
    reportId: string,
    status: ReportStatus
  ): Promise<Report | null> {
    const rep = this.reports.get(reportId);
    if (!rep || rep.wall_id !== wallId) return null;
    const updated: Report = { ...rep, status };
    this.reports.set(reportId, updated);
    return { ...updated };
  }
}

export function isWallRevealed(wall: Wall, nowMs = Date.now()): boolean {
  if (!wall.reveal_at) {
    return true;
  }
  const revealMs = Date.parse(wall.reveal_at);
  if (!Number.isFinite(revealMs)) {
    return true;
  }
  return nowMs >= revealMs;
}

export function isWallAcceptingContributions(
  wall: Wall,
  nowMs = Date.now()
): boolean {
  if (wall.status !== "active") {
    return false;
  }
  if (wall.submissions_close_at) {
    const closeMs = Date.parse(wall.submissions_close_at);
    if (Number.isFinite(closeMs) && nowMs >= closeMs) {
      return false;
    }
  }
  return true;
}

export function isOpenWhenLocked(
  contribution: Pick<Contribution, "open_when_text" | "open_when_reveal_at">,
  nowMs = Date.now()
): boolean {
  if (!contribution.open_when_text || !contribution.open_when_reveal_at) {
    return false;
  }
  const revealMs = Date.parse(contribution.open_when_reveal_at);
  return Number.isFinite(revealMs) && revealMs > nowMs;
}

export function isScheduledHidden(
  contribution: Pick<Contribution, "scheduled_reveal_at">,
  nowMs = Date.now()
): boolean {
  if (!contribution.scheduled_reveal_at) {
    return false;
  }
  const revealMs = Date.parse(contribution.scheduled_reveal_at);
  return Number.isFinite(revealMs) && revealMs > nowMs;
}

/**
 * Strips all private fields (`creator_id`, `pin_hash`, `pin_salt`) from a Wall record.
 */
export function toPublicWallDTO(wall: Wall, nowMs = Date.now()): PublicWallDTO {
  return {
    id: wall.id,
    recipient_display_name: wall.recipient_display_name,
    title: wall.title,
    relationship_note: wall.relationship_note,
    campaign_year: wall.campaign_year,
    theme_key: wall.theme_key,
    layout_key: wall.layout_key,
    cover_key: wall.cover_key,
    topper_key: wall.topper_key ?? "star",
    prompt_memory: wall.prompt_memory,
    prompt_wish: wall.prompt_wish,
    random_slug: wall.random_slug,
    visibility_mode: wall.visibility_mode,
    approval_mode: wall.approval_mode,
    allow_photos: wall.allow_photos,
    allow_anonymous: wall.allow_anonymous,
    hide_sender_names_from_visitors: Boolean(wall.hide_sender_names_from_visitors),
    has_pin: Boolean(wall.pin_hash && wall.pin_salt),
    reveal_at: wall.reveal_at,
    submissions_close_at: wall.submissions_close_at,
    status: wall.status,
    is_accepting_contributions: isWallAcceptingContributions(wall, nowMs),
    is_revealed: isWallRevealed(wall, nowMs),
    created_at: wall.created_at,
  };
}

export function toWallSummary(
  wall: Wall,
  contributions: Array<Pick<Contribution, "moderation_status">>,
  reports: Array<Pick<Report, "status">>,
  nowMs = Date.now()
): WallSummary {
  let published = 0;
  let pending = 0;
  let hidden = 0;
  for (const c of contributions) {
    if (c.moderation_status === "published") published += 1;
    else if (c.moderation_status === "pending") pending += 1;
    else if (c.moderation_status === "hidden") hidden += 1;
  }

  let openReports = 0;
  for (const r of reports) {
    if (r.status === "open") openReports += 1;
  }

  return {
    id: wall.id,
    recipient_display_name: wall.recipient_display_name,
    title: wall.title,
    relationship_note: wall.relationship_note,
    campaign_year: wall.campaign_year,
    theme_key: wall.theme_key,
    layout_key: wall.layout_key,
    cover_key: wall.cover_key,
    topper_key: wall.topper_key ?? "star",
    prompt_memory: wall.prompt_memory,
    prompt_wish: wall.prompt_wish,
    random_slug: wall.random_slug,
    visibility_mode: wall.visibility_mode,
    approval_mode: wall.approval_mode,
    allow_photos: wall.allow_photos,
    allow_anonymous: wall.allow_anonymous,
    hide_sender_names_from_visitors: Boolean(wall.hide_sender_names_from_visitors),
    has_pin: Boolean(wall.pin_hash && wall.pin_salt),
    reveal_at: wall.reveal_at,
    submissions_close_at: wall.submissions_close_at,
    status: wall.status,
    created_at: wall.created_at,
    updated_at: wall.updated_at,
    published_count: published,
    pending_count: pending,
    hidden_count: hidden,
    open_reports_count: openReports,
    total_count: contributions.length,
    is_revealed: isWallRevealed(wall, nowMs),
    is_accepting_contributions: isWallAcceptingContributions(wall, nowMs),
  };
}

/**
 * Maps a contribution to a guest-safe DTO:
 * - Strips `contributor_profile_id`, `guest_edit_token_hash`, `moderation_status`, `scheduled_reveal_at`.
 * - Suppresses `display_name` when `is_anonymous` is true.
 * - Redacts `open_when_text` to null when `open_when_reveal_at` is in the future.
 */
export function toPublicContributionDTO(
  contribution: Contribution,
  media: PublicMediaDTO[],
  nowMs = Date.now(),
  options?: { isCreator?: boolean }
): PublicContributionDTO {
  const locked = isOpenWhenLocked(contribution, nowMs);
  const preserveNameForCreator = Boolean(options?.isCreator);
  return {
    id: contribution.id,
    wall_id: contribution.wall_id,
    display_name:
      contribution.is_anonymous && !preserveNameForCreator
        ? null
        : contribution.display_name,
    is_anonymous: contribution.is_anonymous,
    contribution_type: contribution.contribution_type,
    memory_text: contribution.memory_text,
    wish_text: contribution.wish_text,
    shared_plan_text: contribution.shared_plan_text,
    open_when_prompt: contribution.open_when_prompt,
    open_when_text: locked ? null : contribution.open_when_text,
    open_when_reveal_at: contribution.open_when_reveal_at,
    is_open_when_locked: locked,
    is_sealed: false,
    memory_month: contribution.memory_month,
    memory_date_label: contribution.memory_date_label,
    ornament_variant: contribution.ornament_variant,
    message_font: contribution.message_font ?? "handwritten",
    paper_style: contribution.paper_style ?? "cream-lined",
    media,
    created_at: contribution.created_at,
  };
}

/**
 * Maps a published contribution on a `gifts_only` wall to a strictly sealed hanging-gift DTO
 * for non-owner visitors:
 * - Preserves only the hanging charm, sender label ("Secret friend" if anonymous/empty),
 *   stationery metadata, date label, and `is_sealed: true`.
 * - Strictly redacts all secret message content, wishes, plans, Open-When fields, and media.
 */
export function toSealedContributionDTO(
  contribution: Contribution
): PublicContributionDTO {
  const safeDisplayName =
    contribution.is_anonymous || !contribution.display_name
      ? "Secret friend"
      : contribution.display_name;

  return {
    id: contribution.id,
    wall_id: contribution.wall_id,
    display_name: safeDisplayName,
    is_anonymous: contribution.is_anonymous,
    contribution_type: contribution.contribution_type,
    memory_text: null,
    wish_text: null,
    shared_plan_text: null,
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: true,
    memory_month: contribution.memory_month,
    memory_date_label: contribution.memory_date_label,
    ornament_variant: contribution.ornament_variant,
    message_font: contribution.message_font ?? "handwritten",
    paper_style: contribution.paper_style ?? "cream-lined",
    media: [],
    created_at: contribution.created_at,
  };
}

export function toCreatorContributionDTO(
  contribution: Contribution,
  media: PublicMediaDTO[],
  nowMs = Date.now()
): CreatorContributionDTO {
  const locked = isOpenWhenLocked(contribution, nowMs);
  return {
    id: contribution.id,
    wall_id: contribution.wall_id,
    // Keep original display_name visible to the creator even when masked as Secret from visitors
    display_name: contribution.display_name,
    is_anonymous: contribution.is_anonymous,
    contribution_type: contribution.contribution_type,
    memory_text: contribution.memory_text,
    wish_text: contribution.wish_text,
    shared_plan_text: contribution.shared_plan_text,
    open_when_prompt: contribution.open_when_prompt,
    open_when_text: contribution.open_when_text,
    open_when_reveal_at: contribution.open_when_reveal_at,
    is_open_when_locked: locked,
    is_sealed: false,
    memory_month: contribution.memory_month,
    memory_date_label: contribution.memory_date_label,
    ornament_variant: contribution.ornament_variant,
    message_font: contribution.message_font ?? "handwritten",
    paper_style: contribution.paper_style ?? "cream-lined",
    media,
    created_at: contribution.created_at,
    moderation_status: contribution.moderation_status,
    scheduled_reveal_at: contribution.scheduled_reveal_at,
    updated_at: contribution.updated_at,
  };
}

export function toWallInviteSummary(
  invite: WallInvite,
  nowMs = Date.now()
): WallInviteSummary {
  const expired =
    invite.expires_at !== null &&
    Number.isFinite(Date.parse(invite.expires_at)) &&
    Date.parse(invite.expires_at) <= nowMs;
  return {
    id: invite.id,
    wall_id: invite.wall_id,
    role: invite.role,
    expires_at: invite.expires_at,
    revoked_at: invite.revoked_at,
    created_at: invite.created_at,
    is_active: invite.revoked_at === null && !expired,
  };
}

function computeContributionCounts(
  contributions: PublicContributionDTO[]
): WallContributionCounts {
  let memories = 0;
  let wishes = 0;
  let plans = 0;
  let openWhen = 0;
  let photos = 0;

  for (const c of contributions) {
    if (c.memory_text) memories += 1;
    if (c.wish_text) wishes += 1;
    if (c.shared_plan_text) plans += 1;
    if (c.open_when_prompt || c.open_when_text) openWhen += 1;
    photos += c.media.length;
  }

  return {
    total: contributions.length,
    memories,
    wishes,
    plans,
    openWhen,
    photos,
  };
}

export interface UploadedFileInput {
  buffer: Buffer;
  declaredMime?: string | null;
  filename?: string | null;
  altText?: string | null;
}

export interface WallServiceDependencies {
  repository: WallRepository;
  storage: MediaStorageAdapter;
  rateLimitStore?: RateLimitStore;
  deleteAuthUser?: (userId: string) => Promise<void>;
}

const PIN_RATE_LIMIT_MAX = 5;
const PIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const CONTRIBUTION_RATE_LIMIT_MAX = 12;
const CONTRIBUTION_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const REPORT_RATE_LIMIT_MAX = 10;
const REPORT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export class WallService {
  readonly repository: WallRepository;
  readonly storage: MediaStorageAdapter;
  readonly rateLimitStore: RateLimitStore;
  private readonly deleteAuthUserFn?: (userId: string) => Promise<void>;

  constructor(deps: WallServiceDependencies) {
    this.repository = deps.repository;
    this.storage = deps.storage;
    this.rateLimitStore = deps.rateLimitStore ?? defaultInMemoryRateLimitStore;
    this.deleteAuthUserFn = deps.deleteAuthUser;
  }

  // ==========================================================================
  // Creator-authenticated operations
  // ==========================================================================

  private async requireOwnedWall(
    creatorId: string,
    wallId: string
  ): Promise<Wall> {
    if (!creatorId) {
      throw new ServiceError(
        401,
        "UNAUTHORIZED",
        "Sign in to manage your memory walls."
      );
    }

    const wall = await this.repository.getWallById(wallId);
    if (!wall) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }
    if (wall.creator_id !== creatorId) {
      throw new ServiceError(
        403,
        "FORBIDDEN",
        "You do not have permission to access this wall."
      );
    }
    return wall;
  }

  async listCreatorWalls(
    creatorId: string,
    nowMs = Date.now()
  ): Promise<WallSummary[]> {
    if (!creatorId) {
      throw new ServiceError(
        401,
        "UNAUTHORIZED",
        "Sign in to view your memory walls."
      );
    }
    const walls = await this.repository.listWallsByCreator(creatorId);
    if (walls.length === 0) {
      return [];
    }

    const wallIds = walls.map((w) => w.id);
    if (
      this.repository.listContributionSummariesByWallIds &&
      this.repository.listReportsByWallIds
    ) {
      const [allContributions, allReports] = await Promise.all([
        this.repository.listContributionSummariesByWallIds(wallIds),
        this.repository.listReportsByWallIds(wallIds),
      ]);

      const contribByWall = new Map<
        string,
        Array<Pick<Contribution, "moderation_status">>
      >();
      for (const c of allContributions) {
        const list = contribByWall.get(c.wall_id) ?? [];
        list.push(c);
        contribByWall.set(c.wall_id, list);
      }

      const reportsByWall = new Map<string, Array<Pick<Report, "status">>>();
      for (const r of allReports) {
        const list = reportsByWall.get(r.wall_id) ?? [];
        list.push(r);
        reportsByWall.set(r.wall_id, list);
      }

      return walls.map((wall) =>
        toWallSummary(
          wall,
          contribByWall.get(wall.id) ?? [],
          reportsByWall.get(wall.id) ?? [],
          nowMs
        )
      );
    }

    const summaries = await Promise.all(
      walls.map(async (wall) => {
        const [contributions, reports] = await Promise.all([
          this.repository.listContributionsByWall(wall.id),
          this.repository.listReportsByWall(wall.id),
        ]);
        return toWallSummary(wall, contributions, reports, nowMs);
      })
    );
    return summaries;
  }

  async createWalls(
    creatorId: string,
    inputs: CreateWallInput[],
    options?: { creatorDisplayName?: string | null; nowMs?: number }
  ): Promise<WallSummary[]> {
    if (!creatorId) {
      throw new ServiceError(
        401,
        "UNAUTHORIZED",
        "Sign in to create a memory wall."
      );
    }

    if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 3) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Provide between 1 and 3 walls to create."
      );
    }

    const validatedInputs = inputs.map((item) => {
      const parsed = createWallSchema.safeParse(item);
      if (!parsed.success) {
        throw new ServiceError(
          400,
          "VALIDATION_ERROR",
          "Please check your wall details and try again.",
          { details: formatZodErrors(parsed.error) }
        );
      }
      return parsed.data;
    });

    await this.repository.ensureProfile(creatorId, options?.creatorDisplayName);

    const nowMs = options?.nowMs ?? Date.now();
    const createdSummaries: WallSummary[] = [];

    for (const input of validatedInputs) {
      const hashedPin = input.pin ? hashPin(input.pin) : null;
      const wall = await this.repository.createWall({
        creator_id: creatorId,
        recipient_display_name: input.recipient_display_name,
        title:
          input.title ??
          `Moments from ${input.campaign_year ?? MEMORY_YEAR} for ${input.recipient_display_name}`,
        relationship_note: input.relationship_note ?? null,
        campaign_year: input.campaign_year ?? MEMORY_YEAR,
        theme_key: input.theme_key,
        layout_key: input.layout_key,
        cover_key: input.cover_key,
        topper_key: input.topper_key,
        prompt_memory: input.prompt_memory ?? DEFAULT_MEMORY_PROMPT,
        prompt_wish: input.prompt_wish ?? DEFAULT_WISH_PROMPT,
        random_slug: generateRandomSlug(),
        visibility_mode: input.visibility_mode,
        approval_mode: input.approval_mode,
        allow_photos: input.allow_photos,
        allow_anonymous: input.allow_anonymous,
        ...(input.hide_sender_names_from_visitors
          ? { hide_sender_names_from_visitors: true }
          : {}),
        pin_hash: hashedPin?.hash ?? null,
        pin_salt: hashedPin?.salt ?? null,
        reveal_at: input.reveal_at ?? null,
        submissions_close_at: input.submissions_close_at ?? null,
        status: "active",
      });

      createdSummaries.push(toWallSummary(wall, [], [], nowMs));
    }

    return createdSummaries;
  }

  async getCreatorWall(
    creatorId: string,
    wallId: string,
    nowMs = Date.now()
  ): Promise<{ wall: WallSummary; invites: WallInviteSummary[] }> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const [contributions, reports, invites] = await Promise.all([
      this.repository.listContributionsByWall(wall.id),
      this.repository.listReportsByWall(wall.id),
      this.repository.listWallInvites(wall.id),
    ]);

    return {
      wall: toWallSummary(wall, contributions, reports, nowMs),
      invites: invites.map((inv) => toWallInviteSummary(inv, nowMs)),
    };
  }

  async updateWall(
    creatorId: string,
    wallId: string,
    rawInput: UpdateWallInput,
    nowMs = Date.now()
  ): Promise<WallSummary> {
    const existing = await this.requireOwnedWall(creatorId, wallId);

    const parsed = updateWallSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Please check your wall settings and try again.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    const input = parsed.data;
    const patch: Partial<Omit<Wall, "id" | "creator_id" | "created_at">> = {};
    const effectiveRecipientName =
      input.recipient_display_name ?? existing.recipient_display_name;

    if (input.recipient_display_name !== undefined) {
      patch.recipient_display_name = input.recipient_display_name;
    }
    if (input.title !== undefined) {
      patch.title =
        input.title ??
        `Moments from ${existing.campaign_year} for ${effectiveRecipientName}`;
    }
    if (input.relationship_note !== undefined) {
      patch.relationship_note = input.relationship_note;
    }
    if (input.theme_key !== undefined) {
      patch.theme_key = input.theme_key;
    }
    if (input.layout_key !== undefined) {
      patch.layout_key = input.layout_key;
    }
    if (input.cover_key !== undefined) {
      patch.cover_key = input.cover_key;
    }
    if (input.topper_key !== undefined) {
      patch.topper_key = input.topper_key;
    }
    if (input.prompt_memory !== undefined) {
      patch.prompt_memory = input.prompt_memory ?? DEFAULT_MEMORY_PROMPT;
    }
    if (input.prompt_wish !== undefined) {
      patch.prompt_wish = input.prompt_wish ?? DEFAULT_WISH_PROMPT;
    }
    if (input.visibility_mode !== undefined) {
      patch.visibility_mode = input.visibility_mode;
    }
    if (input.approval_mode !== undefined) {
      patch.approval_mode = input.approval_mode;
    }
    if (input.allow_photos !== undefined) {
      patch.allow_photos = input.allow_photos;
    }
    if (input.allow_anonymous !== undefined) {
      patch.allow_anonymous = input.allow_anonymous;
    }
    if (input.hide_sender_names_from_visitors !== undefined) {
      patch.hide_sender_names_from_visitors = input.hide_sender_names_from_visitors;
    }
    if (input.reveal_at !== undefined) {
      patch.reveal_at = input.reveal_at;
    }
    if (input.submissions_close_at !== undefined) {
      patch.submissions_close_at = input.submissions_close_at;
    }
    if (input.status !== undefined) {
      patch.status = input.status;
    }

    if (input.clear_pin) {
      patch.pin_hash = null;
      patch.pin_salt = null;
    } else if (input.pin !== undefined) {
      if (input.pin === null) {
        patch.pin_hash = null;
        patch.pin_salt = null;
      } else {
        const hashed = hashPin(input.pin);
        patch.pin_hash = hashed.hash;
        patch.pin_salt = hashed.salt;
      }
    }

    if (input.regenerate_slug) {
      patch.random_slug = generateRandomSlug();
    }

    const updated = await this.repository.updateWall(
      existing.id,
      creatorId,
      patch
    );
    if (!updated) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    if (input.hide_sender_names_from_visitors !== undefined) {
      await this.repository.setNamedContributionsAnonymous(
        updated.id,
        Boolean(input.hide_sender_names_from_visitors)
      );
    }

    if (input.regenerate_slug) {
      await this.repository.revokeWallInvitesByRole(
        existing.id,
        "contributor",
        new Date(nowMs).toISOString()
      );
    }

    const [contributions, reports] = await Promise.all([
      this.repository.listContributionsByWall(updated.id),
      this.repository.listReportsByWall(updated.id),
    ]);

    return toWallSummary(updated, contributions, reports, nowMs);
  }

  async deleteWall(
    creatorId: string,
    wallId: string
  ): Promise<{ deletedWallId: string; deletedMediaPaths: string[] }> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const mediaRows = await this.repository.listMediaByWall(wall.id);
    const pathsToDelete = mediaRows.flatMap((m) => [
      m.storage_path,
      m.thumb_storage_path,
    ]);

    if (pathsToDelete.length > 0) {
      const storageResult = await this.storage.deleteObjects(pathsToDelete);
      if (storageResult.failed.length > 0) {
        throw new ServiceError(
          500,
          "STORAGE_DELETE_FAILED",
          "Could not delete all wall photos from storage. Please try again."
        );
      }
    }

    const deleted = await this.repository.deleteWall(wall.id, creatorId);
    if (!deleted) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    return {
      deletedWallId: wall.id,
      deletedMediaPaths: pathsToDelete,
    };
  }

  async createWallInvite(
    creatorId: string,
    wallId: string,
    rawInput?: {
      role?: InviteRole;
      expires_at?: string | null;
      revoke_existing?: boolean;
    },
    nowMs = Date.now()
  ): Promise<{ invite: WallInviteSummary; token: string }> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const parsed = createInviteSchema.safeParse(rawInput ?? {});
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Invalid invite configuration.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    if (parsed.data.revoke_existing) {
      await this.repository.revokeWallInvitesByRole(
        wall.id,
        parsed.data.role,
        new Date(nowMs).toISOString()
      );
    }

    const token = generateInviteToken();
    const invite = await this.repository.createWallInvite({
      wall_id: wall.id,
      token_hash: hashToken(token),
      role: parsed.data.role,
      expires_at: parsed.data.expires_at ?? null,
      revoked_at: null,
    });

    return {
      invite: toWallInviteSummary(invite, nowMs),
      token,
    };
  }

  async revokeWallInvite(
    creatorId: string,
    wallId: string,
    inviteId: string,
    nowMs = Date.now()
  ): Promise<void> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const revoked = await this.repository.revokeWallInvite(
      wall.id,
      inviteId,
      new Date(nowMs).toISOString()
    );
    if (!revoked) {
      throw new ServiceError(404, "NOT_FOUND", "Invite link not found.");
    }
  }

  async listCreatorContributions(
    creatorId: string,
    wallId: string,
    nowMs = Date.now()
  ): Promise<CreatorContributionDTO[]> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const [contributions, mediaRows] = await Promise.all([
      this.repository.listContributionsByWall(wall.id),
      this.repository.listMediaByWall(wall.id),
    ]);

    const visibleIds = new Set(contributions.map((c) => c.id));
    const scopedMediaRows = mediaRows.filter((m) =>
      visibleIds.has(m.contribution_id)
    );
    const signedMediaByContribution = await this.signMediaByContribution(
      scopedMediaRows
    );

    return contributions.map((c) =>
      toCreatorContributionDTO(
        c,
        signedMediaByContribution.get(c.id) ?? [],
        nowMs
      )
    );
  }

  async moderateContribution(
    creatorId: string,
    wallId: string,
    contributionId: string,
    rawPatch: {
      moderation_status?: ModerationStatus;
      open_when_reveal_at?: string | null;
      scheduled_reveal_at?: string | null;
      is_anonymous?: boolean;
    },
    nowMs = Date.now()
  ): Promise<CreatorContributionDTO> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const parsed = updateContributionModerationSchema.safeParse(rawPatch);
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Invalid moderation update.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    const patch: Partial<
      Omit<Contribution, "id" | "wall_id" | "created_at">
    > = {};
    if (parsed.data.moderation_status !== undefined) {
      patch.moderation_status = parsed.data.moderation_status;
    }
    if (parsed.data.open_when_reveal_at !== undefined) {
      patch.open_when_reveal_at = parsed.data.open_when_reveal_at;
    }
    if (parsed.data.scheduled_reveal_at !== undefined) {
      patch.scheduled_reveal_at = parsed.data.scheduled_reveal_at;
    }
    if (parsed.data.is_anonymous !== undefined) {
      patch.is_anonymous = parsed.data.is_anonymous;
    }

    const updated = await this.repository.updateContribution(
      wall.id,
      contributionId,
      patch
    );
    if (!updated) {
      throw new ServiceError(404, "NOT_FOUND", "Contribution not found.");
    }

    const mediaRows = await this.repository.listMediaByContribution(
      wall.id,
      updated.id
    );
    const signedMedia = await this.signMediaList(mediaRows);
    return toCreatorContributionDTO(updated, signedMedia, nowMs);
  }

  async deleteContribution(
    creatorId: string,
    wallId: string,
    contributionId: string
  ): Promise<{ deletedContributionId: string; deletedMediaPaths: string[] }> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const existing = await this.repository.getContributionById(
      wall.id,
      contributionId
    );
    if (!existing) {
      throw new ServiceError(404, "NOT_FOUND", "Contribution not found.");
    }

    const mediaRows = await this.repository.listMediaByContribution(
      wall.id,
      contributionId
    );
    const pathsToDelete = mediaRows.flatMap((m) => [
      m.storage_path,
      m.thumb_storage_path,
    ]);

    if (pathsToDelete.length > 0) {
      const storageResult = await this.storage.deleteObjects(pathsToDelete);
      if (storageResult.failed.length > 0) {
        throw new ServiceError(
          500,
          "STORAGE_DELETE_FAILED",
          "Could not delete contribution photos from storage. Please try again."
        );
      }
    }

    const deleted = await this.repository.deleteContribution(
      wall.id,
      contributionId
    );
    if (!deleted) {
      throw new ServiceError(404, "NOT_FOUND", "Contribution not found.");
    }

    return {
      deletedContributionId: contributionId,
      deletedMediaPaths: pathsToDelete,
    };
  }

  async listReports(
    creatorId: string,
    wallId: string
  ): Promise<ReportWithContribution[]> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const [reports, contributions] = await Promise.all([
      this.repository.listReportsByWall(wall.id),
      this.repository.listContributionsByWall(wall.id),
    ]);

    const byId = new Map<string, Contribution>();
    for (const c of contributions) {
      byId.set(c.id, c);
    }

    return reports.map((report) => {
      const c = byId.get(report.contribution_id);
      const excerptSource =
        c?.memory_text ?? c?.wish_text ?? c?.shared_plan_text ?? c?.open_when_prompt ?? null;
      const excerpt =
        excerptSource && excerptSource.length > 140
          ? `${excerptSource.slice(0, 137)}...`
          : excerptSource;
      return {
        ...report,
        contribution_excerpt: excerpt,
        contribution_display_name: c
          ? c.is_anonymous
            ? "Anonymous"
            : c.display_name
          : null,
        contribution_status: c?.moderation_status ?? null,
      };
    });
  }

  async updateReportStatus(
    creatorId: string,
    wallId: string,
    reportId: string,
    rawInput: { status: ReportStatus }
  ): Promise<Report> {
    const wall = await this.requireOwnedWall(creatorId, wallId);
    const parsed = updateReportStatusSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Invalid report status.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    const updated = await this.repository.updateReportStatus(
      wall.id,
      reportId,
      parsed.data.status
    );
    if (!updated) {
      throw new ServiceError(404, "NOT_FOUND", "Report not found.");
    }
    return updated;
  }

  async deleteCreatorAccount(
    creatorId: string
  ): Promise<{ deletedWallIds: string[]; deletedMediaPaths: string[] }> {
    if (!creatorId) {
      throw new ServiceError(
        401,
        "UNAUTHORIZED",
        "Sign in to delete your account."
      );
    }

    const ownedWalls = await this.repository.listWallsByCreator(creatorId);
    const deletedWallIds: string[] = [];
    const deletedMediaPaths: string[] = [];

    for (const wall of ownedWalls) {
      const result = await this.deleteWall(creatorId, wall.id);
      deletedWallIds.push(result.deletedWallId);
      deletedMediaPaths.push(...result.deletedMediaPaths);
    }

    await this.repository.deleteProfile(creatorId);

    if (this.deleteAuthUserFn) {
      await this.deleteAuthUserFn(creatorId);
    }

    return {
      deletedWallIds,
      deletedMediaPaths,
    };
  }

  // ==========================================================================
  // Guest & recipient access operations
  // ==========================================================================

  private hasValidPinAccess(
    wall: Wall,
    viewerUserId: string | null | undefined,
    pinCookieValue: string | null | undefined,
    nowMs: number
  ): boolean {
    if (!wall.pin_hash || !wall.pin_salt) {
      return true;
    }
    if (viewerUserId && wall.creator_id === viewerUserId) {
      return true;
    }
    const fingerprint = getPinFingerprint(wall.pin_hash);
    return verifyPinUnlockCookie(
      pinCookieValue,
      wall.random_slug,
      fingerprint,
      { nowMs }
    );
  }

  private async validateRevealInvite(
    token: string,
    nowMs: number
  ): Promise<{ invite: WallInvite; wall: Wall }> {
    const trimmed = token.trim();
    if (!trimmed || trimmed.length < 16) {
      throw new ServiceError(404, "NOT_FOUND", "Reveal link not found.");
    }

    const invite = await this.repository.getWallInviteByTokenHash(
      hashToken(trimmed)
    );
    if (!invite || invite.role !== "recipient_reveal") {
      throw new ServiceError(404, "NOT_FOUND", "Reveal link not found.");
    }
    if (invite.revoked_at) {
      throw new ServiceError(
        404,
        "INVITE_REVOKED",
        "This reveal link has been revoked."
      );
    }
    if (
      invite.expires_at &&
      Number.isFinite(Date.parse(invite.expires_at)) &&
      Date.parse(invite.expires_at) <= nowMs
    ) {
      throw new ServiceError(
        404,
        "INVITE_EXPIRED",
        "This reveal link has expired."
      );
    }

    const wall = await this.repository.getWallById(invite.wall_id);
    if (!wall) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    return { invite, wall };
  }

  async getGuestWallByRevealToken(
    token: string,
    options?: {
      viewerUserId?: string | null;
      pinCookieValue?: string | null;
      getPinCookieValue?: (wallSlug: string) => string | undefined;
      nowMs?: number;
    }
  ): Promise<WallAccessResponse> {
    const nowMs = options?.nowMs ?? Date.now();
    const { wall } = await this.validateRevealInvite(token, nowMs);
    const pinCookieValue =
      options?.pinCookieValue ??
      options?.getPinCookieValue?.(wall.random_slug) ??
      null;
    return this.buildGuestWallResponse(wall, {
      viewerUserId: options?.viewerUserId,
      pinCookieValue,
      isRecipientRevealView: true,
      includeUnpublishedForCreator: false,
      nowMs,
    });
  }

  async getGuestWallBySlug(
    slug: string,
    options?: {
      viewerUserId?: string | null;
      pinCookieValue?: string | null;
      revealToken?: string | null;
      includeUnpublishedForCreator?: boolean;
      nowMs?: number;
    }
  ): Promise<WallAccessResponse> {
    const nowMs = options?.nowMs ?? Date.now();
    const trimmedSlug = slug.trim();
    if (!trimmedSlug || trimmedSlug.length < 16 || trimmedSlug.length > 128) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const wall = await this.repository.getWallBySlug(trimmedSlug);
    if (!wall) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    let isRecipientRevealView = false;
    if (options?.revealToken) {
      const { wall: inviteWall } = await this.validateRevealInvite(
        options.revealToken,
        nowMs
      );
      if (inviteWall.id !== wall.id) {
        throw new ServiceError(
          404,
          "NOT_FOUND",
          "Reveal link does not match this wall."
        );
      }
      isRecipientRevealView = true;
    }

    return this.buildGuestWallResponse(wall, {
      viewerUserId: options?.viewerUserId,
      pinCookieValue: options?.pinCookieValue,
      isRecipientRevealView,
      includeUnpublishedForCreator: options?.includeUnpublishedForCreator,
      nowMs,
    });
  }

  private async buildGuestWallResponse(
    wall: Wall,
    options: {
      viewerUserId?: string | null;
      pinCookieValue?: string | null;
      isRecipientRevealView: boolean;
      includeUnpublishedForCreator?: boolean;
      nowMs: number;
    }
  ): Promise<WallAccessResponse> {
    const { nowMs, isRecipientRevealView } = options;
    const isCreator = Boolean(
      options.viewerUserId && wall.creator_id === options.viewerUserId
    );
    const publicWall = toPublicWallDTO(wall, nowMs);
    const revealed = isWallRevealed(wall, nowMs);

    if (wall.status === "archived" && !isCreator) {
      return {
        access: "closed",
        requiresPin: false,
        isCreator: false,
        isRecipientRevealView,
        isRevealed: revealed,
        revealAt: wall.reveal_at,
        wall: publicWall,
        contributions: [],
        message: "This memory wall has been archived by its creator.",
      };
    }

    const hasPinAccess = this.hasValidPinAccess(
      wall,
      options.viewerUserId,
      options.pinCookieValue,
      nowMs
    );

    // Enforce surprise reveal timing BEFORE leaking any contribution data.
    if (!revealed && !isCreator) {
      return {
        access: "unrevealed",
        requiresPin: !hasPinAccess,
        isCreator: false,
        isRecipientRevealView,
        isRevealed: false,
        revealAt: wall.reveal_at,
        wall: publicWall,
        contributions: [],
        message:
          "This surprise memory wall is waiting for its scheduled reveal time.",
      };
    }

    // Enforce creator_only visibility (guests cannot read contributions).
    if (
      wall.visibility_mode === "creator_only" &&
      !isCreator &&
      !isRecipientRevealView
    ) {
      return {
        access: "creator_only",
        requiresPin: !hasPinAccess,
        isCreator: false,
        isRecipientRevealView: false,
        isRevealed: revealed,
        revealAt: wall.reveal_at,
        wall: publicWall,
        contributions: [],
        message:
          "Notes on this wall are visible only to the wall creator. Contributors can still add a note if submissions are open.",
      };
    }

    // Enforce PIN gate before loading or returning contributions.
    if (!hasPinAccess) {
      return {
        access: "requires_pin",
        requiresPin: true,
        isCreator,
        isRecipientRevealView,
        isRevealed: revealed,
        revealAt: wall.reveal_at,
        wall: publicWall,
        contributions: [],
        message: "Enter the wall PIN to view this memory wall.",
      };
    }

    // Load contributions strictly scoped to wall.id
    const includeUnpublished = Boolean(
      isCreator && options.includeUnpublishedForCreator
    );
    const rawContributions = includeUnpublished
      ? await this.repository.listContributionsByWall(wall.id)
      : await this.repository.listContributionsByWall(wall.id, {
          moderationStatus: "published",
        });

    // Enforce moderation_status & scheduled_reveal_at filtering defensively in service layer too.
    const visibleContributions = includeUnpublished
      ? rawContributions.filter((c) => c.moderation_status !== "removed")
      : rawContributions.filter(
          (c) =>
            c.moderation_status === "published" &&
            !isScheduledHidden(c, nowMs)
        );

    // Server-side redaction for `gifts_only` walls:
    // Only the wall creator or a viewer holding a valid, unlocked recipient reveal link
    // may read message contents or receive signed photo URLs. All other visitors receive
    // strictly sealed hanging gifts (`is_sealed: true`, zero secret text, zero media URLs).
    const isSealedGiftsView =
      wall.visibility_mode === "gifts_only" &&
      !isCreator &&
      !(isRecipientRevealView && revealed);

    let contributionDtos: PublicContributionDTO[];
    if (isSealedGiftsView) {
      contributionDtos = visibleContributions.map((c) =>
        toSealedContributionDTO(c)
      );
    } else {
      const visibleIds = new Set(visibleContributions.map((c) => c.id));
      const allMediaRows =
        visibleContributions.length > 0
          ? await this.repository.listMediaByWall(wall.id)
          : [];
      const mediaRows = allMediaRows.filter((m) =>
        visibleIds.has(m.contribution_id)
      );
      const signedMediaMap = await this.signMediaByContribution(mediaRows);

      contributionDtos = visibleContributions.map((c) =>
        toPublicContributionDTO(c, signedMediaMap.get(c.id) ?? [], nowMs, {
          isCreator,
        })
      );
    }

    // Per-gift sender-name masking:
    // Each contribution's `is_anonymous` flag is the single source of truth so that even when
    // the creator enabled the wall-wide "Hide sender names" switch, they can still tap
    // "Show name" on any individual gift to reveal just that person on the tree/wall/house
    // while everyone else remains labeled "Secret".

    return {
      access: "ok",
      requiresPin: false,
      isCreator,
      isRecipientRevealView,
      isRevealed: revealed,
      revealAt: wall.reveal_at,
      wall: publicWall,
      contributions: contributionDtos,
      counts: computeContributionCounts(contributionDtos),
    };
  }

  async verifyWallPin(
    slug: string,
    rawPin: string,
    options: { clientIp: string; nowMs?: number }
  ): Promise<{ cookie: PinUnlockCookieDescriptor }> {
    const nowMs = options.nowMs ?? Date.now();
    const parsed = verifyPinSchema.safeParse({ pin: rawPin });
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Please enter the wall PIN.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    const trimmedSlug = slug.trim();
    const rateKey = `pin:${trimmedSlug}:${options.clientIp}`;
    const rate = await checkRateLimit(
      rateKey,
      PIN_RATE_LIMIT_MAX,
      PIN_RATE_LIMIT_WINDOW_MS,
      { store: this.rateLimitStore, nowMs }
    );
    if (!rate.allowed) {
      throw new ServiceError(
        429,
        "RATE_LIMITED",
        `Too many PIN attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
        { retryAfterSeconds: rate.retryAfterSeconds }
      );
    }

    const wall = trimmedSlug
      ? await this.repository.getWallBySlug(trimmedSlug)
      : null;
    if (!wall) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    if (!wall.pin_hash || !wall.pin_salt) {
      throw new ServiceError(
        400,
        "PIN_NOT_ENABLED",
        "This wall is not PIN-protected."
      );
    }

    const matched = verifyPin(parsed.data.pin, wall.pin_hash, wall.pin_salt);
    if (!matched) {
      throw new ServiceError(
        401,
        "INVALID_PIN",
        "That PIN does not match. Please double-check and try again."
      );
    }

    const cookie = createPinUnlockCookie(
      wall.random_slug,
      getPinFingerprint(wall.pin_hash),
      { nowMs }
    );
    return { cookie };
  }

  async submitGuestContribution(
    slug: string,
    rawInput: GuestContributionInput,
    options: {
      files?: UploadedFileInput[];
      viewerUserId?: string | null;
      pinCookieValue?: string | null;
      clientIp: string;
      nowMs?: number;
    }
  ): Promise<SubmitContributionResponse> {
    const nowMs = options.nowMs ?? Date.now();
    const wall = await this.repository.getWallBySlug(slug.trim());
    if (!wall) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    // 1. Check wall open status and close timestamp
    if (!isWallAcceptingContributions(wall, nowMs)) {
      throw new ServiceError(
        403,
        "WALL_CLOSED",
        "This memory wall is no longer accepting new contributions."
      );
    }

    // 2. Check PIN unlock if PIN is enabled
    if (
      !this.hasValidPinAccess(
        wall,
        options.viewerUserId,
        options.pinCookieValue,
        nowMs
      )
    ) {
      throw new ServiceError(
        401,
        "PIN_REQUIRED",
        "Enter the wall PIN before adding a note."
      );
    }

    // 3. Rate limit per wall + client IP
    const rate = await checkRateLimit(
      `contrib:${wall.id}:${options.clientIp}`,
      CONTRIBUTION_RATE_LIMIT_MAX,
      CONTRIBUTION_RATE_LIMIT_WINDOW_MS,
      { store: this.rateLimitStore, nowMs }
    );
    if (!rate.allowed) {
      throw new ServiceError(
        429,
        "RATE_LIMITED",
        `You have posted several notes recently. Please try again in ${rate.retryAfterSeconds} seconds.`,
        { retryAfterSeconds: rate.retryAfterSeconds }
      );
    }

    // 4. Validate and sanitize text fields
    const parsed = guestContributionSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Please check your contribution fields and try again.",
        { details: formatZodErrors(parsed.error) }
      );
    }
    const data = parsed.data;

    // 5. Enforce allow_anonymous wall setting strictly server-side
    if (!wall.allow_anonymous) {
      if (data.is_anonymous || !data.display_name) {
        throw new ServiceError(
          400,
          "ANONYMOUS_DISABLED",
          "This wall requires your name on each contribution. Anonymous posting is turned off."
        );
      }
    }

    // 6. Enforce allow_photos wall setting and image count/content validation
    const files = options.files ?? [];
    if (!wall.allow_photos && files.length > 0) {
      throw new ServiceError(
        400,
        "PHOTOS_DISABLED",
        "Photo uploads are turned off for this wall."
      );
    }

    try {
      validateImageBatchCount(files.length);
    } catch (err) {
      if (err instanceof ImageValidationError) {
        throw new ServiceError(400, err.code, err.message);
      }
      throw err;
    }

    const processedFiles: Array<{
      processed: ProcessedImage;
      altText: string;
    }> = [];

    for (const file of files) {
      try {
        const processed = await processUploadedImage({
          buffer: file.buffer,
          declaredMime: file.declaredMime,
          filename: file.filename,
        });
        const altText = photoAltTextSchema.parse(file.altText);
        processedFiles.push({ processed, altText });
      } catch (err) {
        if (err instanceof ImageValidationError) {
          throw new ServiceError(400, err.code, err.message);
        }
        throw new ServiceError(
          400,
          "IMAGE_PROCESSING_ERROR",
          "Could not process one of the uploaded photos."
        );
      }
    }

    // 7. Create contribution row scoped strictly to server-verified wall.id
    const moderationStatus: "published" | "pending" =
      wall.approval_mode === "creator_approval" ? "pending" : "published";

    const contribution = await this.repository.createContribution({
      wall_id: wall.id,
      contributor_profile_id: options.viewerUserId ?? null,
      display_name: data.is_anonymous ? null : data.display_name,
      is_anonymous:
        data.is_anonymous || Boolean(wall.hide_sender_names_from_visitors),
      contribution_type: data.contribution_type,
      memory_text: data.memory_text,
      wish_text: data.wish_text,
      shared_plan_text: data.shared_plan_text,
      open_when_prompt: data.open_when_prompt,
      open_when_text: data.open_when_text,
      open_when_reveal_at: data.open_when_reveal_at,
      memory_month: data.memory_month,
      memory_date_label: data.memory_date_label,
      ornament_variant: data.ornament_variant,
      message_font: data.message_font,
      paper_style: data.paper_style,
      moderation_status: moderationStatus,
      scheduled_reveal_at: null,
      guest_edit_token_hash: null,
    });

    // 8. Upload sanitized images and insert media records with full rollback on any error
    const uploadedPaths: string[] = [];
    let createdMedia: ContributionMedia[] = [];

    try {
      const mediaInputs: Array<Omit<ContributionMedia, "id" | "created_at">> =
        [];

      for (let idx = 0; idx < processedFiles.length; idx += 1) {
        const { processed, altText } = processedFiles[idx];
        const { displayPath, thumbPath } = buildMediaStoragePaths(
          wall.id,
          contribution.id,
          processed.extension
        );

        await this.storage.uploadPair({
          displayPath,
          thumbPath,
          displayBuffer: processed.displayBuffer,
          thumbBuffer: processed.thumbBuffer,
          mimeType: processed.mimeType,
        });

        uploadedPaths.push(displayPath, thumbPath);
        mediaInputs.push({
          contribution_id: contribution.id,
          wall_id: wall.id,
          storage_path: displayPath,
          thumb_storage_path: thumbPath,
          mime_type: processed.mimeType,
          file_size: processed.fileSize,
          width: processed.width,
          height: processed.height,
          alt_text: altText,
          sort_order: idx,
          status: "attached",
        });
      }

      if (mediaInputs.length > 0) {
        createdMedia = await this.repository.createMediaRecords(mediaInputs);
      }
    } catch (err) {
      // Roll back uploaded objects and DB contribution row so failures remain atomic.
      if (uploadedPaths.length > 0) {
        await this.storage.deleteObjects(uploadedPaths).catch(() => undefined);
      }
      await this.repository
        .deleteContribution(wall.id, contribution.id)
        .catch(() => undefined);

      if (err instanceof ServiceError) {
        throw err;
      }
      throw new ServiceError(
        500,
        "UPLOAD_FAILED",
        "Your photo upload could not be completed. Nothing was saved; please try again."
      );
    }

    const isCreator = Boolean(
      options.viewerUserId && wall.creator_id === options.viewerUserId
    );
    const shouldSealResponse = wall.visibility_mode === "gifts_only" && !isCreator;
    const dto = shouldSealResponse
      ? toSealedContributionDTO(contribution)
      : toPublicContributionDTO(
          contribution,
          createdMedia.length > 0 ? await this.signMediaList(createdMedia) : [],
          nowMs
        );

    return {
      contribution: dto,
      moderationStatus,
      message:
        moderationStatus === "pending"
          ? "Your note has been submitted and is waiting for the wall creator to approve it."
          : wall.visibility_mode === "gifts_only"
            ? "Your gift is now hanging on the wall, with your note sealed safely inside."
            : "Your note is now live on the memory wall.",
    };
  }

  async submitGuestReport(
    slug: string,
    rawInput: { contribution_id: string; reason: string; details?: string | null },
    options: {
      clientIp: string;
      pinCookieValue?: string | null;
      viewerUserId?: string | null;
      nowMs?: number;
    }
  ): Promise<Report> {
    const nowMs = options.nowMs ?? Date.now();
    const wall = await this.repository.getWallBySlug(slug.trim());
    if (!wall) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    if (
      !this.hasValidPinAccess(
        wall,
        options.viewerUserId,
        options.pinCookieValue,
        nowMs
      )
    ) {
      throw new ServiceError(
        401,
        "PIN_REQUIRED",
        "Enter the wall PIN before reporting a contribution."
      );
    }

    const rate = await checkRateLimit(
      `report:${wall.id}:${options.clientIp}`,
      REPORT_RATE_LIMIT_MAX,
      REPORT_RATE_LIMIT_WINDOW_MS,
      { store: this.rateLimitStore, nowMs }
    );
    if (!rate.allowed) {
      throw new ServiceError(
        429,
        "RATE_LIMITED",
        `Too many reports submitted. Please try again in ${rate.retryAfterSeconds} seconds.`,
        { retryAfterSeconds: rate.retryAfterSeconds }
      );
    }

    const parsed = createReportSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Please select a reason for your report.",
        { details: formatZodErrors(parsed.error) }
      );
    }

    // Strictly verify the reported contribution belongs to THIS wall.
    const contribution = await this.repository.getContributionById(
      wall.id,
      parsed.data.contribution_id
    );
    if (!contribution || contribution.moderation_status !== "published") {
      throw new ServiceError(
        404,
        "NOT_FOUND",
        "The selected contribution could not be found on this wall."
      );
    }

    return this.repository.createReport({
      wall_id: wall.id,
      contribution_id: contribution.id,
      reason: parsed.data.reason,
      details: parsed.data.details ?? null,
      status: "open",
    });
  }

  // ==========================================================================
  // Signed media helpers
  // ==========================================================================

  private async signPathsInBatch(paths: string[]): Promise<Map<string, string>> {
    const uniquePaths = Array.from(
      new Set(paths.map((p) => p.trim()).filter(Boolean))
    );
    if (uniquePaths.length === 0) {
      return new Map();
    }

    if (this.storage.createSignedUrls) {
      return this.storage.createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);
    }

    const entries = await Promise.all(
      uniquePaths.map(async (path) => [
        path,
        await this.storage.createSignedUrl(path, SIGNED_URL_TTL_SECONDS),
      ] as const)
    );
    return new Map(entries);
  }

  private mapMediaWithSignedUrls(
    mediaRows: ContributionMedia[],
    signedUrlMap: Map<string, string>
  ): PublicMediaDTO[] {
    const sorted = [...mediaRows].sort((a, b) => a.sort_order - b.sort_order);
    return sorted.map((row) => {
      const url = signedUrlMap.get(row.storage_path);
      const thumbUrl = signedUrlMap.get(row.thumb_storage_path);
      if (!url || !thumbUrl) {
        throw new Error(`Missing signed URL for media row ${row.id}.`);
      }
      return {
        id: row.id,
        url,
        thumb_url: thumbUrl,
        mime_type: row.mime_type,
        width: row.width,
        height: row.height,
        alt_text: row.alt_text,
        sort_order: row.sort_order,
      };
    });
  }

  private async signMediaList(
    mediaRows: ContributionMedia[]
  ): Promise<PublicMediaDTO[]> {
    if (mediaRows.length === 0) {
      return [];
    }
    const allPaths = mediaRows.flatMap((row) => [
      row.storage_path,
      row.thumb_storage_path,
    ]);
    const signedUrlMap = await this.signPathsInBatch(allPaths);
    return this.mapMediaWithSignedUrls(mediaRows, signedUrlMap);
  }

  private async signMediaByContribution(
    mediaRows: ContributionMedia[]
  ): Promise<Map<string, PublicMediaDTO[]>> {
    const result = new Map<string, PublicMediaDTO[]>();
    if (mediaRows.length === 0) {
      return result;
    }

    const allPaths = mediaRows.flatMap((row) => [
      row.storage_path,
      row.thumb_storage_path,
    ]);
    const signedUrlMap = await this.signPathsInBatch(allPaths);

    const grouped = new Map<string, ContributionMedia[]>();
    for (const row of mediaRows) {
      const list = grouped.get(row.contribution_id) ?? [];
      list.push(row);
      grouped.set(row.contribution_id, list);
    }

    for (const [contributionId, rows] of grouped.entries()) {
      result.set(contributionId, this.mapMediaWithSignedUrls(rows, signedUrlMap));
    }
    return result;
  }
}

/**
 * Instantiates the production WallService backed by Supabase PostgreSQL, Storage, and Auth.
 * Throws SupabaseNotConfiguredError when required server env vars are missing.
 */
export function createSupabaseWallService(): WallService {
  const admin = requireSupabaseAdminClient();
  return new WallService({
    repository: new SupabaseWallRepository(admin),
    storage: new SupabaseMediaStorageAdapter(admin),
    rateLimitStore: new SupabaseRateLimitStore(admin),
    deleteAuthUser: async (userId: string) => {
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) {
        throw new ServiceError(
          500,
          "AUTH_DELETE_FAILED",
          `Failed to delete authentication account: ${error.message}`
        );
      }
    },
  });
}
