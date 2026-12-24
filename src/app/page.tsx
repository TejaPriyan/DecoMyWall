import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CuteGiftCharm,
  GiftIcon,
  LockIcon,
  ShareIcon,
  SparkIcon,
} from "@/components/artwork";
import { PageShell } from "@/components/layout";
import { FaqSection } from "@/components/landing/FaqSection";
import { FeatureHighlights } from "@/components/landing/FeatureHighlights";
import { InteractiveWallPreview } from "@/components/landing/InteractiveWallPreview";
import { PrivacyPromiseSection } from "@/components/landing/PrivacyPromiseSection";
import { buttonClasses } from "@/components/ui";
import {
  BRAND_MOTTO,
  BRAND_NAME,
  BRAND_TAGLINE,
  MEMORY_YEAR,
  OG_IMAGE_VERSION,
  SITE_DESCRIPTION,
  WISH_YEAR,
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

const THREE_STEPS = [
  {
    num: "1",
    icon: <SparkIcon size={14} />,
    title: "Pick a Wall, Tree, or House",
    text: "Choose your 3D Cozy Fairy Wall, 2026 Wish Tree, or Cozy Gift House and crown it with one of 6 free toppers.",
  },
  {
    num: "2",
    icon: <ShareIcon size={14} />,
    title: "Share one link with friends",
    text: `Friends tap your link with zero sign-up needed to hang free shining gifts, chocolates, ${MEMORY_YEAR} memories, and ${WISH_YEAR} wishes.`,
  },
  {
    num: "3",
    icon: <LockIcon size={14} />,
    title: "Only you unwrap the secret notes",
    text: "Everyone watches your wall fill up with shining gifts while secret notes stay wrapped tight for you — plus a 2026 Rewind & keepsake poster.",
  },
] as const;

export default function HomePage() {
  const homeJsonLd = serializeJsonLd(buildHomeJsonLd(getSiteUrl()));

  return (
    <PageShell fullBleed maxWidth="mobile">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: homeJsonLd }}
      />
      {/* ABOVE-THE-FOLD SINGLE-SCREEN DECO MY WALL HERO (100dvh) */}
      <section className="relative flex min-h-[100dvh] flex-col justify-between px-4 pt-14 pb-4">
        <div className="text-center space-y-1.5">
          <h1 className="yw-font-display text-[1.65rem] sm:text-[1.8rem] font-bold leading-[1.12] tracking-tight text-[#f5f8f4]">
            Deco your {MEMORY_YEAR} wall with friends.
          </h1>
          <p className="mx-auto max-w-[350px] text-xs leading-snug text-[#c2d4cd]">
            Pick a Wall, Tree, or House, share one link, and let friends hang
            free shining gifts, chocolates, and secret {WISH_YEAR} wishes.
          </p>
        </div>

        {/* Center interactive 3D Wall / Tree / House stage */}
        <div className="my-1.5 flex-1 flex items-center justify-center">
          <InteractiveWallPreview />
        </div>

        {/* Bottom DecoMyTree CTA over soft warm glow */}
        <div className="relative pt-1 space-y-2 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-4 -top-5 bottom-0"
            style={{
              background:
                "linear-gradient(to top, var(--yw-sky-bottom, #0a1b33) 0%, color-mix(in srgb, var(--yw-sky-bottom, #0a1b33) 84%, transparent) 58%, transparent 100%)",
            }}
          />
          <div className="relative z-10 space-y-2">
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
          </div>
        </div>
      </section>

      {/* BELOW-THE-FOLD SHOWCASE, HOW IT WORKS & PRIVACY */}
      <div className="space-y-6 px-4 pb-10 pt-2">
        <FeatureHighlights />

        {/* Compact 3-Step Visual Strip */}
        <section aria-labelledby="how-heading" className="space-y-3">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
              How it works
            </p>
            <h2
              id="how-heading"
              className="mt-0.5 yw-font-display text-xl font-semibold text-[#f5f8f4]"
            >
              Three cozy steps
            </h2>
          </div>

          <ol className="space-y-2.5">
            {THREE_STEPS.map((step) => (
              <li
                key={step.num}
                className="rounded-[22px] border border-white/14 bg-black/28 backdrop-blur-sm p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] yw-font-display text-sm font-bold border border-[#d2b579]/35">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <h3 className="yw-font-display text-sm font-semibold text-[#f5f8f4] flex items-center gap-1.5">
                      <span className="text-[#e4ca90] shrink-0">
                        {step.icon}
                      </span>
                      <span>{step.title}</span>
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#c2d4cd]">
                      {step.text}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <PrivacyPromiseSection />

        <FaqSection />

        {/* Closing Deco CTA */}
        <section aria-labelledby="closing-cta-heading">
          <div className="rounded-[28px] border border-[#d2b579]/30 bg-black/32 backdrop-blur-md p-5 text-center space-y-3 shadow-[0_18px_38px_-14px_rgba(0,0,0,0.6)]">
            <div className="flex items-center justify-center gap-1">
              <CuteGiftCharm variant="crystal-bunny" size={46} shining animated />
              <CuteGiftCharm variant="velvet-choco-box" size={50} shining animated />
              <CuteGiftCharm variant="sparkle-bear" size={46} shining animated />
            </div>
            <h2
              id="closing-cta-heading"
              className="yw-font-display text-xl font-semibold text-[#f5f8f4] leading-snug"
            >
              Ready to deco your {MEMORY_YEAR} wall?
            </h2>
            <p className="text-xs leading-relaxed text-[#c2d4cd] max-w-xs mx-auto">
              All 32 shining charms &amp; under-scene gift boxes, 6 toppers, 5
              fonts, and 5 stationery papers are 100% free.
            </p>
            <div className="pt-1 space-y-2">
              <Link
                href="/create"
                className={buttonClasses({
                  variant: "primary",
                  size: "lg",
                  fullWidth: true,
                })}
              >
                <span>Deco my wall</span>
                <ArrowRightIcon size={17} />
              </Link>
              <Link
                href="/sample"
                className="inline-flex items-center justify-center gap-1 py-1 text-xs font-semibold text-[#e4ca90] hover:underline"
              >
                <span>Or explore Maya&apos;s 14-gift sample wall</span>
                <ArrowRightIcon size={13} />
              </Link>
            </div>
          </div>
        </section>

        {/* Minimal 1-line dark-pine footer */}
        <footer className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#c2d4cd]">
          <span className="font-semibold text-[#f5f8f4]">
            {BRAND_NAME} · {BRAND_MOTTO}
          </span>
          <span aria-hidden="true" className="text-white/25">
            /
          </span>
          <Link href="/sample" className="hover:text-[#e4ca90]">
            Sample Wall
          </Link>
          <span aria-hidden="true" className="text-white/25">
            /
          </span>
          <Link href="/privacy" className="hover:text-[#e4ca90]">
            Privacy
          </Link>
          <span aria-hidden="true" className="text-white/25">
            /
          </span>
          <Link href="/dashboard" className="hover:text-[#e4ca90]">
            My Walls
          </Link>
        </footer>
      </div>
    </PageShell>
  );
}
