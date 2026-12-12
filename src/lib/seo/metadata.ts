import { BRAND_MOTTO, BRAND_NAME, BRAND_TAGLINE, SITE_DESCRIPTION } from "@/config/brand";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const normalized = vercelUrl.startsWith("http")
      ? vercelUrl
      : `https://${vercelUrl}`;
    return normalized.replace(/\/+$/, "");
  }

  const cfPagesUrl = process.env.CF_PAGES_URL?.trim();
  if (cfPagesUrl) {
    const normalized = cfPagesUrl.startsWith("http")
      ? cfPagesUrl
      : `https://${cfPagesUrl}`;
    return normalized.replace(/\/+$/, "");
  }

  return "http://localhost:3000";
}

export function getMetadataBase(): URL {
  return new URL(getSiteUrl());
}

export const PUBLIC_SEO_KEYWORDS: string[] = [
  "Yearwoven",
  "Deco My Wall",
  "2026 memory wall",
  "2027 wish tree",
  "cozy gift house",
  "secret notes wall",
  "3-wall gift set",
  "virtual gift wall",
];

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: readonly FaqEntry[] = [
  {
    question: "What is Yearwoven (Deco My Wall)?",
    answer:
      "Yearwoven (Deco My Wall) is a cozy digital keepsake platform where you create a 2026 memory wall, wish tree, or gift house, share one private link with friends, and collect memories, 2027 wishes, tiny plans, Open-When envelopes, and photos together.",
  },
  {
    question: "Are all 26 hanging gifts, toppers, fonts, and stationery papers free?",
    answer:
      "Yes. All 26 hanging charms and chocolates (including Crystal Bunny, Sparkle Bear, Golden Heart, Fairy Light Jar, and Velvet Choco Box), all 6 toppers, all 5 handwritten and rounded message fonts, and all 5 stationery letter papers are 100% free with zero paywalls.",
  },
  {
    question: "Do friends need an account to hang a gift or write a note?",
    answer:
      "No. Friends and family never need to create an account or log in. They open your unlisted wall link, pick a free charm, write on custom stationery, and hang their gift in seconds.",
  },
  {
    question: "How does Secret Notes mode (gifts_only) protect my privacy?",
    answer:
      "New walls default to Secret Notes mode (gifts_only): visitors see the hanging charms and sender tags on your scene, while all message text and photos are redacted server-side so only the wall owner (or an unlocked recipient reveal link) can unwrap and read them. Walls also support optional PIN locks, creator approval before publishing, and scheduled Surprise Reveal dates.",
  },
  {
    question: "What scene themes can I choose from?",
    answer:
      "Every wall can be displayed as a Cozy Fairy Wall, a 2026 Wish Tree, or a Cozy Gift House, paired with any of 6 free toppers and 5 color moods.",
  },
  {
    question: "How are uploaded photos validated and stored safely?",
    answer:
      "Contributors can attach up to 3 JPEG, PNG, or WebP photos (up to 5 MB each). Files undergo binary magic-byte inspection (rejecting SVGs and spoofed extensions), EXIF and GPS metadata are stripped via server-side re-encoding, and images are stored in a private bucket accessible only through short-lived signed URLs.",
  },
  {
    question: "Can I make walls for multiple friends and export keepsake posters?",
    answer:
      "Yes. You can create 1 wall or a 3-wall gift set in a single batch where each friend receives a separate isolated URL. Owners can browse a month-by-month 2026 Rewind and print or save an SVG keepsake poster anytime.",
  },
] as const;

export function buildHomeJsonLd(siteUrl: string): Record<string, unknown> {
  const cleanUrl = siteUrl.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${cleanUrl}/#website`,
        url: `${cleanUrl}/`,
        name: `${BRAND_NAME} — ${BRAND_MOTTO}`,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
      },
      {
        "@type": "Organization",
        "@id": `${cleanUrl}/#organization`,
        name: BRAND_NAME,
        url: `${cleanUrl}/`,
        logo: {
          "@type": "ImageObject",
          url: `${cleanUrl}/favicon.svg`,
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${cleanUrl}/#webapp`,
        name: `${BRAND_NAME} — ${BRAND_MOTTO}`,
        url: `${cleanUrl}/`,
        applicationCategory: "SocialApplication",
        operatingSystem: "Web",
        description: SITE_DESCRIPTION,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "HowTo",
        "@id": `${cleanUrl}/#howto`,
        name: "How to deco your 2026 memory wall with friends",
        description: BRAND_TAGLINE,
        step: [
          {
            "@type": "HowToStep",
            position: 1,
            name: "Pick a Wall, Tree, or House",
            text: "Choose Cozy Fairy Wall, 2026 Wish Tree, or Cozy Gift House with a free topper and secret notes privacy.",
          },
          {
            "@type": "HowToStep",
            position: 2,
            name: "Share one private link",
            text: "Send your unlisted wall link or QR code to friends so they can add a note without signing up.",
          },
          {
            "@type": "HowToStep",
            position: 3,
            name: "Unwrap shining gifts and secret notes",
            text: "Friends hang 26 free shining gifts and chocolates while secret messages stay wrapped for you to unwrap.",
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${cleanUrl}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${cleanUrl}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${cleanUrl}/`,
          },
        ],
      },
    ],
  };
}

export function buildSampleJsonLd(siteUrl: string): Record<string, unknown> {
  const cleanUrl = siteUrl.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${cleanUrl}/sample#webpage`,
        url: `${cleanUrl}/sample`,
        name: `Sample 2026 Wish Tree — ${BRAND_NAME} (${BRAND_MOTTO})`,
        description:
          "Interactive 14-gift sample Yearwoven wall showing Friend View (sealed gifts) and Owner View (unwrapped stationery notes).",
        isPartOf: {
          "@id": `${cleanUrl}/#website`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${cleanUrl}/sample#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${cleanUrl}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Sample Wall",
            item: `${cleanUrl}/sample`,
          },
        ],
      },
    ],
  };
}

export function buildPrivacyJsonLd(siteUrl: string): Record<string, unknown> {
  const cleanUrl = siteUrl.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${cleanUrl}/privacy#webpage`,
        url: `${cleanUrl}/privacy`,
        name: `Privacy & Trust — ${BRAND_NAME} (${BRAND_MOTTO})`,
        description:
          "Plain-English guide to Yearwoven Secret Notes mode, unlisted wall links, EXIF photo stripping, and instant deletion controls.",
        isPartOf: {
          "@id": `${cleanUrl}/#website`,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${cleanUrl}/privacy#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${cleanUrl}/privacy#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${cleanUrl}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Privacy",
            item: `${cleanUrl}/privacy`,
          },
        ],
      },
    ],
  };
}
