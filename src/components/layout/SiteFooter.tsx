import * as React from 'react';
import Link from 'next/link';
import { BuyMeACoffeeIcon } from '@/components/artwork';
import {
  BRAND_NAME,
  BUY_ME_A_COFFEE_URL,
  CREATOR_CREDIT_NAME,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';

export interface SiteFooterProps {
  className?: string;
}

export function SiteFooter({ className = '' }: SiteFooterProps) {
  return (
    <footer
      data-site-footer="true"
      className={[
        'mt-auto w-full px-4 pt-2 pb-6 yw-no-print',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mx-auto max-w-[460px] flex justify-center">
        <nav
          aria-label="Footer navigation"
          className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-[#E8D9CB] bg-[#FFF9F2]/92 backdrop-blur-sm px-4 py-2 text-xs text-[#68545E] shadow-[0_4px_14px_-8px_rgba(51,37,44,0.18)]"
        >
          <span className="yw-font-display font-semibold text-[#33252C]">
            {BRAND_NAME} {MEMORY_YEAR} -&gt; {WISH_YEAR}
          </span>
          <span aria-hidden="true" className="text-[#CEB8A5]">
            /
          </span>
          <Link
            href="/privacy"
            className="font-medium text-[#68545E] hover:text-[#33252C] underline-offset-4 hover:underline transition-colors"
          >
            Privacy
          </Link>
          <span aria-hidden="true" className="text-[#CEB8A5]">
            /
          </span>
          <Link
            href="/sample"
            className="font-medium text-[#68545E] hover:text-[#33252C] underline-offset-4 hover:underline transition-colors"
          >
            Sample Wall
          </Link>
          <span aria-hidden="true" className="text-[#CEB8A5]">
            /
          </span>
          <a
            href={BUY_ME_A_COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#68545E] hover:text-[#33252C] underline-offset-4 hover:underline transition-colors"
          >
            <BuyMeACoffeeIcon size={13} />
            <span>Buy me a coffee</span>
          </a>
        </nav>
      </div>
      <p className="mt-2 text-center text-[11px] text-[#68545E]">
        by {CREATOR_CREDIT_NAME}
      </p>
    </footer>
  );
}
