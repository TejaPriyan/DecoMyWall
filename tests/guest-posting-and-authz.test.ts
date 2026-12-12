import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  InMemoryWallRepository,
  WallService,
} from "@/lib/db/wall-service";
import { InMemoryMediaStorageAdapter } from "@/lib/media/storage";
import { createMemoryRateLimitStore } from "@/lib/security/rate-limit";

async function createSamplePng(): Promise<Buffer> {
  return sharp({
    create: {
      width: 120,
      height: 80,
      channels: 4,
      background: { r: 31, g: 78, b: 70, alpha: 1 },
    },
  })
    .png()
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

describe("Guest Posting, Wall Settings Enforcement, Authorization, and PIN Protection", () => {
  const creatorA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const creatorB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

  it("allows an unauthenticated guest to load a wall and submit text + optional photo without an account", async () => {
    const { service } = createTestHarness();
    const [wall] = await service.createWalls(creatorA, [
      {
        recipient_display_name: "Maya",
        visibility_mode: "link_can_view",
        allow_photos: true,
        allow_anonymous: true,
      },
    ]);

    const beforeLoad = await service.getGuestWallBySlug(wall.random_slug, {
      viewerUserId: null,
    });
    expect(beforeLoad.access).toBe("ok");
    expect(beforeLoad.isCreator).toBe(false);
    expect(beforeLoad.contributions).toHaveLength(0);

    const png = await createSamplePng();
    const submission = await service.submitGuestContribution(
      wall.random_slug,
      {
        display_name: "Tessa",
        memory_text: "Our coffee walk through the botanical garden in April.",
        wish_text: "More slow mornings in 2027.",
        shared_plan_text: "Try the new ceramic studio together.",
        memory_month: 4,
        consent_accepted: true,
      },
      {
        viewerUserId: null,
        clientIp: "203.0.113.5",
        files: [
          {
            buffer: png,
            declaredMime: "image/png",
            filename: "garden.png",
            altText: "Spring trees in the botanical garden",
          },
        ],
      }
    );

    expect(submission.moderationStatus).toBe("published");
    expect(submission.contribution.display_name).toBe("Tessa");
    expect(submission.contribution.media).toHaveLength(1);
    expect(submission.contribution.media[0].url).toContain("expiresIn=900");

    const afterLoad = await service.getGuestWallBySlug(wall.random_slug, {
      viewerUserId: null,
    });
    expect(afterLoad.contributions).toHaveLength(1);
    expect(afterLoad.contributions[0].shared_plan_text).toContain("ceramic studio");
  });

  it("strictly enforces allow_anonymous=false, allow_photos=false, status=closed, and past submissions_close_at server-side", async () => {
    const { service } = createTestHarness();
    const nowMs = Date.parse("2026-12-20T12:00:00.000Z");

    const [strictWall] = await service.createWalls(
      creatorA,
      [
        {
          recipient_display_name: "Leo",
          allow_anonymous: false,
          allow_photos: false,
        },
      ],
      { nowMs }
    );

    // 1. Anonymous submission must be rejected when allow_anonymous=false
    await expect(
      service.submitGuestContribution(
        strictWall.random_slug,
        {
          is_anonymous: true,
          memory_text: "Anonymous note should fail.",
          consent_accepted: true,
        },
        { clientIp: "203.0.113.6", nowMs }
      )
    ).rejects.toMatchObject({ status: 400, code: "ANONYMOUS_DISABLED" });

    // Missing display_name must also be rejected when allow_anonymous=false
    await expect(
      service.submitGuestContribution(
        strictWall.random_slug,
        {
          is_anonymous: false,
          display_name: "",
          memory_text: "Nameless note should fail.",
          consent_accepted: true,
        },
        { clientIp: "203.0.113.6", nowMs }
      )
    ).rejects.toMatchObject({ status: 400, code: "ANONYMOUS_DISABLED" });

    // 2. Photo upload must be rejected when allow_photos=false
    const png = await createSamplePng();
    await expect(
      service.submitGuestContribution(
        strictWall.random_slug,
        {
          display_name: "Hannah",
          memory_text: "Note with forbidden photo.",
          consent_accepted: true,
        },
        {
          clientIp: "203.0.113.6",
          nowMs,
          files: [
            {
              buffer: png,
              declaredMime: "image/png",
              filename: "pic.png",
              altText: "Test",
            },
          ],
        }
      )
    ).rejects.toMatchObject({ status: 400, code: "PHOTOS_DISABLED" });

    // 3. Consent notice acceptance is strictly enforced
    await expect(
      service.submitGuestContribution(
        strictWall.random_slug,
        {
          display_name: "Hannah",
          memory_text: "Forgot consent checkbox.",
          consent_accepted: false,
        },
        { clientIp: "203.0.113.6", nowMs }
      )
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" });

    // 4. Closed wall rejects all new contributions
    await service.updateWall(creatorA, strictWall.id, { status: "closed" }, nowMs);
    await expect(
      service.submitGuestContribution(
        strictWall.random_slug,
        {
          display_name: "Hannah",
          memory_text: "Wall is closed.",
          consent_accepted: true,
        },
        { clientIp: "203.0.113.6", nowMs }
      )
    ).rejects.toMatchObject({ status: 403, code: "WALL_CLOSED" });

    // 5. Reopened wall with past submissions_close_at still rejects new contributions
    await service.updateWall(
      creatorA,
      strictWall.id,
      {
        status: "active",
        submissions_close_at: "2026-12-19T00:00:00.000Z",
      },
      nowMs
    );
    await expect(
      service.submitGuestContribution(
        strictWall.random_slug,
        {
          display_name: "Hannah",
          memory_text: "Deadline passed.",
          consent_accepted: true,
        },
        { clientIp: "203.0.113.6", nowMs }
      )
    ).rejects.toMatchObject({ status: 403, code: "WALL_CLOSED" });
  });

  it("prevents guests, unauthenticated visitors, and Creator B from editing/deleting another guest's post or managing Creator A's wall", async () => {
    const { service } = createTestHarness();

    const [wallA] = await service.createWalls(creatorA, [
      {
        recipient_display_name: "Clara",
        approval_mode: "creator_approval",
      },
    ]);

    const guest1Post = await service.submitGuestContribution(
      wallA.random_slug,
      {
        display_name: "Guest One",
        memory_text: "Guest One's treasured memory.",
        consent_accepted: true,
      },
      { clientIp: "203.0.113.30" }
    );
    expect(guest1Post.moderationStatus).toBe("pending");

    // Unauthenticated guest cannot edit, moderate, list unpublished posts, or delete Guest One's post or Wall A
    await expect(
      service.moderateContribution("", wallA.id, guest1Post.contribution.id, {
        moderation_status: "published",
      })
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });

    await expect(
      service.deleteContribution("", wallA.id, guest1Post.contribution.id)
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });

    await expect(
      service.updateWall("", wallA.id, { title: "Hijacked" })
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });

    await expect(
      service.listCreatorContributions("", wallA.id)
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });

    // Another authenticated user (Creator B / Guest Two) cannot edit settings, view pending posts,
    // moderate or delete Guest One's contribution, or delete Creator A's wall
    await expect(
      service.getCreatorWall(creatorB, wallA.id)
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      service.updateWall(creatorB, wallA.id, { title: "Creator B Takeover" })
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      service.listCreatorContributions(creatorB, wallA.id)
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      service.moderateContribution(
        creatorB,
        wallA.id,
        guest1Post.contribution.id,
        { moderation_status: "hidden" }
      )
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      service.deleteContribution(creatorB, wallA.id, guest1Post.contribution.id)
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    await expect(
      service.deleteWall(creatorB, wallA.id)
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    // Even if Creator B passes includeUnpublishedForCreator=true on guest wall read, pending posts are NOT returned
    const creatorBAsGuest = await service.getGuestWallBySlug(wallA.random_slug, {
      viewerUserId: creatorB,
      includeUnpublishedForCreator: true,
    });
    expect(creatorBAsGuest.isCreator).toBe(false);
    expect(creatorBAsGuest.contributions).toHaveLength(0);
  });

  it("blocks access to PIN-protected walls without valid PIN, unlocks on valid PIN scoped to that wall, and rate-limits brute-force attempts", async () => {
    const { service } = createTestHarness();
    const nowMs = Date.parse("2026-12-20T15:00:00.000Z");

    const [pinWallA, pinWallB] = await service.createWalls(
      creatorA,
      [
        { recipient_display_name: "Nadia", pin: "2026", visibility_mode: "link_can_view" },
        { recipient_display_name: "Omar", pin: "2027", visibility_mode: "link_can_view" },
      ],
      { nowMs }
    );

    // Creator adds a published note (creator bypasses PIN)
    await service.submitGuestContribution(
      pinWallA.random_slug,
      {
        display_name: "Creator",
        memory_text: "Secret surprise memory for Nadia.",
        consent_accepted: true,
      },
      { viewerUserId: creatorA, clientIp: "198.51.100.1", nowMs }
    );

    // 1. Guest without PIN cookie is blocked from viewing contributions AND from submitting
    const lockedRead = await service.getGuestWallBySlug(pinWallA.random_slug, {
      nowMs,
    });
    expect(lockedRead.access).toBe("requires_pin");
    expect(lockedRead.requiresPin).toBe(true);
    expect(lockedRead.contributions).toHaveLength(0);

    await expect(
      service.submitGuestContribution(
        pinWallA.random_slug,
        {
          display_name: "Guest",
          memory_text: "Should be blocked by PIN.",
          consent_accepted: true,
        },
        { clientIp: "198.51.100.50", nowMs }
      )
    ).rejects.toMatchObject({ status: 401, code: "PIN_REQUIRED" });

    // 2. Repeated wrong PIN attempts trigger rate limiting after 5 attempts
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.verifyWallPin(pinWallA.random_slug, "9999", {
          clientIp: "198.51.100.99",
          nowMs: nowMs + attempt * 1000,
        })
      ).rejects.toMatchObject({ status: 401, code: "INVALID_PIN" });
    }

    // 6th attempt from same IP (even with whitespace-padded slug) is rate-limited (429)
    await expect(
      service.verifyWallPin(`  ${pinWallA.random_slug}  `, "2026", {
        clientIp: "198.51.100.99",
        nowMs: nowMs + 6000,
      })
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED" });

    // Invalid short slug is cleanly rejected with 404 before DB lookup
    await expect(
      service.getGuestWallBySlug("short-slug", { nowMs })
    ).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });

    // 3. Valid PIN from a non-rate-limited client issues an HttpOnly signed cookie scoped to Wall A
    const { cookie } = await service.verifyWallPin(
      pinWallA.random_slug,
      "2026",
      { clientIp: "198.51.100.51", nowMs }
    );
    expect(cookie.options.httpOnly).toBe(true);
    expect(cookie.options.sameSite).toBe("lax");

    const unlockedReadA = await service.getGuestWallBySlug(pinWallA.random_slug, {
      pinCookieValue: cookie.value,
      nowMs,
    });
    expect(unlockedReadA.access).toBe("ok");
    expect(unlockedReadA.requiresPin).toBe(false);
    expect(unlockedReadA.contributions).toHaveLength(1);
    expect(unlockedReadA.contributions[0].memory_text).toContain("Nadia");

    // 4. Wall A's PIN cookie MUST NOT unlock Wall B
    const crossWallAttemptB = await service.getGuestWallBySlug(
      pinWallB.random_slug,
      {
        pinCookieValue: cookie.value,
        nowMs,
      }
    );
    expect(crossWallAttemptB.access).toBe("requires_pin");
    expect(crossWallAttemptB.requiresPin).toBe(true);
    expect(crossWallAttemptB.contributions).toHaveLength(0);

    // 5. Rotating Wall A's PIN immediately invalidates the old PIN unlock cookie
    await service.updateWall(creatorA, pinWallA.id, { pin: "7788" }, nowMs);
    const afterPinChange = await service.getGuestWallBySlug(
      pinWallA.random_slug,
      {
        pinCookieValue: cookie.value,
        nowMs,
      }
    );
    expect(afterPinChange.access).toBe("requires_pin");
    expect(afterPinChange.contributions).toHaveLength(0);
  });
});
