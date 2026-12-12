import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  FAQ_ITEMS,
  PUBLIC_SEO_KEYWORDS,
  buildHomeJsonLd,
  buildPrivacyJsonLd,
  buildSampleJsonLd,
  getMetadataBase,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";

const ROOT = path.resolve(__dirname, "..");

const EMOJI_PATTERN =
  /(?:[\u00A9\u00AE\u2122]\uFE0F|(?!\u00A9|\u00AE|\u2122)\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u20E3)/u;

describe("SEO, AEO, GEO, Manifest, and Repository Docs", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const originalVercelUrl = process.env.VERCEL_URL;
  const originalCfUrl = process.env.CF_PAGES_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;

    if (originalVercelUrl === undefined) delete process.env.VERCEL_URL;
    else process.env.VERCEL_URL = originalVercelUrl;

    if (originalCfUrl === undefined) delete process.env.CF_PAGES_URL;
    else process.env.CF_PAGES_URL = originalCfUrl;
  });

  it("resolves site URL safely across env fallbacks and escapes XSS sequences in JSON-LD", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_URL;
    delete process.env.CF_PAGES_URL;
    expect(getSiteUrl()).toBe("http://localhost:3000");

    process.env.VERCEL_URL = "deco-my-wall.vercel.app/";
    expect(getSiteUrl()).toBe("https://deco-my-wall.vercel.app");

    delete process.env.VERCEL_URL;
    process.env.CF_PAGES_URL = "decomywall.pages.dev";
    expect(getSiteUrl()).toBe("https://decomywall.pages.dev");

    process.env.NEXT_PUBLIC_SITE_URL = "https://decomywall.example.com///";
    expect(getSiteUrl()).toBe("https://decomywall.example.com");
    expect(getMetadataBase().toString()).toBe("https://decomywall.example.com/");

    expect(PUBLIC_SEO_KEYWORDS).toContain("Yearwoven");
    expect(PUBLIC_SEO_KEYWORDS).toContain("Deco My Wall");
    expect(PUBLIC_SEO_KEYWORDS.every((k) => !EMOJI_PATTERN.test(k))).toBe(true);

    const dangerous = {
      text: "</script><script>alert('xss')</script>&\u2028\u2029",
    };
    const serialized = serializeJsonLd(dangerous);
    expect(serialized).not.toContain("<script>");
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
    expect(serialized).toContain("\\u2028");
    expect(serialized).toContain("\\u2029");
  });

  it("builds valid Schema.org JSON-LD graphs for Home, Sample, and Privacy with $0 WebApplication offer and synced FAQPage", () => {
    const siteUrl = "https://decomywall.example.com";
    const homeGraph = (buildHomeJsonLd(siteUrl)["@graph"] ?? []) as Array<
      Record<string, unknown>
    >;
    const sampleGraph = (buildSampleJsonLd(siteUrl)["@graph"] ?? []) as Array<
      Record<string, unknown>
    >;
    const privacyGraph = (buildPrivacyJsonLd(siteUrl)["@graph"] ?? []) as Array<
      Record<string, unknown>
    >;

    const findType = (
      graph: Array<Record<string, unknown>>,
      type: string
    ) => graph.find((node) => node["@type"] === type);

    expect(findType(homeGraph, "WebSite")).toBeDefined();
    expect(findType(homeGraph, "Organization")).toBeDefined();
    expect(findType(homeGraph, "HowTo")).toBeDefined();
    expect(findType(homeGraph, "BreadcrumbList")).toBeDefined();

    const webApp = findType(homeGraph, "WebApplication");
    expect(webApp).toBeDefined();
    expect(webApp?.offers).toEqual({
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    });

    const homeFaq = findType(homeGraph, "FAQPage");
    expect(homeFaq).toBeDefined();
    const homeFaqEntities = (homeFaq?.mainEntity ?? []) as Array<{
      name: string;
      acceptedAnswer: { text: string };
    }>;
    expect(homeFaqEntities).toHaveLength(FAQ_ITEMS.length);
    for (let i = 0; i < FAQ_ITEMS.length; i += 1) {
      expect(homeFaqEntities[i].name).toBe(FAQ_ITEMS[i].question);
      expect(homeFaqEntities[i].acceptedAnswer.text).toBe(FAQ_ITEMS[i].answer);
      expect(EMOJI_PATTERN.test(FAQ_ITEMS[i].question)).toBe(false);
      expect(EMOJI_PATTERN.test(FAQ_ITEMS[i].answer)).toBe(false);
    }

    expect(findType(sampleGraph, "WebPage")?.url).toBe(`${siteUrl}/sample`);
    expect(findType(sampleGraph, "BreadcrumbList")).toBeDefined();

    expect(findType(privacyGraph, "WebPage")?.url).toBe(`${siteUrl}/privacy`);
    expect(findType(privacyGraph, "FAQPage")).toBeDefined();
    expect(findType(privacyGraph, "BreadcrumbList")).toBeDefined();
  });

  it("configures robots.txt for AI and search crawlers on public routes while disallowing all private routes", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

    const expectedBots = [
      "*",
      "GPTBot",
      "OAI-SearchBot",
      "ChatGPT-User",
      "ClaudeBot",
      "PerplexityBot",
      "Google-Extended",
      "Googlebot",
      "Bingbot",
    ];

    for (const bot of expectedBots) {
      const rule = rules.find((r) => r.userAgent === bot);
      expect(rule, `Missing robots rule for ${bot}`).toBeDefined();

      const allowed = Array.isArray(rule?.allow)
        ? rule.allow
        : rule?.allow
          ? [rule.allow]
          : [];
      const disallowed = Array.isArray(rule?.disallow)
        ? rule.disallow
        : rule?.disallow
          ? [rule.disallow]
          : [];

      expect(allowed).toEqual(
        expect.arrayContaining(["/", "/sample", "/privacy", "/llms.txt", "/llms-full.txt"])
      );
      expect(disallowed).toEqual(
        expect.arrayContaining([
          "/w/",
          "/reveal/",
          "/dashboard",
          "/api/",
          "/auth",
          "/create",
        ])
      );
    }

    const sitemapEntries = sitemap();
    expect(sitemapEntries.map((s) => new URL(s.url).pathname)).toEqual([
      "/",
      "/sample",
      "/privacy",
    ]);
  });

  it("generates a valid PWA manifest with #0b2522 theme colors, SVG icons, and zero emojis", () => {
    const m = manifest();
    expect(m.name).toBe("Yearwoven — Deco My Wall");
    expect(m.short_name).toBe("Deco My Wall");
    expect(m.background_color).toBe("#0b2522");
    expect(m.theme_color).toBe("#0b2522");
    expect(m.start_url).toBe("/");
    expect(m.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/favicon.svg", type: "image/svg+xml" }),
        expect.objectContaining({ src: "/apple-icon.svg", type: "image/svg+xml" }),
      ])
    );
    expect(EMOJI_PATTERN.test(JSON.stringify(m))).toBe(false);
  });

  it("includes clean public/llms*.txt, LICENSE, SECURITY.md, CONTRIBUTING.md, docs/DEPLOYMENT.md, and CI workflow without emojis or leaked secrets", () => {
    const requiredDocs = [
      "public/llms.txt",
      "public/llms-full.txt",
      "LICENSE",
      "SECURITY.md",
      "CONTRIBUTING.md",
      "docs/DEPLOYMENT.md",
      ".github/workflows/ci.yml",
    ];

    for (const relPath of requiredDocs) {
      const fullPath = path.join(ROOT, relPath);
      expect(fs.existsSync(fullPath), `Missing file: ${relPath}`).toBe(true);
      const content = fs.readFileSync(fullPath, "utf8");
      expect(content.trim().length, `Empty file: ${relPath}`).toBeGreaterThan(50);
      expect(
        EMOJI_PATTERN.test(content),
        `Prohibited emoji found in ${relPath}`
      ).toBe(false);
      // Must never leak real service keys or concrete personal /w/<slug> URLs
      expect(content).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\./);
      expect(content).not.toMatch(/\/w\/[A-Za-z0-9_-]{16,}/);
    }

    const llms = fs.readFileSync(path.join(ROOT, "public/llms.txt"), "utf8");
    const llmsFull = fs.readFileSync(
      path.join(ROOT, "public/llms-full.txt"),
      "utf8"
    );
    expect(llms).toContain("/sample");
    expect(llms).toContain("/privacy");
    expect(llms).toContain("/llms-full.txt");
    expect(llmsFull).toContain("gifts_only");
    expect(llmsFull).toContain("Cozy Fairy Wall");
    expect(llmsFull).toContain("2026 Wish Tree");
    expect(llmsFull).toContain("Cozy Gift House");

    const deployDoc = fs.readFileSync(
      path.join(ROOT, "docs/DEPLOYMENT.md"),
      "utf8"
    );
    expect(deployDoc).toContain("https://github.com/TejaPriyan/DecoMyWall");
    expect(deployDoc).toContain("sharp");
    expect(deployDoc).toContain("Cloudflare");
  });
});
