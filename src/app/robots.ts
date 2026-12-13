import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/metadata";

const PUBLIC_ALLOW = ["/", "/sample", "/privacy", "/llms.txt", "/llms-full.txt"];
const PRIVATE_DISALLOW = ["/w/", "/reveal/", "/dashboard", "/api/", "/auth", "/create"];
const SOCIAL_PREVIEW_DISALLOW = ["/dashboard", "/api/", "/auth", "/create"];

const AI_AND_SEARCH_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "Googlebot",
  "Bingbot",
];

// Link-preview scrapers (WhatsApp, Instagram/Facebook, X, Telegram, Discord, Slack, LinkedIn)
// are allowed to read wall OpenGraph preview cards while pages remain noindex, nofollow.
const SOCIAL_PREVIEW_BOTS = [
  "WhatsApp",
  "facebookexternalhit",
  "Facebot",
  "Twitterbot",
  "TelegramBot",
  "Discordbot",
  "Slackbot",
  "LinkedInBot",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
      ...AI_AND_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      })),
      ...SOCIAL_PREVIEW_BOTS.map((userAgent) => ({
        userAgent,
        allow: [...PUBLIC_ALLOW, "/w/", "/reveal/"],
        disallow: SOCIAL_PREVIEW_DISALLOW,
      })),
    ],
    host: siteUrl,
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
