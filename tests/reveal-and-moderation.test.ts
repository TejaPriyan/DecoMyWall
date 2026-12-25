import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  MESSAGE_FONT_KEYS,
  ORNAMENT_VARIANTS,
  PAPER_STYLE_KEYS,
  TOPPER_KEYS,
} from "@/config/brand";
import {
  InMemoryWallRepository,
  WallService,
} from "@/lib/db/wall-service";
import { InMemoryMediaStorageAdapter } from "@/lib/media/storage";
import { createMemoryRateLimitStore } from "@/lib/security/rate-limit";

async function createTinyJpeg(): Promise<Buffer> {
  return sharp({
    create: {
      width: 48,
      height: 48,
      channels: 3,
      background: { r: 149, g: 137, b: 179 },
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

describe("Reveal Gating, Moderation Modes, Open-When Notes, and DTO Redaction", () => {
  const creatorId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

  it("handles immediate vs creator_approval modes and never exposes pending, hidden, or removed posts to guests", async () => {
    const { service } = createTestHarness();

    const [immediateWall, moderatedWall] = await service.createWalls(creatorId, [
      {
        recipient_display_name: "Iris",
        approval_mode: "immediate",
        visibility_mode: "link_can_view",
      },
      {
        recipient_display_name: "Jules",
        approval_mode: "creator_approval",
        visibility_mode: "link_can_view",
      },
    ]);

    // Immediate wall publishes right away
    const immediateRes = await service.submitGuestContribution(
      immediateWall.random_slug,
      {
        display_name: "Rowan",
        memory_text: "Immediate memory appears right away.",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.70" }
    );
    expect(immediateRes.moderationStatus).toBe("published");

    const immediateGuestView = await service.getGuestWallBySlug(
      immediateWall.random_slug
    );
    expect(immediateGuestView.contributions).toHaveLength(1);

    // Creator-approval wall queues contributions as pending
    const pendingRes = await service.submitGuestContribution(
      moderatedWall.random_slug,
      {
        display_name: "Mina",
        memory_text: "Pending memory awaiting approval.",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.71" }
    );
    expect(pendingRes.moderationStatus).toBe("pending");

    const beforeApproval = await service.getGuestWallBySlug(
      moderatedWall.random_slug
    );
    expect(beforeApproval.contributions).toHaveLength(0);

    // Creator sees pending item in moderation queue and approves it
    const creatorQueue = await service.listCreatorContributions(
      creatorId,
      moderatedWall.id
    );
    expect(creatorQueue).toHaveLength(1);
    expect(creatorQueue[0].moderation_status).toBe("pending");

    await service.moderateContribution(
      creatorId,
      moderatedWall.id,
      pendingRes.contribution.id,
      { moderation_status: "published" }
    );

    const afterApproval = await service.getGuestWallBySlug(
      moderatedWall.random_slug
    );
    expect(afterApproval.contributions).toHaveLength(1);
    expect(afterApproval.contributions[0].memory_text).toBe(
      "Pending memory awaiting approval."
    );

    // Hiding the contribution removes it immediately from guest reads
    await service.moderateContribution(
      creatorId,
      moderatedWall.id,
      pendingRes.contribution.id,
      { moderation_status: "hidden" }
    );
    const afterHide = await service.getGuestWallBySlug(moderatedWall.random_slug);
    expect(afterHide.contributions).toHaveLength(0);

    // Marking as removed also keeps it excluded from guest reads
    await service.moderateContribution(
      creatorId,
      moderatedWall.id,
      pendingRes.contribution.id,
      { moderation_status: "removed" }
    );
    const afterRemove = await service.getGuestWallBySlug(
      moderatedWall.random_slug
    );
    expect(afterRemove.contributions).toHaveLength(0);
  });

  it("redacts open_when_text while open_when_reveal_at is in the future and reveals it after unlock time", async () => {
    const { service } = createTestHarness();
    const beforeUnlock = Date.parse("2026-12-28T10:00:00.000Z");
    const unlockTime = "2027-03-15T08:00:00.000Z";
    const afterUnlock = Date.parse("2027-03-15T08:00:01.000Z");

    const [wall] = await service.createWalls(
      creatorId,
      [{ recipient_display_name: "Sora", visibility_mode: "link_can_view" }],
      { nowMs: beforeUnlock }
    );

    await service.submitGuestContribution(
      wall.random_slug,
      {
        display_name: "Toby",
        open_when_prompt: "Open when you start your new chapter in spring",
        open_when_text: "SECRET-OPEN-WHEN-MESSAGE-NEVER-LEAK-EARLY",
        open_when_reveal_at: unlockTime,
        consent_accepted: true,
      },
      { clientIp: "198.51.100.72", nowMs: beforeUnlock }
    );

    // Before unlock: prompt and locked flag are exposed, open_when_text MUST be null
    const lockedResponse = await service.getGuestWallBySlug(wall.random_slug, {
      nowMs: beforeUnlock,
    });
    expect(lockedResponse.contributions).toHaveLength(1);
    const lockedNote = lockedResponse.contributions[0];
    expect(lockedNote.open_when_prompt).toBe(
      "Open when you start your new chapter in spring"
    );
    expect(lockedNote.is_open_when_locked).toBe(true);
    expect(lockedNote.open_when_text).toBeNull();
    expect(JSON.stringify(lockedResponse)).not.toContain(
      "SECRET-OPEN-WHEN-MESSAGE-NEVER-LEAK-EARLY"
    );

    // After unlock: open_when_text is revealed and is_open_when_locked becomes false
    const unlockedResponse = await service.getGuestWallBySlug(wall.random_slug, {
      nowMs: afterUnlock,
    });
    expect(unlockedResponse.contributions).toHaveLength(1);
    const unlockedNote = unlockedResponse.contributions[0];
    expect(unlockedNote.is_open_when_locked).toBe(false);
    expect(unlockedNote.open_when_text).toBe(
      "SECRET-OPEN-WHEN-MESSAGE-NEVER-LEAK-EARLY"
    );
  });

  it("hides contributions on Surprise Reveal walls until after reveal_at", async () => {
    const { service } = createTestHarness();
    const beforeReveal = Date.parse("2026-12-30T18:00:00.000Z");
    const revealAt = "2027-01-01T00:00:00.000Z";
    const afterReveal = Date.parse("2027-01-01T00:05:00.000Z");

    const [surpriseWall] = await service.createWalls(
      creatorId,
      [
        {
          recipient_display_name: "Avery",
          visibility_mode: "recipient_reveal",
          reveal_at: revealAt,
        },
      ],
      { nowMs: beforeReveal }
    );

    const { token: revealToken } = await service.createWallInvite(
      creatorId,
      surpriseWall.id,
      { role: "recipient_reveal" },
      beforeReveal
    );

    // Contributors can still submit notes before the reveal timestamp
    await service.submitGuestContribution(
      surpriseWall.random_slug,
      {
        display_name: "Lina",
        memory_text: "SURPRISE-SECRET-MEMORY-2026",
        wish_text: "Happy 2027 Avery!",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.73", nowMs: beforeReveal }
    );

    // Before reveal_at: recipient reveal link returns unrevealed state with ZERO contributions
    const beforeRecipientView = await service.getGuestWallByRevealToken(
      revealToken,
      { nowMs: beforeReveal }
    );
    expect(beforeRecipientView.access).toBe("unrevealed");
    expect(beforeRecipientView.isRevealed).toBe(false);
    expect(beforeRecipientView.isRecipientRevealView).toBe(true);
    expect(beforeRecipientView.revealAt).toBe(revealAt);
    expect(beforeRecipientView.contributions).toHaveLength(0);
    expect(JSON.stringify(beforeRecipientView)).not.toContain(
      "SURPRISE-SECRET-MEMORY-2026"
    );

    // After reveal_at: recipient reveal link unlocks and returns the contributions
    const afterRecipientView = await service.getGuestWallByRevealToken(
      revealToken,
      { nowMs: afterReveal }
    );
    expect(afterRecipientView.access).toBe("ok");
    expect(afterRecipientView.isRevealed).toBe(true);
    expect(afterRecipientView.contributions).toHaveLength(1);
    expect(afterRecipientView.contributions[0].memory_text).toBe(
      "SURPRISE-SECRET-MEMORY-2026"
    );
  });

  it("never exposes sensitive private fields in public guest DTOs", async () => {
    const { service, repository } = createTestHarness();
    const nowMs = Date.parse("2026-12-22T12:00:00.000Z");

    const [wall] = await service.createWalls(
      creatorId,
      [
        {
          recipient_display_name: "Milo",
          visibility_mode: "link_can_view",
          pin: "4321",
        },
      ],
      { nowMs }
    );

    const { cookie } = await service.verifyWallPin(wall.random_slug, "4321", {
      clientIp: "198.51.100.80",
      nowMs,
    });

    const jpeg = await createTinyJpeg();
    const submitted = await service.submitGuestContribution(
      wall.random_slug,
      {
        display_name: "Samira",
        memory_text: "A sunny boat ride across the lake.",
        consent_accepted: true,
      },
      {
        clientIp: "198.51.100.80",
        pinCookieValue: cookie.value,
        nowMs,
        files: [
          {
            buffer: jpeg,
            declaredMime: "image/jpeg",
            filename: "lake.jpg",
            altText: "Afternoon sunlight on the lake",
          },
        ],
      }
    );

    // Inject a guest_edit_token_hash on the stored DB record to verify DTO stripping
    const stored = repository.contributions.get(submitted.contribution.id);
    expect(stored).toBeDefined();
    if (stored) {
      stored.guest_edit_token_hash = "sensitive-token-hash-value";
    }

    const guestView = await service.getGuestWallBySlug(wall.random_slug, {
      pinCookieValue: cookie.value,
      nowMs,
    });

    const wallRecord = guestView.wall as unknown as Record<string, unknown>;
    expect(wallRecord).not.toHaveProperty("creator_id");
    expect(wallRecord).not.toHaveProperty("pin_hash");
    expect(wallRecord).not.toHaveProperty("pin_salt");
    expect(wallRecord).not.toHaveProperty("creator_email");
    expect(wallRecord).not.toHaveProperty("email");

    const contribRecord = guestView.contributions[0] as unknown as Record<
      string,
      unknown
    >;
    expect(contribRecord).not.toHaveProperty("contributor_profile_id");
    expect(contribRecord).not.toHaveProperty("guest_edit_token_hash");
    expect(contribRecord).not.toHaveProperty("moderation_status");
    expect(contribRecord).not.toHaveProperty("scheduled_reveal_at");

    const mediaRecord = guestView.contributions[0].media[0] as unknown as Record<
      string,
      unknown
    >;
    expect(mediaRecord).not.toHaveProperty("storage_path");
    expect(mediaRecord).not.toHaveProperty("thumb_storage_path");

    const serialized = JSON.stringify(guestView);
    expect(serialized).not.toContain(creatorId);
    expect(serialized).not.toContain("sensitive-token-hash-value");
    expect(serialized).not.toContain("walls/");
  });

  it("enforces gifts_only default mode: visitors see sealed hanging gifts with redacted messages/media while owner and unlocked reveal unwrap everything", async () => {
    const { service } = createTestHarness();
    const nowMs = Date.parse("2026-12-26T12:00:00.000Z");

    // Default visibility_mode when omitted must be 'gifts_only'
    const [giftsWall] = await service.createWalls(
      creatorId,
      [
        {
          recipient_display_name: "Maya",
          topper_key: "ribbon-bow",
          allow_photos: true,
          allow_anonymous: true,
        },
      ],
      { nowMs }
    );
    expect(giftsWall.visibility_mode).toBe("gifts_only");
    expect(giftsWall.topper_key).toBe("ribbon-bow");

    const jpeg = await createTinyJpeg();

    // 1. Published named gift with photo, memory, wish, plan, and Open-When note
    const pubGift = await service.submitGuestContribution(
      giftsWall.random_slug,
      {
        display_name: "Ari",
        memory_text: "SECRET-MEMORY-ONLY-FOR-MAYA",
        wish_text: "SECRET-WISH-2027-FOR-MAYA",
        shared_plan_text: "SECRET-TINY-PLAN-2027",
        open_when_prompt: "SECRET-OPEN-WHEN-PROMPT",
        open_when_text: "SECRET-OPEN-WHEN-BODY",
        ornament_variant: "strawberry-choco",
        message_font: "handwritten",
        paper_style: "strawberry-polka",
        memory_month: 8,
        consent_accepted: true,
      },
      {
        clientIp: "198.51.100.90",
        nowMs,
        files: [
          {
            buffer: jpeg,
            declaredMime: "image/jpeg",
            filename: "secret-photo.jpg",
            altText: "Private summer picnic photo",
          },
        ],
      }
    );

    // Non-creator submission response on gifts_only MUST itself be sealed (no echoed secrets or signed URLs)
    expect(pubGift.contribution.is_sealed).toBe(true);
    expect(pubGift.contribution.display_name).toBe("Ari");
    expect(pubGift.contribution.memory_text).toBeNull();
    expect(pubGift.contribution.wish_text).toBeNull();
    expect(pubGift.contribution.shared_plan_text).toBeNull();
    expect(pubGift.contribution.open_when_prompt).toBeNull();
    expect(pubGift.contribution.open_when_text).toBeNull();
    expect(pubGift.contribution.media).toEqual([]);
    expect(JSON.stringify(pubGift)).not.toContain("SECRET-MEMORY-ONLY-FOR-MAYA");
    expect(JSON.stringify(pubGift)).not.toContain("storage.yearwoven.invalid");

    // 2. Published anonymous gift
    await service.submitGuestContribution(
      giftsWall.random_slug,
      {
        is_anonymous: true,
        memory_text: "SECRET-ANON-NOTE",
        ornament_variant: "plush-teddy",
        message_font: "diary",
        paper_style: "starry-night",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.91", nowMs }
    );

    // 3. Pending, hidden, and removed contributions must NEVER show up even as sealed gifts
    const hiddenGift = await service.submitGuestContribution(
      giftsWall.random_slug,
      {
        display_name: "HiddenSender",
        memory_text: "SHOULD-NEVER-APPEAR-HIDDEN",
        ornament_variant: "truffle-box",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.92", nowMs }
    );
    await service.moderateContribution(
      creatorId,
      giftsWall.id,
      hiddenGift.contribution.id,
      { moderation_status: "hidden" },
      nowMs
    );

    const pendingGift = await service.submitGuestContribution(
      giftsWall.random_slug,
      {
        display_name: "PendingSender",
        memory_text: "SHOULD-NEVER-APPEAR-PENDING",
        ornament_variant: "hot-cocoa",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.93", nowMs }
    );
    await service.moderateContribution(
      creatorId,
      giftsWall.id,
      pendingGift.contribution.id,
      { moderation_status: "pending" },
      nowMs
    );

    const removedGift = await service.submitGuestContribution(
      giftsWall.random_slug,
      {
        display_name: "RemovedSender",
        memory_text: "SHOULD-NEVER-APPEAR-REMOVED",
        ornament_variant: "snowglobe",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.94", nowMs }
    );
    await service.moderateContribution(
      creatorId,
      giftsWall.id,
      removedGift.contribution.id,
      { moderation_status: "removed" },
      nowMs
    );

    // Non-owner visitor view: sees 2 published hanging gifts ONLY, strictly sealed
    const visitorView = await service.getGuestWallBySlug(giftsWall.random_slug, {
      viewerUserId: null,
      nowMs,
    });
    expect(visitorView.access).toBe("ok");
    expect(visitorView.isCreator).toBe(false);
    expect(visitorView.contributions).toHaveLength(2);

    const visitorJson = JSON.stringify(visitorView);
    expect(visitorJson).not.toContain("SECRET-MEMORY-ONLY-FOR-MAYA");
    expect(visitorJson).not.toContain("SECRET-WISH-2027-FOR-MAYA");
    expect(visitorJson).not.toContain("SECRET-TINY-PLAN-2027");
    expect(visitorJson).not.toContain("SECRET-OPEN-WHEN-PROMPT");
    expect(visitorJson).not.toContain("SECRET-OPEN-WHEN-BODY");
    expect(visitorJson).not.toContain("SECRET-ANON-NOTE");
    expect(visitorJson).not.toContain("HiddenSender");
    expect(visitorJson).not.toContain("PendingSender");
    expect(visitorJson).not.toContain("RemovedSender");
    expect(visitorJson).not.toContain("storage.yearwoven.invalid");

    const ariSealed = visitorView.contributions.find(
      (c) => c.id === pubGift.contribution.id
    );
    expect(ariSealed).toBeDefined();
    expect(ariSealed?.is_sealed).toBe(true);
    expect(ariSealed?.display_name).toBe("Ari");
    expect(ariSealed?.ornament_variant).toBe("strawberry-choco");
    expect(ariSealed?.message_font).toBe("handwritten");
    expect(ariSealed?.paper_style).toBe("strawberry-polka");
    expect(ariSealed?.memory_text).toBeNull();
    expect(ariSealed?.wish_text).toBeNull();
    expect(ariSealed?.shared_plan_text).toBeNull();
    expect(ariSealed?.open_when_prompt).toBeNull();
    expect(ariSealed?.open_when_text).toBeNull();
    expect(ariSealed?.open_when_reveal_at).toBeNull();
    expect(ariSealed?.media).toEqual([]);

    const anonSealed = visitorView.contributions.find((c) => c.is_anonymous);
    expect(anonSealed?.is_sealed).toBe(true);
    expect(anonSealed?.display_name).toBe("Secret friend");
    expect(anonSealed?.ornament_variant).toBe("plush-teddy");
    expect(anonSealed?.memory_text).toBeNull();

    // Authenticated owner (creator) view: unsealed with full messages, fonts, papers, and signed photo URLs
    const ownerView = await service.getGuestWallBySlug(giftsWall.random_slug, {
      viewerUserId: creatorId,
      nowMs,
    });
    expect(ownerView.access).toBe("ok");
    expect(ownerView.isCreator).toBe(true);
    expect(ownerView.contributions).toHaveLength(2);

    const ariUnwrapped = ownerView.contributions.find(
      (c) => c.id === pubGift.contribution.id
    );
    expect(ariUnwrapped?.is_sealed).toBe(false);
    expect(ariUnwrapped?.memory_text).toBe("SECRET-MEMORY-ONLY-FOR-MAYA");
    expect(ariUnwrapped?.wish_text).toBe("SECRET-WISH-2027-FOR-MAYA");
    expect(ariUnwrapped?.shared_plan_text).toBe("SECRET-TINY-PLAN-2027");
    expect(ariUnwrapped?.open_when_prompt).toBe("SECRET-OPEN-WHEN-PROMPT");
    expect(ariUnwrapped?.open_when_text).toBe("SECRET-OPEN-WHEN-BODY");
    expect(ariUnwrapped?.message_font).toBe("handwritten");
    expect(ariUnwrapped?.paper_style).toBe("strawberry-polka");
    expect(ariUnwrapped?.media).toHaveLength(1);
    expect(ariUnwrapped?.media[0].url).toContain("expiresIn=900");

    // Unlocked recipient reveal link on the same gifts_only wall also unwraps all gifts
    const { token: revealToken } = await service.createWallInvite(
      creatorId,
      giftsWall.id,
      { role: "recipient_reveal" },
      nowMs
    );
    const revealView = await service.getGuestWallByRevealToken(revealToken, {
      viewerUserId: null,
      nowMs,
    });
    expect(revealView.access).toBe("ok");
    expect(revealView.isRecipientRevealView).toBe(true);
    expect(revealView.contributions).toHaveLength(2);
    const revealedAri = revealView.contributions.find(
      (c) => c.id === pubGift.contribution.id
    );
    expect(revealedAri?.is_sealed).toBe(false);
    expect(revealedAri?.memory_text).toBe("SECRET-MEMORY-ONLY-FOR-MAYA");
    expect(revealedAri?.media).toHaveLength(1);

    // Owner submitting on their own gifts_only wall receives an unsealed DTO directly
    const creatorPost = await service.submitGuestContribution(
      giftsWall.random_slug,
      {
        display_name: "Host",
        memory_text: "CREATOR-OWN-NOTE-ON-GIFTS-ONLY",
        ornament_variant: "crystal-bunny",
        consent_accepted: true,
      },
      {
        viewerUserId: creatorId,
        clientIp: "198.51.100.95",
        nowMs,
      }
    );
    expect(creatorPost.contribution.is_sealed).toBe(false);
    expect(creatorPost.contribution.memory_text).toBe(
      "CREATOR-OWN-NOTE-ON-GIFTS-ONLY"
    );
  });

  it("validates and persists all 32 free cute/shining ornament charms and floor gift boxes, 5 message fonts, 5 stationery papers, and 6 free toppers", async () => {
    const { service } = createTestHarness();
    const nowMs = Date.parse("2026-12-27T10:00:00.000Z");

    expect(ORNAMENT_VARIANTS).toHaveLength(32);
    expect(MESSAGE_FONT_KEYS).toHaveLength(5);
    expect(PAPER_STYLE_KEYS).toHaveLength(5);
    expect(TOPPER_KEYS).toHaveLength(6);

    // Verify all 6 toppers persist cleanly across walls
    const createdToppers: string[] = [];
    for (const topper of TOPPER_KEYS) {
      const [w] = await service.createWalls(
        creatorId,
        [
          {
            recipient_display_name: `Friend-${topper}`,
            topper_key: topper,
            visibility_mode: "link_can_view",
          },
        ],
        { nowMs }
      );
      expect(w.topper_key).toBe(topper);
      createdToppers.push(w.topper_key ?? "");
    }
    expect(createdToppers).toEqual([...TOPPER_KEYS]);

    // Verify all 32 charms & gift boxes, 5 message fonts, and 5 stationery papers persist cleanly on contributions
    const [charmWall] = await service.createWalls(
      creatorId,
      [
        {
          recipient_display_name: "CharmTester",
          visibility_mode: "link_can_view",
          topper_key: "snow-globe",
        },
      ],
      { nowMs }
    );

    for (let i = 0; i < ORNAMENT_VARIANTS.length; i += 1) {
      const ornament = ORNAMENT_VARIANTS[i];
      const font = MESSAGE_FONT_KEYS[i % MESSAGE_FONT_KEYS.length];
      const paper = PAPER_STYLE_KEYS[i % PAPER_STYLE_KEYS.length];

      const submitted = await service.submitGuestContribution(
        charmWall.random_slug,
        {
          display_name: `Friend ${i + 1}`,
          memory_text: `Memory with ${ornament}`,
          ornament_variant: ornament,
          message_font: font,
          paper_style: paper,
          consent_accepted: true,
        },
        {
          // Use distinct IPs to avoid hitting contribution rate limit while testing all 32 charms
          clientIp: `198.51.100.${100 + i}`,
          nowMs,
        }
      );

      expect(submitted.contribution.ornament_variant).toBe(ornament);
      expect(submitted.contribution.message_font).toBe(font);
      expect(submitted.contribution.paper_style).toBe(paper);
    }

    const loaded = await service.getGuestWallBySlug(charmWall.random_slug, {
      nowMs,
    });
    expect(loaded.wall.topper_key).toBe("snow-globe");
    expect(loaded.contributions).toHaveLength(32);
    expect(
      new Set(loaded.contributions.map((c) => c.ornament_variant))
    ).toEqual(new Set(ORNAMENT_VARIANTS));
    expect(new Set(loaded.contributions.map((c) => c.message_font))).toEqual(
      new Set(MESSAGE_FONT_KEYS)
    );
    expect(new Set(loaded.contributions.map((c) => c.paper_style))).toEqual(
      new Set(PAPER_STYLE_KEYS)
    );
  });

  it("supports wall-wide Secret names with per-gift Show Name overrides while keeping all real names visible to the creator", async () => {
    const { service } = createTestHarness();
    const nowMs = Date.parse("2026-12-25T00:00:00.000Z");

    const [wall] = await service.createWalls(
      creatorId,
      [
        {
          recipient_display_name: "Teja",
          visibility_mode: "gifts_only",
          approval_mode: "immediate",
          allow_anonymous: true,
        },
      ],
      { nowMs }
    );

    const priya = await service.submitGuestContribution(
      wall.random_slug,
      {
        display_name: "Priya",
        is_anonymous: false,
        memory_text: "Best year ever!",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.1", nowMs }
    );
    const ari = await service.submitGuestContribution(
      wall.random_slug,
      {
        display_name: "Ari",
        is_anonymous: false,
        memory_text: "Happy 2027!",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.2", nowMs }
    );
    const trulyAnon = await service.submitGuestContribution(
      wall.random_slug,
      {
        is_anonymous: true,
        memory_text: "From a mystery admirer",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.3", nowMs }
    );

    // 1. Creator turns wall-wide Hide sender names ON
    await service.updateWall(
      creatorId,
      wall.id,
      { hide_sender_names_from_visitors: true },
      nowMs
    );

    const visitorAllSecret = await service.getGuestWallBySlug(wall.random_slug, { nowMs });
    expect(visitorAllSecret.contributions.every((c) => c.is_anonymous)).toBe(true);
    expect(visitorAllSecret.contributions.every((c) => c.display_name === "Secret friend")).toBe(true);

    // Creator still sees Priya & Ari's real names
    const ownerAllSecret = await service.getGuestWallBySlug(wall.random_slug, {
      viewerUserId: creatorId,
      nowMs,
    });
    expect(ownerAllSecret.contributions.find((c) => c.id === priya.contribution.id)?.display_name).toBe("Priya");
    expect(ownerAllSecret.contributions.find((c) => c.id === ari.contribution.id)?.display_name).toBe("Ari");
    expect(ownerAllSecret.contributions.find((c) => c.id === trulyAnon.contribution.id)?.display_name).toBeNull();

    // 2. Even while wall-wide Secret is STILL ON, creator taps "Show name" on Priya
    await service.moderateContribution(
      creatorId,
      wall.id,
      priya.contribution.id,
      { is_anonymous: false },
      nowMs
    );

    const visitorWithPriyaVisible = await service.getGuestWallBySlug(wall.random_slug, { nowMs });
    expect(visitorWithPriyaVisible.contributions.find((c) => c.id === priya.contribution.id)?.display_name).toBe("Priya");
    expect(visitorWithPriyaVisible.contributions.find((c) => c.id === priya.contribution.id)?.is_anonymous).toBe(false);
    expect(visitorWithPriyaVisible.contributions.find((c) => c.id === ari.contribution.id)?.display_name).toBe("Secret friend");
    expect(visitorWithPriyaVisible.contributions.find((c) => c.id === ari.contribution.id)?.is_anonymous).toBe(true);

    // 3. New gift submitted by Rohan while wall-wide Secret is ON defaults to Secret for visitors, real name for creator
    const rohan = await service.submitGuestContribution(
      wall.random_slug,
      {
        display_name: "Rohan",
        is_anonymous: false,
        memory_text: "Cheers!",
        consent_accepted: true,
      },
      { clientIp: "198.51.100.4", nowMs }
    );
    const visitorAfterRohan = await service.getGuestWallBySlug(wall.random_slug, { nowMs });
    expect(visitorAfterRohan.contributions.find((c) => c.id === rohan.contribution.id)?.display_name).toBe("Secret friend");
    const ownerAfterRohan = await service.getGuestWallBySlug(wall.random_slug, {
      viewerUserId: creatorId,
      nowMs,
    });
    expect(ownerAfterRohan.contributions.find((c) => c.id === rohan.contribution.id)?.display_name).toBe("Rohan");

    // 4. Turning wall-wide OFF restores all named gifts while keeping truly anonymous guests anonymous
    await service.updateWall(
      creatorId,
      wall.id,
      { hide_sender_names_from_visitors: false },
      nowMs
    );
    const visitorAfterOff = await service.getGuestWallBySlug(wall.random_slug, { nowMs });
    expect(visitorAfterOff.contributions.find((c) => c.id === priya.contribution.id)?.display_name).toBe("Priya");
    expect(visitorAfterOff.contributions.find((c) => c.id === ari.contribution.id)?.display_name).toBe("Ari");
    expect(visitorAfterOff.contributions.find((c) => c.id === rohan.contribution.id)?.display_name).toBe("Rohan");
    expect(visitorAfterOff.contributions.find((c) => c.id === trulyAnon.contribution.id)?.display_name).toBe("Secret friend");
  });
});
