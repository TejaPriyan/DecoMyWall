import React from "react";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { BRAND_MOTTO, BRAND_NAME, MEMORY_YEAR } from "@/config/brand";

export const metadata: Metadata = {
  title: `My ${MEMORY_YEAR} Walls`,
  description: `Your ${BRAND_NAME} (${BRAND_MOTTO}) pocket list — People who made my ${MEMORY_YEAR}.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardPage() {
  return (
    <PageShell fullBleed maxWidth="mobile">
      <div className="px-4 pt-[72px] pb-10">
        <DashboardClient />
      </div>
    </PageShell>
  );
}
