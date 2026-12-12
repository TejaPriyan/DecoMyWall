import React from "react";
import { ChevronDownIcon } from "@/components/artwork";
import { FAQ_ITEMS } from "@/lib/seo/metadata";

export function FaqSection() {
  return (
    <section aria-labelledby="faq-heading" className="space-y-3">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
          Questions &amp; answers
        </p>
        <h2
          id="faq-heading"
          className="mt-0.5 yw-font-display text-xl font-semibold text-[#f5f8f4]"
        >
          Frequently asked questions
        </h2>
      </div>

      <div className="space-y-2">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="group rounded-[22px] border border-white/14 bg-[#102e2a]/85 transition-colors open:border-[#d2b579]/35 open:bg-[#102e2a]"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[22px] px-4 py-3.5 text-left yw-font-display text-sm font-semibold text-[#f5f8f4] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90] [&::-webkit-details-marker]:hidden">
              <span>{item.question}</span>
              <ChevronDownIcon
                size={16}
                className="shrink-0 text-[#e4ca90] transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <div className="px-4 pb-4 pt-0.5 text-xs leading-relaxed text-[#c2d4cd]">
              <p>{item.answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
