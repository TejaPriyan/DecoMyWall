import React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  LockIcon,
  PhotoIcon,
  ShieldIcon,
} from "@/components/artwork";

export function PrivacyPromiseSection() {
  return (
    <section aria-labelledby="privacy-promise-heading">
      <div className="rounded-[26px] border border-white/15 bg-[#102e2a]/90 p-5 space-y-3.5 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#d2b579]/18 text-[#e4ca90] border border-[#d2b579]/30">
              <ShieldIcon size={16} />
            </span>
            <h2
              id="privacy-promise-heading"
              className="yw-font-display text-base font-semibold text-[#f5f8f4]"
            >
              Secret-friendly &amp; honest privacy
            </h2>
          </div>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#e4ca90] hover:underline shrink-0"
          >
            <span>Privacy</span>
            <ArrowRightIcon size={12} />
          </Link>
        </div>

        <ul className="space-y-2.5 text-xs leading-relaxed text-[#c2d4cd]">
          <li className="flex items-start gap-2.5">
            <LockIcon
              size={14}
              className="mt-0.5 shrink-0 text-[#e4ca90]"
            />
            <span>
              <strong className="font-semibold text-[#f5f8f4]">
                Secret Notes by default:
              </strong>{" "}
              friends see all the free shining gifts hanging on your Wall, Tree,
              or House, while messages and photos stay locked server-side for
              you only.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldIcon
              size={14}
              className="mt-0.5 shrink-0 text-[#e4ca90]"
            />
            <span>
              <strong className="font-semibold text-[#f5f8f4]">
                No public feed or contact imports:
              </strong>{" "}
              each wall gets its own unlisted link hidden from search engines,
              with optional PIN and approval controls.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <PhotoIcon
              size={14}
              className="mt-0.5 shrink-0 text-[#e4ca90]"
            />
            <span>
              <strong className="font-semibold text-[#f5f8f4]">
                Photos stripped of EXIF metadata:
              </strong>{" "}
              stored privately, and you can hide or delete any gift, wall, or
              your account anytime.
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
}
