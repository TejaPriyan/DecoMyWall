import React from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout";
import { KeepsakePosterView } from "@/components/poster";
import { BRAND_NAME, MEMORY_YEAR, WISH_YEAR } from "@/config/brand";
import { SAMPLE_CONTRIBUTIONS, SAMPLE_WALL } from "@/data/sample-wall";

export const metadata: Metadata = {
  title: `Sample Keepsake Poster — Maya Lin (${MEMORY_YEAR} to ${WISH_YEAR})`,
  description: `Printable archival Keepsake Poster preview for the fictional ${BRAND_NAME} sample wall.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function SamplePosterPage() {
  return (
    <PageShell theme="warm-paper" maxWidth="xl" padded>
      <KeepsakePosterView
        wall={SAMPLE_WALL}
        contributions={SAMPLE_CONTRIBUTIONS}
        isSample
        backHref="/sample"
      />
    </PageShell>
  );
}
