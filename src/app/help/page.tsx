import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout";
import { LoadingSkeleton } from "@/components/ui";
import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";
import { HelpClient } from "./HelpClient";

const HELP_TITLE = "Help & Wall Recovery";
const HELP_DESCRIPTION = `Need help with ${BRAND_NAME} (${BRAND_MOTTO})? Recover access to a Guest-created wall, fix Google sign-in issues, report a bug, or send a private complaint.`;

export const metadata: Metadata = {
  title: HELP_TITLE,
  description: HELP_DESCRIPTION,
  alternates: {
    canonical: "/help",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: `${HELP_TITLE} | ${BRAND_NAME}`,
    description: HELP_DESCRIPTION,
    url: "/help",
    siteName: BRAND_NAME,
    locale: "en_US",
    type: "website",
  },
};

export default function HelpPage() {
  return (
    <PageShell fullBleed maxWidth="mobile">
      <div className="px-4 pt-[72px] pb-10">
        <Suspense fallback={<LoadingSkeleton variant="form" />}>
          <HelpClient />
        </Suspense>
      </div>
    </PageShell>
  );
}
