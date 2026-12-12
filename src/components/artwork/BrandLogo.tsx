import React, { useId } from 'react';

export interface LogoMarkProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  size?: number;
  variant?: 'color' | 'light' | 'monochrome';
  title?: string;
}

/**
 * Yearwoven emblem: an interwoven silk ribbon knot framing a quiet golden star/lantern.
 * Original vector artwork with zero external dependencies.
 */
export function LogoMark({
  size = 36,
  variant = 'color',
  title,
  className,
  ...rest
}: LogoMarkProps) {
  const uid = useId().replace(/:/g, '');
  const goldGradId = `yw-logo-gold-${uid}`;
  const ribbonAId = `yw-logo-ribbon-a-${uid}`;
  const ribbonBId = `yw-logo-ribbon-b-${uid}`;

  const isMono = variant === 'monochrome';
  const isLight = variant === 'light';

  const outerRing = isMono ? 'currentColor' : isLight ? '#F3ECE0' : '#162238';
  const innerBg = isMono ? 'none' : isLight ? '#162238' : '#FBF7F0';
  const ribbonPrimary = isMono
    ? 'currentColor'
    : isLight
      ? `url(#${goldGradId})`
      : `url(#${ribbonAId})`;
  const ribbonSecondary = isMono
    ? 'currentColor'
    : isLight
      ? '#EBB1A3'
      : `url(#${ribbonBId})`;
  const starFill = isMono ? 'currentColor' : `url(#${goldGradId})`;
  const dotFill = isMono ? 'currentColor' : isLight ? '#E8C67D' : '#D4A44C';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {!isMono ? (
        <defs>
          <linearGradient id={goldGradId} x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E8C67D" />
            <stop offset="55%" stopColor="#D4A44C" />
            <stop offset="100%" stopColor="#B88632" />
          </linearGradient>
          <linearGradient id={ribbonAId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E2F4D" />
            <stop offset="100%" stopColor="#162238" />
          </linearGradient>
          <linearGradient id={ribbonBId} x1="54" y1="10" x2="10" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1F4E46" />
            <stop offset="52%" stopColor="#2C665B" />
            <stop offset="100%" stopColor="#D97864" />
          </linearGradient>
        </defs>
      ) : null}

      {/* Letterpress circular seal backing */}
      <circle
        cx="32"
        cy="32"
        r="29"
        fill={innerBg}
        stroke={outerRing}
        strokeWidth="1.75"
        strokeOpacity={isMono ? 0.85 : 0.22}
      />
      <circle
        cx="32"
        cy="32"
        r="25.5"
        stroke={dotFill}
        strokeWidth="0.9"
        strokeDasharray="2 3"
        strokeOpacity={isMono ? 0.55 : 0.65}
      />

      {/* Woven silk ribbon loop - vertical figure */}
      <path
        d="M32 10.5C38.6 10.5 43.2 15.2 43.2 21.6C43.2 28.8 36.8 32 32 32C27.2 32 20.8 35.2 20.8 42.4C20.8 48.8 25.4 53.5 32 53.5C38.6 53.5 43.2 48.8 43.2 42.4"
        stroke={ribbonPrimary}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={isMono ? 0.9 : 1}
      />

      {/* Woven silk ribbon loop - horizontal crossing */}
      <path
        d="M10.5 32C10.5 25.4 15.2 20.8 21.6 20.8C28.8 20.8 32 27.2 32 32C32 36.8 35.2 43.2 42.4 43.2C48.8 43.2 53.5 38.6 53.5 32C53.5 25.4 48.8 20.8 42.4 20.8"
        stroke={ribbonSecondary}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={isMono ? 0.72 : 0.95}
      />

      {/* Over-under weave highlight stitches */}
      <path
        d="M21.6 20.8C25.6 20.8 28.4 22.8 30.1 25.8"
        stroke={isMono ? 'currentColor' : '#FBF7F0'}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity={isMono ? 0.4 : 0.7}
      />
      <path
        d="M33.9 38.2C35.6 41.2 38.4 43.2 42.4 43.2"
        stroke={isMono ? 'currentColor' : '#FBF7F0'}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity={isMono ? 0.4 : 0.7}
      />

      {/* Quiet lantern halo */}
      {!isMono ? (
        <circle cx="32" cy="32" r="8.5" fill="#D4A44C" fillOpacity="0.18" />
      ) : null}

      {/* Central four-point editorial star / quiet lantern core */}
      <path
        d="M32 22.5C32.7 27.7 36.3 31.3 41.5 32C36.3 32.7 32.7 36.3 32 41.5C31.3 36.3 27.7 32.7 22.5 32C27.7 31.3 31.3 27.7 32 22.5Z"
        fill={starFill}
      />
      <circle cx="32" cy="32" r="2.2" fill={isMono ? 'currentColor' : '#FBF7F0'} />

      {/* Cardinal stitch accents */}
      <circle cx="32" cy="14.2" r="1.3" fill={dotFill} />
      <circle cx="32" cy="49.8" r="1.3" fill={dotFill} />
      <circle cx="14.2" cy="32" r="1.3" fill={dotFill} />
      <circle cx="49.8" cy="32" r="1.3" fill={dotFill} />
    </svg>
  );
}

export interface BrandWordmarkProps {
  brandName?: string;
  tagline?: string;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'auto' | 'dark' | 'light' | 'monochrome';
  className?: string;
}

const WORDMARK_SCALE = {
  sm: { mark: 28, titleSize: '1.125rem', taglineSize: '0.72rem', gap: '0.5rem' },
  md: { mark: 36, titleSize: '1.35rem', taglineSize: '0.78rem', gap: '0.625rem' },
  lg: { mark: 46, titleSize: '1.75rem', taglineSize: '0.875rem', gap: '0.75rem' },
} as const;

/**
 * Yearwoven wordmark pairing the woven ribbon emblem with editorial serif typography.
 * Accepts `brandName` so the product name remains configurable from a single brand config.
 */
export function BrandWordmark({
  brandName = 'Yearwoven',
  tagline = '2026 memories, 2027 wishes',
  showTagline = false,
  size = 'md',
  variant = 'auto',
  className,
}: BrandWordmarkProps) {
  const scale = WORDMARK_SCALE[size];
  const markVariant =
    variant === 'monochrome' ? 'monochrome' : variant === 'light' ? 'light' : 'color';

  const textColor =
    variant === 'light'
      ? '#FBF7F0'
      : variant === 'dark'
        ? '#162238'
        : 'currentColor';

  const subColor =
    variant === 'light'
      ? 'rgba(251, 247, 240, 0.78)'
      : variant === 'dark'
        ? '#5B554D'
        : 'var(--yw-ink-muted, currentColor)';

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: scale.gap,
        color: textColor,
        lineHeight: 1,
      }}
    >
      <LogoMark size={scale.mark} variant={markVariant} aria-hidden="true" />
      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.18rem' }}>
        <span
          style={{
            fontFamily: "var(--yw-font-serif, 'Fraunces', 'Iowan Old Style', Georgia, serif)",
            fontSize: scale.titleSize,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1.05,
          }}
        >
          {brandName}
        </span>
        {showTagline && tagline ? (
          <span
            style={{
              fontFamily: "var(--yw-font-sans, 'Plus Jakarta Sans', system-ui, sans-serif)",
              fontSize: scale.taglineSize,
              letterSpacing: '0.02em',
              color: subColor,
              opacity: variant === 'auto' ? 0.78 : 1,
              lineHeight: 1.2,
            }}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </span>
  );
}
