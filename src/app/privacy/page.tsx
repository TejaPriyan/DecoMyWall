import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftIcon,
  DeleteIcon,
  EyeOffIcon,
  LockIcon,
  PhotoIcon,
  ShieldIcon,
} from "@/components/artwork";
import { PageShell } from "@/components/layout";
import { Alert, buttonClasses } from "@/components/ui";
import {
  BRAND_MOTTO,
  BRAND_NAME,
  CONTRIBUTION_CONSENT_NOTICE,
  GIFTS_ONLY_CONSENT_NOTICE,
  MEMORY_YEAR,
  OG_IMAGE_VERSION,
  WISH_YEAR,
} from "@/config/brand";
import {
  buildPrivacyJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";

const PRIVACY_TITLE = "Privacy";
const PRIVACY_DESCRIPTION = `How ${BRAND_NAME} (${BRAND_MOTTO}) handles wall links, Secret Notes mode, contributions, photo EXIF metadata, moderation, and deletion controls.`;

export const metadata: Metadata = {
  title: PRIVACY_TITLE,
  description: PRIVACY_DESCRIPTION,
  alternates: {
    canonical: "/privacy",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: `${PRIVACY_TITLE} | ${BRAND_NAME}`,
    description: PRIVACY_DESCRIPTION,
    url: "/privacy",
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
    title: `${PRIVACY_TITLE} | ${BRAND_NAME}`,
    description: PRIVACY_DESCRIPTION,
    images: [`/twitter-image?v=${OG_IMAGE_VERSION}`],
  },
};

export default function PrivacyPage() {
  const privacyJsonLd = serializeJsonLd(buildPrivacyJsonLd(getSiteUrl()));

  return (
    <PageShell fullBleed maxWidth="mobile">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: privacyJsonLd }}
      />
      <div className="space-y-5 px-4 pt-[72px] pb-10">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c2d4cd] hover:text-[#f5f8f4]"
          >
            <ArrowLeftIcon size={14} />
            <span>Back to {BRAND_MOTTO}</span>
          </Link>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
            Privacy &amp; safety
          </p>
          <h1 className="yw-font-display text-2xl sm:text-3xl font-bold text-[#f5f8f4]">
            How your memories stay safe
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed text-[#c2d4cd]">
            {BRAND_NAME} ({BRAND_MOTTO}) is designed for cozy personal keepsakes
            across {MEMORY_YEAR} and {WISH_YEAR}. Here is a plain-English
            summary of what is stored, how Secret Notes and unlisted links work,
            and your deletion controls.
          </p>
        </div>

        <Alert variant="info" title="Clear notice before anyone hangs a gift">
          <p className="text-xs">
            On Secret Notes walls, contributors confirm:{" "}
            &ldquo;{GIFTS_ONLY_CONSENT_NOTICE}&rdquo;
          </p>
          <p className="mt-1.5 text-xs">
            On shared link-readable walls, contributors confirm:{" "}
            &ldquo;{CONTRIBUTION_CONSENT_NOTICE}&rdquo;
          </p>
        </Alert>

        <div className="space-y-3.5">
          <section className="rounded-[24px] border border-white/14 bg-[#102e2a]/90 p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] border border-[#d2b579]/30">
                <LockIcon size={16} />
              </span>
              <div className="space-y-1.5">
                <h2 className="yw-font-display text-base font-semibold text-[#f5f8f4]">
                  Secret Notes mode vs. shared link walls
                </h2>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  By default, new walls use{" "}
                  <strong className="font-semibold text-[#f5f8f4]">
                    Secret Notes
                  </strong>{" "}
                  mode: visitors see the free shining gifts and nicknames
                  hanging on your Wall, Tree, or House, while message text,
                  wishes, tiny plans, Open-When notes, and photos are stripped
                  server-side so only the signed-in wall owner (or an unlocked
                  Surprise Reveal link) can read them.
                </p>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  Every wall receives its own high-entropy unlisted link, is
                  strictly isolated from other walls, never appears on a global
                  public feed, and sends{" "}
                  <code className="yw-font-mono text-[11px] bg-white/10 text-[#f5f8f4] px-1 py-0.5 rounded">
                    noindex, nofollow
                  </code>{" "}
                  headers alongside{" "}
                  <code className="yw-font-mono text-[11px] bg-white/10 text-[#f5f8f4] px-1 py-0.5 rounded">
                    robots.txt
                  </code>{" "}
                  exclusions. Because links can be forwarded, creators can also
                  set a shared PIN, turn on approval moderation, close
                  submissions, or regenerate a link anytime.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-white/14 bg-[#102e2a]/90 p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] border border-[#d2b579]/30">
                <ShieldIcon size={16} />
              </span>
              <div className="space-y-1.5">
                <h2 className="yw-font-display text-base font-semibold text-[#f5f8f4]">
                  What we store — and never ask for
                </h2>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  Wall owners can use an instant guest session or sign in with
                  Google, email and password, or a magic link via Supabase Auth.
                  We store your wall settings, gifts, optional photos, and
                  moderation/report actions. We never ask for address books,
                  recipient email addresses, phone numbers, or device location.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-white/14 bg-[#102e2a]/90 p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] border border-[#d2b579]/30">
                <PhotoIcon size={16} />
              </span>
              <div className="space-y-1.5">
                <h2 className="yw-font-display text-base font-semibold text-[#f5f8f4]">
                  Photos, EXIF removal &amp; private storage
                </h2>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  Optional photo uploads accept up to 3 JPEG, PNG, or WebP files
                  (max 5 MB each), verified by file bytes (SVGs and disguised
                  files are rejected). Photos are re-encoded server-side to
                  strip EXIF/GPS metadata automatically, saved in a private
                  bucket, and served via short-lived signed URLs only after
                  authorization.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-white/14 bg-[#102e2a]/90 p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] border border-[#d2b579]/30">
                <EyeOffIcon size={16} />
              </span>
              <div className="space-y-1.5">
                <h2 className="yw-font-display text-base font-semibold text-[#f5f8f4]">
                  Local browser storage
                </h2>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  Essential HTTP cookies handle owner sessions and PIN unlocks.
                  Browser{" "}
                  <code className="yw-font-mono text-[11px] bg-white/10 text-[#f5f8f4] px-1 py-0.5 rounded">
                    localStorage
                  </code>{" "}
                  stores only harmless UI preferences (reduced motion toggle and
                  optional unsent form drafts), never your database of walls or
                  notes.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-white/14 bg-[#102e2a]/90 p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] border border-[#d2b579]/30">
                <DeleteIcon size={16} />
              </span>
              <div className="space-y-1.5">
                <h2 className="yw-font-display text-base font-semibold text-[#f5f8f4]">
                  Moderation &amp; deletion anytime
                </h2>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  Owners can approve, hide, or permanently delete any gift (and
                  its stored photos), delete an entire wall, or permanently
                  delete their whole account from My {MEMORY_YEAR} Walls. This
                  guide describes technical behavior in good faith and is not a
                  formal legal certification.
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <Link
            href="/create"
            className={buttonClasses({
              variant: "primary",
              size: "md",
              fullWidth: true,
            })}
          >
            Deco a Wall
          </Link>
          <Link
            href="/sample"
            className={buttonClasses({
              variant: "gold",
              size: "md",
              fullWidth: true,
            })}
          >
            Sample Wall
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
