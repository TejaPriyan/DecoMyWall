import React from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout";
import { WallExperience } from "@/components/wall";
import {
  BRAND_MOTTO,
  BRAND_NAME,
  MEMORY_YEAR,
  OG_IMAGE_VERSION,
  WISH_YEAR,
} from "@/config/brand";
import { SAMPLE_WALL_RESPONSE } from "@/data/sample-wall";
import {
  buildSampleJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";

const SAMPLE_TITLE = `Maya's ${MEMORY_YEAR} Sample Wall`;
const SAMPLE_DESCRIPTION = `Play with an interactive fictional ${BRAND_NAME} (${BRAND_MOTTO}) Cozy Fairy Wall, 2026 Wish Tree, and Cozy Gift House with 17 free shining gifts, under-tree gift boxes, 5 cute fonts, 5 stationery papers, and Secret Notes mode (${MEMORY_YEAR} to ${WISH_YEAR}).`;

export const metadata: Metadata = {
  title: SAMPLE_TITLE,
  description: SAMPLE_DESCRIPTION,
  alternates: {
    canonical: "/sample",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: `${SAMPLE_TITLE} | ${BRAND_NAME}`,
    description: SAMPLE_DESCRIPTION,
    url: "/sample",
    siteName: BRAND_NAME,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: `/opengraph-image?v=${OG_IMAGE_VERSION}`,
        width: 1200,
        height: 630,
        alt: `${BRAND_NAME} — ${BRAND_MOTTO}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SAMPLE_TITLE} | ${BRAND_NAME}`,
    description: SAMPLE_DESCRIPTION,
    images: [`/twitter-image?v=${OG_IMAGE_VERSION}`],
  },
};

export default function SampleWallPage() {
  const sampleJsonLd = serializeJsonLd(buildSampleJsonLd(getSiteUrl()));

  return (
    <PageShell fullBleed chrome="transparent" maxWidth="mobile">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: sampleJsonLd }}
      />
      <WallExperience
        data={SAMPLE_WALL_RESPONSE}
        isSample
        applyTheme={false}
      />
    </PageShell>
  );
}
