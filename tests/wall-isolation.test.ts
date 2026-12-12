import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import {
  InMemoryWallRepository,
  ServiceError,
  WallService,
} from "@/lib/db/wall-service";
import {
  InMemoryMediaStorageAdapter,
  type MediaStorageAdapter,
  cleanupOrphanedMedia,
} from "@/lib/media/storage";
import { createMemoryRateLimitStore } from "@/lib/security/rate-limit";

async function createTinyJpeg(): Promise<Buffer> {
  return sharp({
    create: {
      width: 64,
      height: 64,
      channels: 3,
      background: { r: 212, g: 164, b: 76 },
    },
  })
    .jpeg({ quality: 80 })
    .toBuffer();
}

function createTestHarness() {
  const repository = new InMemoryWallRepository();
  const storage = new InMemoryMediaStorageAdapter();
  const rateLimitStore = createMemoryRateLimitStore();
  const service = new WallService({
    repository,
    storage,
    rateLimitStore,
  });
  return { repository, storage, rateLimitStore, service };
}

describe("Wall Isolation and 3-Wall Gift Set Lifecycle", () => {
  it("creates a 3-wall gift set with 3 distinct IDs and 3 unique high-entropy random slugs", async () => {
    const { service } = createTestHarness();
    const creatorId = "11111111-1111-4111-8111-111111111111";

    const walls = await service.createWalls(creatorId, [
      { recipient_display_name: "Alex", title: "For Alex in 2026", layout_key: "memory_wall" },
      { recipient_display_name: "Sam", title: "For Sam in 2026", layout_key: "wish_tree" },
      { recipient_display_name: "Jordan", title: "For Jordan in 2026", layout_key: "constellation" },
    ]);

    expect(walls).toHaveLength(3);
    expect(walls.map((w) => w.recipient_display_name)).toEqual([
      "Alex",
      "Sam",
      "Jordan",
    ]);

    const ids = new Set(walls.map((w) => w.id));
    const slugs = new Set(walls.map((w) => w.random_slug));
    expect(ids.size).toBe(3);
    expect(slugs.size).toBe(3);

    // High-entropy base64url slugs (24 random bytes => 32 URL-safe chars)
    for (const wall of walls) {
      expect(wall.random_slug).toMatch(/^[A-Za-z0-9_-]{32}$/);
    }

    // Rejects > 3 walls in a single gift set batch
    await expect(
      service.createWalls(creatorId, [
        { recipient_display_name: "One" },
        { recipient_display_name: "Two" },
        { recipient_display_name: "Three" },
        { recipient_display_name: "Four" },
      ])
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
    });
  });

  it("strictly isolates contributions and photos between Wall A (Alex), Wall B (Sam), and Wall C (Jordan)", async () => {
    const { service } = createTestHarness();
    const creatorId = "11111111-1111-4111-8111-111111111111";

    const [wallAlex, wallSam, wallJordan] = await service.createWalls(creatorId, [
      { recipient_display_name: "Alex", title: "Alex 2026", visibility_mode: "link_can_view" },
      { recipient_display_name: "Sam", title: "Sam 2026", visibility_mode: "link_can_view" },
      { recipient_display_name: "Jordan", title: "Jordan 2026", visibility_mode: "link_can_view" },
    ]);

    const photo = await createTinyJpeg();

    await service.submitGuestContribution(
      wallAlex.random_slug,
      {
        display_name: "Priya",
        memory_text: "Alex hosted the best autumn dinner in October.",
        wish_text: "Wishing Alex a calm and joyful 2027.",
        memory_month: 10,
        consent_accepted: true,
      },
      {
        clientIp: "198.51.100.10",
        files: [
          {
            buffer: photo,
            declaredMime: "image/jpeg",
            filename: "dinner.jpg",
            altText: "Table lanterns at Alex's autumn dinner",
          },
        ],
      }
    );

    await service.submitGuestContribution(
      wallSam.random_slug,
      {
        display_name: "Devon",
        memory_text: "Sam crushed the coastal half-marathon in June.",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.11" }
    );

    const alexView = await service.getGuestWallBySlug(wallAlex.random_slug);
    const samView = await service.getGuestWallBySlug(wallSam.random_slug);
    const jordanView = await service.getGuestWallBySlug(wallJordan.random_slug);

    expect(alexView.access).toBe("ok");
    expect(alexView.contributions).toHaveLength(1);
    expect(alexView.contributions[0].wall_id).toBe(wallAlex.id);
    expect(alexView.contributions[0].memory_text).toContain("Alex hosted");
    expect(alexView.contributions[0].media).toHaveLength(1);

    expect(samView.access).toBe("ok");
    expect(samView.contributions).toHaveLength(1);
    expect(samView.contributions[0].wall_id).toBe(wallSam.id);
    expect(samView.contributions[0].memory_text).toContain("Sam crushed");
    expect(samView.contributions[0].memory_text).not.toContain("Alex");

    expect(jordanView.access).toBe("ok");
    expect(jordanView.contributions).toHaveLength(0);

    // Cross-wall report attempt must fail (cannot report Alex's post on Sam's wall)
    await expect(
      service.submitGuestReport(
        wallSam.random_slug,
        {
          contribution_id: alexView.contributions[0].id,
          reason: "spam",
        },
        { clientIp: "198.51.100.12" }
      )
    ).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });

  it("deleting Wall A cascades contributions, invites, reports, and storage media without touching Wall B or Wall C", async () => {
    const { service, repository, storage } = createTestHarness();
    const creatorId = "11111111-1111-4111-8111-111111111111";

    const [wallAlex, wallSam, wallJordan] = await service.createWalls(creatorId, [
      { recipient_display_name: "Alex", visibility_mode: "link_can_view" },
      { recipient_display_name: "Sam", visibility_mode: "link_can_view" },
      { recipient_display_name: "Jordan", visibility_mode: "link_can_view" },
    ]);

    const photo = await createTinyJpeg();

    // Populate Wall A with a photo contribution, reveal invite, and report
    const alexSub = await service.submitGuestContribution(
      wallAlex.random_slug,
      {
        display_name: "Elena",
        memory_text: "Alex brought warm cider to the winter walk.",
        consent_accepted: true,
      },
      {
        clientIp: "198.51.100.20",
        files: [
          {
            buffer: photo,
            declaredMime: "image/jpeg",
            filename: "cider.jpg",
            altText: "Cider mugs on a wooden bench",
          },
        ],
      }
    );
    const alexInvite = await service.createWallInvite(creatorId, wallAlex.id, {
      role: "recipient_reveal",
    });
    await service.submitGuestReport(
      wallAlex.random_slug,
      {
        contribution_id: alexSub.contribution.id,
        reason: "other",
        details: "Test report for cascade verification",
      },
      { clientIp: "198.51.100.21" }
    );

    // Populate Wall B and Wall C with contributions and media
    await service.submitGuestContribution(
      wallSam.random_slug,
      {
        display_name: "Kai",
        memory_text: "Sam taught everyone how to bake focaccia.",
        consent_accepted: true,
      },
      {
        clientIp: "198.51.100.22",
        files: [
          {
            buffer: photo,
            declaredMime: "image/jpeg",
            filename: "focaccia.jpg",
            altText: "Fresh rosemary focaccia",
          },
        ],
      }
    );
    await service.submitGuestContribution(
      wallJordan.random_slug,
      {
        display_name: "Noor",
        wish_text: "May 2027 bring Jordan endless creative energy.",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.23" }
    );

    const alexMediaBefore = await repository.listMediaByWall(wallAlex.id);
    const samMediaBefore = await repository.listMediaByWall(wallSam.id);
    expect(alexMediaBefore).toHaveLength(1);
    expect(samMediaBefore).toHaveLength(1);
    // Display + thumb for Alex (2) + Display + thumb for Sam (2) = 4 objects
    expect(storage.objects.size).toBe(4);

    // Delete Wall A
    const deletion = await service.deleteWall(creatorId, wallAlex.id);
    expect(deletion.deletedWallId).toBe(wallAlex.id);
    expect(deletion.deletedMediaPaths).toEqual([
      alexMediaBefore[0].storage_path,
      alexMediaBefore[0].thumb_storage_path,
    ]);

    // Verify Wall A data, invites, reports, and storage objects are completely removed
    expect(await repository.getWallById(wallAlex.id)).toBeNull();
    expect(await repository.listContributionsByWall(wallAlex.id)).toHaveLength(0);
    expect(await repository.listWallInvites(wallAlex.id)).toHaveLength(0);
    expect(await repository.listReportsByWall(wallAlex.id)).toHaveLength(0);
    expect(storage.objects.has(alexMediaBefore[0].storage_path)).toBe(false);
    expect(storage.objects.has(alexMediaBefore[0].thumb_storage_path)).toBe(false);
    expect(storage.deletedHistory).toContain(alexMediaBefore[0].storage_path);
    expect(storage.deletedHistory).toContain(alexMediaBefore[0].thumb_storage_path);

    await expect(
      service.getGuestWallBySlug(wallAlex.random_slug)
    ).rejects.toThrow(ServiceError);
    await expect(
      service.getGuestWallByRevealToken(alexInvite.token)
    ).rejects.toMatchObject({ status: 404 });

    // Verify Wall B and Wall C (including Sam's storage photos) are completely untouched
    const samAfter = await service.getGuestWallBySlug(wallSam.random_slug);
    const jordanAfter = await service.getGuestWallBySlug(wallJordan.random_slug);
    expect(samAfter.contributions).toHaveLength(1);
    expect(samAfter.contributions[0].memory_text).toContain("focaccia");
    expect(storage.objects.has(samMediaBefore[0].storage_path)).toBe(true);
    expect(storage.objects.has(samMediaBefore[0].thumb_storage_path)).toBe(true);
    expect(storage.objects.size).toBe(2);

    expect(jordanAfter.contributions).toHaveLength(1);
    expect(jordanAfter.contributions[0].wish_text).toContain("Jordan");
  });

  it("regenerating random_slug immediately invalidates the old wall link", async () => {
    const { service } = createTestHarness();
    const creatorId = "11111111-1111-4111-8111-111111111111";

    const [wall] = await service.createWalls(creatorId, [
      { recipient_display_name: "Casey" },
    ]);
    const oldSlug = wall.random_slug;

    const updated = await service.updateWall(creatorId, wall.id, {
      regenerate_slug: true,
    });
    expect(updated.random_slug).not.toBe(oldSlug);
    expect(updated.random_slug).toMatch(/^[A-Za-z0-9_-]{32}$/);

    await expect(service.getGuestWallBySlug(oldSlug)).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });

    const newView = await service.getGuestWallBySlug(updated.random_slug);
    expect(newView.access).toBe("ok");
    expect(newView.wall.id).toBe(wall.id);
  });

  it("rolls back contribution rows on storage upload failure and cleans up orphaned media", async () => {
    const { service, repository, storage } = createTestHarness();
    const creatorId = "11111111-1111-4111-8111-111111111111";
    const [wall] = await service.createWalls(creatorId, [
      { recipient_display_name: "River" },
    ]);
    const photo = await createTinyJpeg();

    // Simulate storage failure during photo upload -> contribution must NOT be persisted
    storage.failNextUpload = true;
    await expect(
      service.submitGuestContribution(
        wall.random_slug,
        {
          display_name: "Quinn",
          memory_text: "Should roll back cleanly if upload fails.",
          consent_accepted: true,
        },
        {
          clientIp: "198.51.100.30",
          files: [
            {
              buffer: photo,
              declaredMime: "image/jpeg",
              filename: "fail.jpg",
              altText: "Test rollback",
            },
          ],
        }
      )
    ).rejects.toMatchObject({ status: 500, code: "UPLOAD_FAILED" });

    expect(await repository.listContributionsByWall(wall.id)).toHaveLength(0);
    expect(storage.objects.size).toBe(0);

    // Seed an old orphaned media record + storage objects and verify cleanupOrphanedMedia purges them
    const orphanDisplay = `walls/${wall.id}/orphan/display.jpg`;
    const orphanThumb = `walls/${wall.id}/orphan/thumb.jpg`;
    await storage.uploadPair({
      displayPath: orphanDisplay,
      thumbPath: orphanThumb,
      displayBuffer: photo,
      thumbBuffer: photo,
      mimeType: "image/jpeg",
    });
    const [orphanRec] = await repository.createMediaRecords([
      {
        contribution_id: "00000000-0000-4000-8000-000000000000",
        wall_id: wall.id,
        storage_path: orphanDisplay,
        thumb_storage_path: orphanThumb,
        mime_type: "image/jpeg",
        file_size: photo.byteLength,
        width: 64,
        height: 64,
        alt_text: "",
        sort_order: 0,
        status: "orphaned",
      },
    ]);
    // Backdate created_at beyond grace window
    const storedOrphan = repository.media.get(orphanRec.id);
    if (storedOrphan) {
      storedOrphan.created_at = "2026-01-01T00:00:00.000Z";
    }

    const cleanup = await cleanupOrphanedMedia({
      repository,
      storage,
      olderThanMinutes: 60,
      nowMs: Date.parse("2026-12-20T00:00:00.000Z"),
    });
    expect(cleanup.scannedCount).toBe(1);
    expect(cleanup.removedRecordCount).toBe(1);
    expect(cleanup.deletedPaths).toEqual([orphanDisplay, orphanThumb]);
    expect(storage.objects.size).toBe(0);
    expect(repository.media.has(orphanRec.id)).toBe(false);
  });

  it("deleting Creator A's account removes all of Creator A's walls, media, profile, and auth user without affecting Creator B", async () => {
    const repository = new InMemoryWallRepository();
    const storage = new InMemoryMediaStorageAdapter();
    const deletedAuthUsers: string[] = [];
    const service = new WallService({
      repository,
      storage,
      rateLimitStore: createMemoryRateLimitStore(),
      deleteAuthUser: async (userId) => {
        deletedAuthUsers.push(userId);
      },
    });

    const creatorA = "11111111-1111-4111-8111-111111111111";
    const creatorB = "22222222-2222-4222-8222-222222222222";
    const photo = await createTinyJpeg();

    const [wallA1, wallA2] = await service.createWalls(creatorA, [
      { recipient_display_name: "Alex" },
      { recipient_display_name: "Sam" },
    ]);
    const [wallB] = await service.createWalls(creatorB, [
      { recipient_display_name: "Taylor" },
    ]);

    await service.submitGuestContribution(
      wallA1.random_slug,
      { display_name: "Guest A", memory_text: "Memory A", consent_accepted: true },
      {
        clientIp: "198.51.100.40",
        files: [{ buffer: photo, declaredMime: "image/jpeg", filename: "a.jpg", altText: "A" }],
      }
    );
    await service.submitGuestContribution(
      wallB.random_slug,
      { display_name: "Guest B", memory_text: "Memory B", consent_accepted: true },
      {
        clientIp: "198.51.100.41",
        files: [{ buffer: photo, declaredMime: "image/jpeg", filename: "b.jpg", altText: "B" }],
      }
    );

    const result = await service.deleteCreatorAccount(creatorA);
    expect(result.deletedWallIds).toHaveLength(2);
    expect(result.deletedWallIds).toContain(wallA1.id);
    expect(result.deletedWallIds).toContain(wallA2.id);
    expect(result.deletedMediaPaths).toHaveLength(2);
    expect(deletedAuthUsers).toEqual([creatorA]);
    expect(repository.profiles.has(creatorA)).toBe(false);

    // Creator B's wall, contribution, and storage objects remain intact
    expect(repository.profiles.has(creatorB)).toBe(true);
    const bView = await service.getGuestWallBySlug(wallB.random_slug);
    expect(bView.contributions).toHaveLength(1);
    expect(storage.objects.size).toBe(2);
  });

  it("batches signed URLs in one storage pass, falls back when createSignedUrls is omitted, and never signs unpublished media on guest reads", async () => {
    const repository = new InMemoryWallRepository();
    const storage = new InMemoryMediaStorageAdapter();
    const service = new WallService({
      repository,
      storage,
      rateLimitStore: createMemoryRateLimitStore(),
    });

    const creatorId = "11111111-1111-4111-8111-111111111111";
    const [wall] = await service.createWalls(creatorId, [
      {
        recipient_display_name: "Mina",
        visibility_mode: "link_can_view",
        allow_photos: true,
      },
    ]);

    const photo = await createTinyJpeg();

    // Two published photo contributions + one hidden photo contribution
    const pub1 = await service.submitGuestContribution(
      wall.random_slug,
      { display_name: "Ada", memory_text: "Picnic one", consent_accepted: true },
      {
        clientIp: "198.51.100.51",
        files: [{ buffer: photo, declaredMime: "image/jpeg", filename: "p1.jpg", altText: "P1" }],
      }
    );
    const pub2 = await service.submitGuestContribution(
      wall.random_slug,
      { display_name: "Ben", memory_text: "Picnic two", consent_accepted: true },
      {
        clientIp: "198.51.100.52",
        files: [{ buffer: photo, declaredMime: "image/jpeg", filename: "p2.jpg", altText: "P2" }],
      }
    );
    const hiddenSub = await service.submitGuestContribution(
      wall.random_slug,
      { display_name: "Eve", memory_text: "Hidden photo", consent_accepted: true },
      {
        clientIp: "198.51.100.53",
        files: [{ buffer: photo, declaredMime: "image/jpeg", filename: "hidden.jpg", altText: "Hidden" }],
      }
    );
    await service.moderateContribution(creatorId, wall.id, hiddenSub.contribution.id, {
      moderation_status: "hidden",
    });

    const hiddenMedia = await repository.listMediaByContribution(
      wall.id,
      hiddenSub.contribution.id
    );
    expect(hiddenMedia).toHaveLength(1);

    const batchSpy = vi.fn((paths: string[], ttl?: number) =>
      storage.createSignedUrls(paths, ttl)
    );
    const singleSpy = vi.fn((path: string, ttl?: number) =>
      storage.createSignedUrl(path, ttl)
    );
    const instrumentedService = new WallService({
      repository,
      storage: {
        uploadPair: (params) => storage.uploadPair(params),
        createSignedUrl: singleSpy,
        createSignedUrls: batchSpy,
        deleteObjects: (paths) => storage.deleteObjects(paths),
      },
      rateLimitStore: createMemoryRateLimitStore(),
    });

    const guestView = await instrumentedService.getGuestWallBySlug(
      wall.random_slug
    );
    expect(guestView.contributions).toHaveLength(2);
    expect(
      guestView.contributions.map((c) => c.id).sort()
    ).toEqual([pub1.contribution.id, pub2.contribution.id].sort());

    // Exactly 1 batch call from WallService signing ONLY the 4 visible paths (2 display + 2 thumb); 0 direct single calls; 0 hidden paths
    expect(batchSpy).toHaveBeenCalledTimes(1);
    expect(singleSpy).toHaveBeenCalledTimes(0);
    const requestedPaths = batchSpy.mock.calls[0]?.[0] ?? [];
    expect(requestedPaths).toHaveLength(4);
    expect(requestedPaths).not.toContain(hiddenMedia[0].storage_path);
    expect(requestedPaths).not.toContain(hiddenMedia[0].thumb_storage_path);

    // Custom adapter WITHOUT createSignedUrls seamlessly falls back to per-path createSignedUrl
    const fallbackSingleSpy = vi.fn((path: string, ttl?: number) =>
      storage.createSignedUrl(path, ttl)
    );
    const legacyAdapter: MediaStorageAdapter = {
      uploadPair: (params) => storage.uploadPair(params),
      createSignedUrl: fallbackSingleSpy,
      deleteObjects: (paths) => storage.deleteObjects(paths),
    };
    const legacyService = new WallService({
      repository,
      storage: legacyAdapter,
      rateLimitStore: createMemoryRateLimitStore(),
    });
    const fallbackView = await legacyService.getGuestWallBySlug(wall.random_slug);
    expect(fallbackView.contributions).toHaveLength(2);
    expect(fallbackSingleSpy).toHaveBeenCalledTimes(4);
  });

  it("uses batched wall summary queries in listCreatorWalls when supported by repository", async () => {
    const baseRepo = new InMemoryWallRepository();
    const storage = new InMemoryMediaStorageAdapter();

    const batchContribSpy = vi.fn(async (wallIds: string[]) =>
      Array.from(baseRepo.contributions.values()).filter((c) =>
        wallIds.includes(c.wall_id)
      )
    );
    const batchReportSpy = vi.fn(async (wallIds: string[]) =>
      Array.from(baseRepo.reports.values()).filter((r) =>
        wallIds.includes(r.wall_id)
      )
    );
    const perWallContribSpy = vi.spyOn(baseRepo, "listContributionsByWall");
    const perWallReportSpy = vi.spyOn(baseRepo, "listReportsByWall");

    const batchedRepo = Object.assign(baseRepo, {
      listContributionSummariesByWallIds: batchContribSpy,
      listReportsByWallIds: batchReportSpy,
    });

    const service = new WallService({
      repository: batchedRepo,
      storage,
      rateLimitStore: createMemoryRateLimitStore(),
    });

    const creatorId = "11111111-1111-4111-8111-111111111111";
    const [wall1, wall2] = await service.createWalls(creatorId, [
      { recipient_display_name: "Ari", approval_mode: "immediate" },
      { recipient_display_name: "Bo", approval_mode: "creator_approval" },
    ]);

    const sub1 = await service.submitGuestContribution(
      wall1.random_slug,
      { display_name: "Friend 1", memory_text: "Published note", consent_accepted: true },
      { clientIp: "198.51.100.60" }
    );
    await service.submitGuestReport(
      wall1.random_slug,
      { contribution_id: sub1.contribution.id, reason: "other" },
      { clientIp: "198.51.100.61" }
    );
    await service.submitGuestContribution(
      wall2.random_slug,
      { display_name: "Friend 2", memory_text: "Pending note", consent_accepted: true },
      { clientIp: "198.51.100.62" }
    );

    perWallContribSpy.mockClear();
    perWallReportSpy.mockClear();

    const summaries = await service.listCreatorWalls(creatorId);
    expect(summaries).toHaveLength(2);

    // 1 batch call each, 0 per-wall N+1 queries
    expect(batchContribSpy).toHaveBeenCalledTimes(1);
    expect(batchReportSpy).toHaveBeenCalledTimes(1);
    expect(perWallContribSpy).not.toHaveBeenCalled();
    expect(perWallReportSpy).not.toHaveBeenCalled();

    const s1 = summaries.find((w) => w.id === wall1.id);
    const s2 = summaries.find((w) => w.id === wall2.id);
    expect(s1?.published_count).toBe(1);
    expect(s1?.open_reports_count).toBe(1);
    expect(s1?.total_count).toBe(1);
    expect(s2?.pending_count).toBe(1);
    expect(s2?.published_count).toBe(0);
    expect(s2?.total_count).toBe(1);
  });
});
