import * as React from 'react';
import type { ThemeKey } from '@/types/yearwoven';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export type PageShellMaxWidth = 'mobile' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
export type PageShellChrome = 'default' | 'transparent' | 'none';

export interface PageShellProps {
  theme?: ThemeKey;
  fullBleed?: boolean;
  chrome?: PageShellChrome;
  showSkipLink?: boolean;
  showHeader?: boolean;
  showFooter?: boolean;
  isSignedIn?: boolean;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: PageShellMaxWidth;
  padded?: boolean;
  paperTexture?: boolean;
  as?: 'main' | 'div';
  className?: string;
  mainClassName?: string;
  children: React.ReactNode;
}

const MAX_WIDTH_CLASSES: Record<PageShellMaxWidth, string> = {
  mobile: 'max-w-[460px]',
  sm: 'max-w-[460px]',
  md: 'max-w-[480px]',
  lg: 'max-w-[520px]',
  xl: 'max-w-4xl',
  '2xl': 'max-w-4xl',
  full: 'max-w-none',
};

export function PageShell({
  theme,
  fullBleed = false,
  chrome,
  showSkipLink = true,
  showHeader = false,
  showFooter = false,
  isSignedIn,
  header,
  footer,
  maxWidth = 'mobile',
  padded,
  paperTexture = false,
  as = 'main',
  className = '',
  mainClassName = '',
  children,
}: PageShellProps) {
  const MainElement = as;
  const shouldRenderSkipLink = showSkipLink && as === 'main';
  const resolvedChrome: PageShellChrome = chrome ?? (fullBleed ? 'transparent' : 'default');
  const resolvedPadded = padded ?? !fullBleed;
  const isFullWidth = maxWidth === 'full';

  const renderedHeader =
    resolvedChrome === 'none'
      ? null
      : (header ??
        (showHeader ? (
          <SiteHeader
            isSignedIn={isSignedIn}
            transparent={resolvedChrome === 'transparent'}
          />
        ) : null));

  const renderedFooter =
    resolvedChrome === 'none' || fullBleed
      ? null
      : (footer ?? (showFooter ? <SiteFooter /> : null));

  if (fullBleed) {
    return (
      <div
        data-yw-theme={theme}
        data-yw-full-bleed="true"
        data-yw-chrome={resolvedChrome}
        className={[
          'flex-1 flex flex-col w-full min-h-[100dvh] transition-colors duration-200',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {shouldRenderSkipLink ? (
          <a href="#main-content" className="yw-skip-link">
            Skip to main content
          </a>
        ) : null}

        {renderedHeader}

        <div className="flex-1 flex flex-col w-full">
          <MainElement
            id={as === 'main' ? 'main-content' : undefined}
            tabIndex={as === 'main' ? -1 : undefined}
            className={[
              'yw-storybook-frame yw-pine-canvas flex-1 flex flex-col w-full mx-auto min-h-[100dvh] focus:outline-none',
              MAX_WIDTH_CLASSES[maxWidth],
              isFullWidth
                ? ''
                : 'sm:border-x sm:border-white/10 sm:shadow-[0_0_80px_-16px_rgba(0,0,0,0.72)]',
              resolvedPadded ? 'px-4 py-5 sm:px-5 sm:py-6' : '',
              mainClassName,
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {children}
          </MainElement>
        </div>
      </div>
    );
  }

  return (
    <div
      data-yw-theme={theme}
      data-yw-chrome={resolvedChrome}
      className={[
        'flex-1 flex flex-col w-full yw-desktop-backdrop text-[var(--yw-ink)] transition-colors duration-200',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {shouldRenderSkipLink ? (
        <a href="#main-content" className="yw-skip-link">
          Skip to main content
        </a>
      ) : null}

      {renderedHeader}

      <div className="yw-storybook-outer flex-1 flex flex-col w-full sm:px-4 sm:py-4">
        <MainElement
          id={as === 'main' ? 'main-content' : undefined}
          tabIndex={as === 'main' ? -1 : undefined}
          className={[
            'yw-storybook-frame flex-1 w-full mx-auto focus:outline-none',
            'bg-[var(--yw-bg)] text-[var(--yw-ink)]',
            paperTexture ? 'yw-paper-texture' : '',
            MAX_WIDTH_CLASSES[maxWidth],
            isFullWidth
              ? ''
              : 'sm:rounded-[32px] sm:border-[1.5px] sm:border-[var(--yw-border)] sm:shadow-[0_24px_60px_-22px_rgba(51,37,44,0.22)]',
            resolvedPadded ? 'px-4 py-5 sm:px-5 sm:py-6' : '',
            mainClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {children}
        </MainElement>
      </div>

      {renderedFooter}
    </div>
  );
}
