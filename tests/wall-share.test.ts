import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  contributorInvite,
  getSceneShareLabel,
} from "@/config/brand";
import {
  buildWallShareCopy,
  getSceneShareWord,
  renderWallShareOgImage,
} from "@/lib/seo/wall-share";
import { generateMetadata as generateWallMetadata } from "@/app/w/[slug]/page";
import { generateMetadata as generateContributeMetadata } from "@/app/w/[slug]/contribute/page";
import { generateMetadata as generateRevealMetadata } from "@/app/reveal/[token]/page";

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const ROOT = process.cwd();

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function getImageUrls(images: unknown): string[] {
  if (!images) return [];
  const list = Array.isArray(images) ? images : [images];
  return list
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "url" in item) {
        return String((item as { url: unknown }).url);
      }
      return "";
    })
    .filter(Boolean);
}

describe("scene share vocabulary and contributor invite", () => {
  it("maps wish_tree, memory_wall, and constellation to exact share words and labels", () => {
    expect(getSceneShareWord("wish_tree")).toBe("Wish Tree");
    expect(getSceneShareWord("memory_wall")).toBe("Cozy Wall");
    expect(getSceneShareWord("constellation")).toBe("Gift House");

    expect(getSceneShareLabel("wish_tree")).toBe("Wish Tree");
    expect(getSceneShareLabel("memory_wall")).toBe("Cozy Wall");
    expect(getSceneShareLabel("constellation")).toBe("Gift House");
    expect(getSceneShareLabel()).toBe("wall");
  });

  it("formats scene-aware contributor invites and default 2-arg call without emojis", () => {
    const url = "https://decomywall.vercel.app/w/slug123";

    const wishTreeInvite = contributorInvite("Maya", url, "wish_tree");
    expect(wishTreeInvite).toContain("Deco my Wish Tree & send me gifts");
    expect(wishTreeInvite).toContain("Maya");
    expect(wishTreeInvite).toContain(url);
    expect(EMOJI_REGEX.test(wishTreeInvite)).toBe(false);

    const memoryWallInvite = contributorInvite("Maya", url, "memory_wall");
    expect(memoryWallInvite).toContain("Deco my Cozy Wall & send me gifts");
    expect(memoryWallInvite).toContain("Cozy Wall");
    expect(memoryWallInvite).toContain("Maya");
    expect(memoryWallInvite).toContain(url);
    expect(EMOJI_REGEX.test(memoryWallInvite)).toBe(false);

    const constellationInvite = contributorInvite("Maya", url, "constellation");
    expect(constellationInvite).toContain("Deco my Gift House & send me gifts");
    expect(constellationInvite).toContain("Gift House");
    expect(constellationInvite).toContain("Maya");
    expect(constellationInvite).toContain(url);
    expect(EMOJI_REGEX.test(constellationInvite)).toBe(false);

    const defaultInvite = contributorInvite("Maya", url);
    expect(defaultInvite).toContain("Deco my wall & send me gifts");
    expect(defaultInvite).toContain("Maya");
    expect(defaultInvite).toContain(url);
    expect(EMOJI_REGEX.test(defaultInvite)).toBe(false);
  });
});

describe("buildWallShareCopy", () => {
  it("generates distinct share copy for wall, contribute, and reveal modes", () => {
    const wallCopy = buildWallShareCopy({
      recipientDisplayName: "Maya",
      layoutKey: "wish_tree",
      mode: "wall",
      isOpaque: false,
    });
    expect(wallCopy.isOpaque).toBe(false);
    expect(wallCopy.sceneName).toBe("Wish Tree");
    expect(wallCopy.title).toContain("Maya");
    expect(wallCopy.title).toContain("Wish Tree");
    expect(wallCopy.description).toContain("Maya");
    expect(wallCopy.description).toContain("Wish Tree");
    expect(EMOJI_REGEX.test(`${wallCopy.title} ${wallCopy.description}`)).toBe(false);

    const contributeCopy = buildWallShareCopy({
      recipientDisplayName: "Sam",
      layoutKey: "memory_wall",
      mode: "contribute",
      isOpaque: false,
    });
    expect(contributeCopy.isOpaque).toBe(false);
    expect(contributeCopy.sceneName).toBe("Cozy Wall");
    expect(contributeCopy.title).toContain("Sam");
    expect(contributeCopy.title).toContain("Cozy Wall");
    expect(contributeCopy.description).toContain("Sam");
    expect(contributeCopy.description).toContain("Cozy Wall");
    expect(EMOJI_REGEX.test(`${contributeCopy.title} ${contributeCopy.description}`)).toBe(false);

    const revealCopy = buildWallShareCopy({
      recipientDisplayName: "Jordan",
      layoutKey: "constellation",
      mode: "reveal",
      isOpaque: false,
    });
    expect(revealCopy.isOpaque).toBe(false);
    expect(revealCopy.sceneName).toBe("Gift House");
    expect(revealCopy.title).toContain("Jordan");
    expect(revealCopy.title).toContain("Gift House");
    expect(revealCopy.title).toContain("Surprise Reveal");
    expect(revealCopy.description).toContain("Gift House");
    expect(EMOJI_REGEX.test(`${revealCopy.title} ${revealCopy.description}`)).toBe(false);
  });

  it("never leaks recipientDisplayName when isOpaque is true across modes", () => {
    const secretName = "HiddenRecipientDisplayNameXYZ";

    for (const mode of ["wall", "contribute", "reveal"] as const) {
      const copy = buildWallShareCopy({
        recipientDisplayName: secretName,
        layoutKey: "constellation",
        mode,
        isOpaque: true,
      });

      expect(copy.isOpaque).toBe(true);
      expect(copy.title).not.toContain(secretName);
      expect(copy.description).not.toContain(secretName);
      expect(copy.sceneName).not.toContain(secretName);
      expect(copy.title).toBe("Deco My Wall — Private 2026 Keepsake");
      expect(copy.description).toBe("Open this Yearwoven keepsake link.");
    }
  });
});

describe("renderWallShareOgImage", () => {
  it("renders valid PNG responses for all three scenes and opaque mode", async () => {
    const cases = [
      {
        recipientName: "Maya",
        layoutKey: "wish_tree" as const,
        mode: "wall" as const,
        isOpaque: false,
      },
      {
        recipientName: "Sam",
        layoutKey: "memory_wall" as const,
        mode: "contribute" as const,
        isOpaque: false,
      },
      {
        recipientName: "Jordan",
        layoutKey: "constellation" as const,
        mode: "reveal" as const,
        isOpaque: false,
      },
      {
        recipientName: "SecretNameShouldNotFail",
        layoutKey: "wish_tree" as const,
        mode: "wall" as const,
        isOpaque: true,
      },
    ];

    for (const preview of cases) {
      const response = await renderWallShareOgImage(preview);
      expect(response).toBeInstanceOf(Response);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("image/png");

      const bytes = new Uint8Array(await response.arrayBuffer());
      expect(bytes.length).toBeGreaterThan(100);
      expect(bytes[0]).toBe(0x89);
      expect(bytes[1]).toBe(0x50);
      expect(bytes[2]).toBe(0x4e);
      expect(bytes[3]).toBe(0x47);
    }
  });
});

describe("wall, contribute, and reveal generateMetadata", () => {
  it("preserves noindex/nofollow while populating openGraph and twitter images", async () => {
    const slug = "test-wall-slug-9876543210";
    const token = "test-reveal-token-9876543210";

    const wallMeta = await generateWallMetadata({
      params: Promise.resolve({ slug }),
    });
    expect(wallMeta.robots).toEqual({ index: false, follow: false });
    const wallOgImages = getImageUrls(wallMeta.openGraph?.images);
    const wallTwitterImages = getImageUrls(wallMeta.twitter?.images);
    expect(wallOgImages).toContain(`/w/${slug}/opengraph-image`);
    expect(wallTwitterImages).toContain(`/w/${slug}/twitter-image`);

    const contributeMeta = await generateContributeMetadata({
      params: Promise.resolve({ slug }),
    });
    expect(contributeMeta.robots).toEqual({ index: false, follow: false });
    const contributeOgImages = getImageUrls(contributeMeta.openGraph?.images);
    const contributeTwitterImages = getImageUrls(contributeMeta.twitter?.images);
    expect(contributeOgImages).toContain(`/w/${slug}/contribute/opengraph-image`);
    expect(contributeTwitterImages).toContain(`/w/${slug}/contribute/twitter-image`);

    const revealMeta = await generateRevealMetadata({
      params: Promise.resolve({ token }),
    });
    expect(revealMeta.robots).toEqual({ index: false, follow: false });
    const revealOgImages = getImageUrls(revealMeta.openGraph?.images);
    const revealTwitterImages = getImageUrls(revealMeta.twitter?.images);
    expect(revealOgImages).toContain(`/reveal/${token}/opengraph-image`);
    expect(revealTwitterImages).toContain(`/reveal/${token}/twitter-image`);
  });
});

describe("SharePreviewBanner wiring contracts", () => {
  it("points SharePreviewBanner to /opengraph-image and wires it into wizard, wall modal, and dashboard", () => {
    const bannerSource = readSource("src/components/wall/SharePreviewBanner.tsx");
    expect(bannerSource).toContain("/opengraph-image");
    expect(bannerSource).toContain("`/w/${encodeURIComponent(slug)}/opengraph-image`");

    const wizardSource = readSource("src/components/wizard/ShareCreatedWallsStep.tsx");
    expect(wizardSource).toContain("SharePreviewBanner");
    expect(wizardSource).toContain("<SharePreviewBanner");

    const modalSource = readSource("src/components/wall/ShareWallModal.tsx");
    expect(modalSource).toContain("SharePreviewBanner");
    expect(modalSource).toContain("<SharePreviewBanner");

    const dashboardSource = readSource("src/components/dashboard/DashboardClient.tsx");
    expect(dashboardSource).toContain("SharePreviewBanner");
    expect(dashboardSource).toContain("<SharePreviewBanner");
  });
});
