import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, GiftIcon } from "@/components/artwork";
import { PageShell } from "@/components/layout";
import { InteractiveWallPreview } from "@/components/landing/InteractiveWallPreview";
import { buttonClasses } from "@/components/ui";
import {
  BRAND_MOTTO,
  BRAND_NAME,
  BRAND_TAGLINE,
  MEMORY_YEAR,
  OG_IMAGE_VERSION,
  SITE_DESCRIPTION,
} from "@/config/brand";
import {
  buildHomeJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: {
    absolute: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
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
    title: `${BRAND_NAME} — ${BRAND_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [`/twitter-image?v=${OG_IMAGE_VERSION}`],
  },
};

export default function HomePage() {
  const homeJsonLd = serializeJsonLd(buildHomeJsonLd(getSiteUrl()));

  return (
    <PageShell fullBleed maxWidth="mobile">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: homeJsonLd }}
      />
      {/* Clean single-screen Deco My Wall hero */}
      <section className="relative flex min-h-[100dvh] flex-col justify-between px-4 pt-14 pb-4">
        <div className="text-center">
          <h1 className="yw-font-display text-[1.65rem] sm:text-[1.8rem] font-bold leading-[1.12] tracking-tight text-[#f5f8f4]">
            Deco your {MEMORY_YEAR} wall with friends.
          </h1>
        </div>

        {/* Center interactive 3D Wall / Tree / House stage */}
        <div className="my-1.5 flex-1 flex items-center justify-center">
          <InteractiveWallPreview />
        </div>

        {/* Bottom CTA + tiny minimal links */}
        <div className="relative pt-1 space-y-2.5 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-4 -top-5 bottom-0"
            style={{
              background:
                "linear-gradient(to top, var(--yw-sky-bottom, #0a1b33) 0%, color-mix(in srgb, var(--yw-sky-bottom, #0a1b33) 84%, transparent) 58%, transparent 100%)",
            }}
          />
          <div className="relative z-10 space-y-2.5">
            <Link
              href="/create"
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                fullWidth: true,
                className: "yw-cta-breathe",
              })}
            >
              <span>Deco my wall</span>
              <ArrowRightIcon size={17} />
            </Link>

            <div className="flex items-center justify-center gap-4 text-xs">
              <Link
                href="/sample"
                className="font-semibold text-[#f5f8f4] underline underline-offset-4 decoration-[#d2b579] hover:text-[#e4ca90] transition-colors py-0.5"
              >
                Try sample wall
              </Link>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <Link
                href="/create?mode=gift-set"
                className="inline-flex items-center gap-1 font-medium text-[#c2d4cd] hover:text-[#f5f8f4] transition-colors py-0.5"
              >
                <GiftIcon size={13} className="text-[#e4ca90]" />
                <span>3-wall gift set</span>
              </Link>
            </div>

            <footer className="pt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#9eb5ad]">
              <Link href="/dashboard" className="hover:text-[#e4ca90]">
                My Walls
              </Link>
              <span aria-hidden="true" className="text-white/20">
                /
              </span>
              <Link href="/privacy" className="hover:text-[#e4ca90]">
                Privacy
              </Link>
              <span aria-hidden="true" className="text-white/20">
                /
              </span>
              <Link href="/help" className="hover:text-[#e4ca90]">
                Help
              </Link>
            </footer>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
