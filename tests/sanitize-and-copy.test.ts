import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  BRAND_MOTTO,
  BRAND_NAME,
  BRAND_TAGLINE,
  CONTRIBUTION_CONSENT_NOTICE,
  CONTRIBUTOR_INVITE_TEMPLATE,
  GIFTS_ONLY_CONSENT_NOTICE,
  MESSAGE_FONTS,
  ORNAMENTS,
  PAPER_STYLES,
  RECIPIENT_REVEAL_TEMPLATE,
  SAMPLE_PROMPTS,
  TOPPERS,
  contributorInvite,
  recipientReveal,
} from "@/config/brand";
import {
  createWallSchema,
  guestContributionSchema,
  sanitizePlainText,
  sanitizeSingleLineText,
  stripHtmlAndControlChars,
} from "@/lib/security/sanitize";

const EMOJI_PATTERN =
  /(?:[\u00A9\u00AE\u2122]\uFE0F|(?!\u00A9|\u00AE|\u2122)\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u20E3)/u;

describe("Sanitization, Brand Copy Templates, and Search Engine Exclusion", () => {
  it("strips script/style/iframe blocks, HTML tags, javascript: URLs, and control/bidi characters", () => {
    const xssPayload =
      'Hello <script>alert("xss")</script><b>world</b><img src=x onerror=alert(1)> javascript:alert(2)\u0000\u202E!';
    const cleaned = stripHtmlAndControlChars(xssPayload);

    expect(cleaned).not.toContain("<script");
    expect(cleaned).not.toContain("alert(\"xss\")");
    expect(cleaned).not.toContain("<b>");
    expect(cleaned).not.toContain("<img");
    expect(cleaned).not.toContain("onerror");
    expect(cleaned.toLowerCase()).not.toContain("javascript:");
    expect(cleaned).not.toContain("\u0000");
    expect(cleaned).not.toContain("\u202E");
    expect(cleaned).toContain("Hello");
    expect(cleaned).toContain("world");

    const singleLine = sanitizeSingleLineText("  Line 1\n\t<b>Line 2</b>  ");
    expect(singleLine).toBe("Line 1 Line 2");

    // Empty or pure-script input sanitizes to null
    expect(sanitizePlainText("<script>evil()</script>")).toBeNull();
  });

  it("sanitizes wall creation and guest contribution inputs via Zod schemas", () => {
    const wallParsed = createWallSchema.parse({
      recipient_display_name: "<b>Maya Lin</b>",
      title: "<script>bad()</script>Moments for Maya",
    });
    expect(wallParsed.recipient_display_name).toBe("Maya Lin");
    expect(wallParsed.title).toBe("Moments for Maya");

    const contribParsed = guestContributionSchema.parse({
      display_name: "<i>Devon</i>",
      memory_text: "Loved our trip!<iframe src='https://evil.example'></iframe>",
      wish_text: "Peaceful 2027",
      consent_accepted: true,
    });
    expect(contribParsed.display_name).toBe("Devon");
    expect(contribParsed.memory_text).toBe("Loved our trip!");
    expect(contribParsed.contribution_type).toBe("both");
  });

  it("provides emoji-free brand config templates and injects [name] and [link] properly", () => {
    expect(BRAND_NAME).toBe("Yearwoven");
    expect(BRAND_MOTTO).toBe("Deco My Wall");
    expect(BRAND_TAGLINE).toBe(
      "The moments we made in 2026, the wishes we carry into 2027."
    );
    expect(CONTRIBUTION_CONSENT_NOTICE).toBe(
      "Your contribution will be visible to people who have access to this wall once it is published. Only share text or photos you have permission to share."
    );
    expect(ORNAMENTS).toHaveLength(32);
    expect(ORNAMENTS.every((o) => o.isFree === true)).toBe(true);
    expect(TOPPERS).toHaveLength(6);

    for (const text of [
      BRAND_NAME,
      BRAND_MOTTO,
      BRAND_TAGLINE,
      CONTRIBUTION_CONSENT_NOTICE,
      GIFTS_ONLY_CONSENT_NOTICE,
      CONTRIBUTOR_INVITE_TEMPLATE,
      RECIPIENT_REVEAL_TEMPLATE,
      ...SAMPLE_PROMPTS,
      ...ORNAMENTS.flatMap((o) => [o.label, o.description]),
      ...TOPPERS.map((t) => t.label),
      ...MESSAGE_FONTS.flatMap((f) => [f.label, f.sampleText]),
      ...PAPER_STYLES.map((p) => p.label),
    ]) {
      expect(EMOJI_PATTERN.test(text), `Unexpected emoji in: ${text}`).toBe(
        false
      );
    }

    const invite = contributorInvite(
      "Maya",
      "https://yearwoven.example/w/abc123"
    );
    expect(invite).toContain("Maya");
    expect(invite).toContain("https://yearwoven.example/w/abc123");
    expect(invite).not.toContain("[name]");
    expect(invite).not.toContain("[link]");
    expect(EMOJI_PATTERN.test(invite)).toBe(false);

    const reveal = recipientReveal("https://yearwoven.example/reveal/tok456");
    expect(reveal).toContain("https://yearwoven.example/reveal/tok456");
    expect(reveal).not.toContain("[link]");
    expect(EMOJI_PATTERN.test(reveal)).toBe(false);
  });

  it("excludes personal wall, reveal, dashboard, and API routes from robots.ts and sitemap.ts", () => {
    const robotsConfig = robots();
    const rules = Array.isArray(robotsConfig.rules)
      ? robotsConfig.rules
      : [robotsConfig.rules];
    const allDisallowed = rules.flatMap((r) =>
      Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []
    );

    expect(allDisallowed).toContain("/w/");
    expect(allDisallowed).toContain("/reveal/");
    expect(allDisallowed).toContain("/dashboard");
    expect(allDisallowed).toContain("/api/");

    const sitemapEntries = sitemap();
    const paths = sitemapEntries.map((entry) => new URL(entry.url).pathname);

    expect(paths).toContain("/");
    expect(paths).toContain("/sample");
    expect(paths).toContain("/privacy");
    for (const p of paths) {
      expect(p.startsWith("/w/")).toBe(false);
      expect(p.startsWith("/reveal/")).toBe(false);
      expect(p.startsWith("/dashboard")).toBe(false);
      expect(p.startsWith("/api/")).toBe(false);
    }
  });

  it("includes all 4 generated 3D cute PNG assets in public/assets/cute/ with valid PNG headers", () => {
    const root = path.resolve(__dirname, "..");
    const pngSignature = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const requiredAssets = [
      "wish-tree-3d.png",
      "cozy-wall-3d.png",
      "cozy-house-3d.png",
      "gift-showcase-3d.png",
    ];

    for (const file of requiredAssets) {
      const fullPath = path.join(root, "public", "assets", "cute", file);
      expect(fs.existsSync(fullPath), `Missing 3D cute asset: ${file}`).toBe(
        true
      );
      const buf = fs.readFileSync(fullPath);
      expect(buf.byteLength).toBeGreaterThan(1024);
      expect(buf.subarray(0, 8).equals(pngSignature)).toBe(true);
    }

    // Replaced V2 asset must not remain on disk
    expect(
      fs.existsSync(path.join(root, "public", "assets", "cute", "night-window-3d.png"))
    ).toBe(false);
  });
});
