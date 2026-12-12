import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AllowedImageMimeType } from "@/types/yearwoven";

export const WALL_PHOTOS_BUCKET = "wall-photos";
export const SIGNED_URL_TTL_SECONDS = 900; // 15 minutes

export interface UploadMediaPairParams {
  displayPath: string;
  thumbPath: string;
  displayBuffer: Buffer;
  thumbBuffer: Buffer;
  mimeType: AllowedImageMimeType;
}

export interface DeleteObjectsResult {
  deleted: string[];
  failed: string[];
}

export interface MediaStorageAdapter {
  uploadPair(params: UploadMediaPairParams): Promise<void>;
  createSignedUrl(path: string, ttlSeconds?: number): Promise<string>;
  createSignedUrls?(
    paths: string[],
    ttlSeconds?: number
  ): Promise<Map<string, string>>;
  deleteObjects(paths: string[]): Promise<DeleteObjectsResult>;
}

/**
 * Generates private bucket paths scoped strictly under walls/{wallId}/{contributionId}/.
 */
export function buildMediaStoragePaths(
  wallId: string,
  contributionId: string,
  extension: "jpg" | "png" | "webp"
): { displayPath: string; thumbPath: string } {
  const objectId = crypto.randomUUID();
  return {
    displayPath: `walls/${wallId}/${contributionId}/${objectId}-display.${extension}`,
    thumbPath: `walls/${wallId}/${contributionId}/${objectId}-thumb.${extension}`,
  };
}

/**
 * Production storage adapter targeting the private Supabase Storage `wall-photos` bucket.
 */
export class SupabaseMediaStorageAdapter implements MediaStorageAdapter {
  private readonly supabase: SupabaseClient;
  private readonly bucket: string;

  constructor(supabase: SupabaseClient, bucket = WALL_PHOTOS_BUCKET) {
    this.supabase = supabase;
    this.bucket = bucket;
  }

  async uploadPair(params: UploadMediaPairParams): Promise<void> {
    const { displayPath, thumbPath, displayBuffer, thumbBuffer, mimeType } =
      params;

    const displayUpload = await this.supabase.storage
      .from(this.bucket)
      .upload(displayPath, displayBuffer, {
        contentType: mimeType,
        cacheControl: "3600",
        upsert: false,
      });

    if (displayUpload.error) {
      throw new Error(
        `Failed to upload display photo to storage: ${displayUpload.error.message}`
      );
    }

    const thumbUpload = await this.supabase.storage
      .from(this.bucket)
      .upload(thumbPath, thumbBuffer, {
        contentType: mimeType,
        cacheControl: "3600",
        upsert: false,
      });

    if (thumbUpload.error) {
      // Roll back the display object so we do not leave an orphan on partial failure.
      await this.supabase.storage.from(this.bucket).remove([displayPath]);
      throw new Error(
        `Failed to upload thumbnail photo to storage: ${thumbUpload.error.message}`
      );
    }
  }

  async createSignedUrl(
    path: string,
    ttlSeconds = SIGNED_URL_TTL_SECONDS
  ): Promise<string> {
    const { data, error } = await this.supabase.storage
      .from(this.bucket)
      .createSignedUrl(path, ttlSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(
        `Failed to create signed photo URL: ${error?.message ?? "No signed URL returned"}`
      );
    }

    return data.signedUrl;
  }

  async createSignedUrls(
    paths: string[],
    ttlSeconds = SIGNED_URL_TTL_SECONDS
  ): Promise<Map<string, string>> {
    const uniquePaths = Array.from(
      new Set(paths.map((p) => p.trim()).filter(Boolean))
    );
    const signedMap = new Map<string, string>();
    if (uniquePaths.length === 0) {
      return signedMap;
    }

    const chunkSize = 100;
    for (let i = 0; i < uniquePaths.length; i += chunkSize) {
      const chunk = uniquePaths.slice(i, i + chunkSize);
      const { data, error } = await this.supabase.storage
        .from(this.bucket)
        .createSignedUrls(chunk, ttlSeconds);

      if (error || !Array.isArray(data)) {
        const fallbackUrls = await Promise.all(
          chunk.map(async (path) => [
            path,
            await this.createSignedUrl(path, ttlSeconds),
          ] as const)
        );
        for (const [path, url] of fallbackUrls) {
          signedMap.set(path, url);
        }
        continue;
      }

      const missingPaths: string[] = [];
      for (let idx = 0; idx < chunk.length; idx += 1) {
        const requestedPath = chunk[idx];
        const entry =
          data.find((item) => item.path === requestedPath) ?? data[idx];
        if (entry && !entry.error && entry.signedUrl) {
          signedMap.set(requestedPath, entry.signedUrl);
        } else {
          missingPaths.push(requestedPath);
        }
      }

      if (missingPaths.length > 0) {
        const fallbackUrls = await Promise.all(
          missingPaths.map(async (path) => [
            path,
            await this.createSignedUrl(path, ttlSeconds),
          ] as const)
        );
        for (const [path, url] of fallbackUrls) {
          signedMap.set(path, url);
        }
      }
    }

    return signedMap;
  }

  async deleteObjects(paths: string[]): Promise<DeleteObjectsResult> {
    const uniquePaths = Array.from(
      new Set(paths.map((p) => p.trim()).filter(Boolean))
    );
    if (uniquePaths.length === 0) {
      return { deleted: [], failed: [] };
    }

    const deleted: string[] = [];
    const failed: string[] = [];
    const chunkSize = 100;

    for (let i = 0; i < uniquePaths.length; i += chunkSize) {
      const chunk = uniquePaths.slice(i, i + chunkSize);
      const { error } = await this.supabase.storage
        .from(this.bucket)
        .remove(chunk);

      if (error) {
        failed.push(...chunk);
      } else {
        deleted.push(...chunk);
      }
    }

    return { deleted, failed };
  }
}

/**
 * Deterministic in-memory storage adapter for isolated automated testing.
 */
export class InMemoryMediaStorageAdapter implements MediaStorageAdapter {
  readonly objects = new Map<
    string,
    { buffer: Buffer; mimeType: AllowedImageMimeType }
  >();
  readonly deletedHistory: string[] = [];
  failNextUpload = false;

  async uploadPair(params: UploadMediaPairParams): Promise<void> {
    if (this.failNextUpload) {
      this.failNextUpload = false;
      throw new Error("Simulated storage upload failure.");
    }
    this.objects.set(params.displayPath, {
      buffer: Buffer.from(params.displayBuffer),
      mimeType: params.mimeType,
    });
    this.objects.set(params.thumbPath, {
      buffer: Buffer.from(params.thumbBuffer),
      mimeType: params.mimeType,
    });
  }

  async createSignedUrl(
    path: string,
    ttlSeconds = SIGNED_URL_TTL_SECONDS
  ): Promise<string> {
    const token = crypto
      .createHash("sha256")
      .update(`signed:${path}:${ttlSeconds}`)
      .digest("hex")
      .slice(0, 24);
    return `https://storage.yearwoven.invalid/object/sign/${WALL_PHOTOS_BUCKET}/${encodeURIComponent(
      token
    )}?expiresIn=${ttlSeconds}`;
  }

  async createSignedUrls(
    paths: string[],
    ttlSeconds = SIGNED_URL_TTL_SECONDS
  ): Promise<Map<string, string>> {
    const uniquePaths = Array.from(
      new Set(paths.map((p) => p.trim()).filter(Boolean))
    );
    const result = new Map<string, string>();
    for (const path of uniquePaths) {
      result.set(path, await this.createSignedUrl(path, ttlSeconds));
    }
    return result;
  }

  async deleteObjects(paths: string[]): Promise<DeleteObjectsResult> {
    const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
    const deleted: string[] = [];
    for (const path of uniquePaths) {
      this.objects.delete(path);
      this.deletedHistory.push(path);
      deleted.push(path);
    }
    return { deleted, failed: [] };
  }
}

export interface OrphanCleanupRepository {
  listOrphanedMedia(olderThanIso: string): Promise<
    Array<{
      id: string;
      storage_path: string;
      thumb_storage_path: string;
    }>
  >;
  deleteMediaRecords(ids: string[]): Promise<void>;
}

export interface OrphanCleanupResult {
  scannedCount: number;
  removedRecordCount: number;
  deletedPaths: string[];
  failedPaths: string[];
}

/**
 * Deletes orphaned media objects from private storage and removes their metadata rows.
 */
export async function cleanupOrphanedMedia(options: {
  repository: OrphanCleanupRepository;
  storage: MediaStorageAdapter;
  olderThanMinutes?: number;
  nowMs?: number;
}): Promise<OrphanCleanupResult> {
  const olderThanMinutes = options.olderThanMinutes ?? 60;
  const nowMs = options.nowMs ?? Date.now();
  const cutoffIso = new Date(
    nowMs - olderThanMinutes * 60 * 1000
  ).toISOString();

  const orphans = await options.repository.listOrphanedMedia(cutoffIso);
  if (orphans.length === 0) {
    return {
      scannedCount: 0,
      removedRecordCount: 0,
      deletedPaths: [],
      failedPaths: [],
    };
  }

  const allPaths = orphans.flatMap((m) => [
    m.storage_path,
    m.thumb_storage_path,
  ]);
  const deleteResult = await options.storage.deleteObjects(allPaths);
  const failedSet = new Set(deleteResult.failed);

  const removableIds = orphans
    .filter(
      (m) =>
        !failedSet.has(m.storage_path) && !failedSet.has(m.thumb_storage_path)
    )
    .map((m) => m.id);

  if (removableIds.length > 0) {
    await options.repository.deleteMediaRecords(removableIds);
  }

  return {
    scannedCount: orphans.length,
    removedRecordCount: removableIds.length,
    deletedPaths: deleteResult.deleted,
    failedPaths: deleteResult.failed,
  };
}
