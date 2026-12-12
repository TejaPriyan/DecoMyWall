import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout";
import { LoadingSkeleton } from "@/components/ui";
import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";
import { AuthClient } from "./AuthClient";

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to ${BRAND_NAME} (${BRAND_MOTTO}) as an instant Guest, with Google, Email & Password, or a Magic Link to create and manage memory walls.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthPage() {
  return (
    <PageShell fullBleed maxWidth="mobile">
      <div className="px-4 pt-[76px] pb-10">
        <Suspense fallback={<LoadingSkeleton variant="form" />}>
          <AuthClient />
        </Suspense>
      </div>
    </PageShell>
  );
}
