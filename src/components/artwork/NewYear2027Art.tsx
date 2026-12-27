'use client';

import * as React from 'react';

export interface Cute2027BadgeArtProps {
  className?: string;
  compact?: boolean;
}

/**
 * Adorable glossy storybook 2027 New Year badge with pastel fireworks,
 * warm honey-gold numerals, twinkling stars, and a golden crown star.
 */
export function Cute2027BadgeArt({
  className = '',
  compact = false,
}: Cute2027BadgeArtProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 320 132"
      width={compact ? 210 : 268}
      height={compact ? 86 : 110}
      fill="none"
      role="img"
      aria-label="Cute 2027 New Year celebration badge"
      className={['select-none', className].filter(Boolean).join(' ')}
    >
      <defs>
        <radialGradient id={`ny-halo-${uid}`} cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor="#FFE599" stopOpacity="0.34" />
          <stop offset="58%" stopColor="#FF7A99" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#08271F" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={`ny-gold-${uid}`}
          x1="40"
          y1="26"
          x2="280"
          y2="112"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF8DF" />
          <stop offset="34%" stopColor="#FFE295" />
          <stop offset="72%" stopColor="#E9B555" />
          <stop offset="100%" stopColor="#D39337" />
        </linearGradient>
        <linearGradient
          id={`ny-coral-${uid}`}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
        >
          <stop offset="0%" stopColor="#FF9BB4" />
          <stop offset="100%" stopColor="#F04C6A" />
        </linearGradient>
        <linearGradient
          id={`ny-mint-${uid}`}
          x1="0"
          y1="0"
          x2="1"
          y2="1"
        >
          <stop offset="0%" stopColor="#B8F7E2" />
          <stop offset="100%" stopColor="#5EC9A6" />
        </linearGradient>
        <filter id={`ny-shadow-${uid}`} x="-12%" y="-12%" width="124%" height="132%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#041511" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Soft dreamy glow */}
      <ellipse cx="160" cy="68" rx="146" ry="56" fill={`url(#ny-halo-${uid})`} />

      {/* Left pastel coral firework burst */}
      <g opacity="0.92">
        <circle cx="42" cy="40" r="3.5" fill="#FFE699" />
        <path
          d="M42 20V29M42 51V60M22 40H31M53 40H62M28 26L34.5 32.5M49.5 47.5L56 54M56 26L49.5 32.5M34.5 47.5L28 54"
          stroke={`url(#ny-coral-${uid})`}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="42" cy="17" r="2" fill="#FFB3C6" />
        <circle cx="64" cy="40" r="2" fill="#FFE699" />
        <circle cx="20" cy="40" r="1.8" fill="#FFB3C6" />
      </g>

      {/* Right pastel mint & gold firework burst */}
      <g opacity="0.92">
        <circle cx="278" cy="36" r="3.5" fill="#FFF4CC" />
        <path
          d="M278 18V26M278 46V54M260 36H268M288 36H296M265.5 23.5L271.2 29.2M284.8 42.8L290.5 48.5M290.5 23.5L284.8 29.2M271.2 42.8L265.5 48.5"
          stroke={`url(#ny-mint-${uid})`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="278" cy="14.5" r="2" fill="#B8F7E2" />
        <circle cx="299" cy="36" r="1.8" fill="#FFE699" />
      </g>

      {/* Cute four-point sparkles */}
      <path
        className="yw-shimmer-glint"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        d="M84 18L86.4 24.6L93 27L86.4 29.4L84 36L81.6 29.4L75 27L81.6 24.6Z"
        fill="#FFF3C2"
      />
      <path
        className="yw-shimmer-glint"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        d="M238 14L240.2 19.8L246 22L240.2 24.2L238 30L235.8 24.2L230 22L235.8 19.8Z"
        fill="#FFE599"
      />
      <path
        d="M262 96L263.8 100.2L268 102L263.8 103.8L262 108L260.2 103.8L256 102L260.2 100.2Z"
        fill="#FFB8CA"
      />
      <path
        d="M58 98L59.5 101.5L63 103L59.5 104.5L58 108L56.5 104.5L53 103L56.5 101.5Z"
        fill="#9EF0D6"
      />

      {/* Tiny ribbon bow accent tucked at lower-left */}
      <g transform="translate(64 88) rotate(-14)">
        <path
          d="M12 8C4 1 -2 5 1 11C3 15 8 13 12 8Z"
          fill="#FF7B98"
        />
        <path
          d="M12 8C20 1 26 5 23 11C21 15 16 13 12 8Z"
          fill="#F04C6A"
        />
        <circle cx="12" cy="8.5" r="2.8" fill="#FFE599" />
      </g>

      {/* Plump glossy 2027 typography */}
      <g filter={`url(#ny-shadow-${uid})`}>
        <text
          x="160"
          y="96"
          textAnchor="middle"
          fontFamily='var(--font-fredoka, "Fredoka"), "Fredoka", ui-rounded, system-ui, sans-serif'
          fontSize="74"
          fontWeight="700"
          letterSpacing="3"
          fill={`url(#ny-gold-${uid})`}
          stroke="#4F3019"
          strokeWidth="3.2"
          paintOrder="stroke fill"
        >
          2027
        </text>
      </g>

      {/* Glossy highlight dots & gentle smile curve under 2027 */}
      <path
        d="M108 114C138 122 182 122 212 114"
        stroke="#FF5C7C"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.92"
      />
      <circle cx="96" cy="111" r="2.4" fill="#FFE599" />
      <circle cx="224" cy="111" r="2.4" fill="#FFE599" />
    </svg>
  );
}
