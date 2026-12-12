import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout";
import { LoadingSkeleton } from "@/components/ui";
import { CreateWallWizard } from "@/components/wizard/CreateWallWizard";
import { BRAND_MOTTO, BRAND_NAME, MEMORY_YEAR } from "@/config/brand";

export const metadata: Metadata = {
  title: `${BRAND_MOTTO} — ${MEMORY_YEAR}`,
  description: `Deco a cozy ${MEMORY_YEAR} Fairy Wall, Wish Tree, or Gift House on ${BRAND_NAME}.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function CreatePage() {
  return (
    <Suspense
      fallback={
        <PageShell fullBleed chrome="none" maxWidth="mobile" padded>
          <LoadingSkeleton variant="form" />
        </PageShell>
      }
    >
      <CreateWallWizard />
    </Suspense>
  );
}
