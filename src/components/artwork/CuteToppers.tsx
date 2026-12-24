import React, { useId } from 'react';

export type CuteTopperKey =
  | 'star'
  | 'ribbon-bow'
  | 'crescent'
  | 'crown'
  | 'sparkle-heart'
  | 'snow-globe';

export const CUTE_TOPPER_KEYS: readonly CuteTopperKey[] = [
  'star',
  'ribbon-bow',
  'crescent',
  'crown',
  'sparkle-heart',
  'snow-globe',
] as const;

export interface CuteTopperProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  topperKey: CuteTopperKey;
  size?: number;
  animated?: boolean;
  title?: string;
}

const INK = 'rgba(104, 72, 86, 0.34)';

/**
 * Six plump, glossy 3D-shaded FREE toppers that crown the Cozy Wall, Wish Tree, or Gift House.
 */
export function CuteTopper({
  topperKey = 'star',
  size = 64,
  animated = false,
  title,
  className,
  ...rest
}: CuteTopperProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `yw-tp1-${uid}`;
  const g2 = `yw-tp2-${uid}`;
  const glow = `yw-tpg-${uid}`;

  const knownKey: CuteTopperKey = CUTE_TOPPER_KEYS.includes(topperKey) ? topperKey : 'star';
  const combinedClass = [animated ? 'yw-float-slow' : '', className].filter(Boolean).join(' ') || undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 96"
      width={size}
      height={size}
      fill="none"
      className={combinedClass}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}

      <defs>
        <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF0AE" stopOpacity="0.68" />
          <stop offset="65%" stopColor="#FAD275" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FAD275" stopOpacity="0" />
        </radialGradient>

        {knownKey === 'star' || knownKey === 'crescent' || knownKey === 'crown' ? (
          <radialGradient id={g1} cx="0.38" cy="0.28" r="0.72">
            <stop offset="0%" stopColor="#FFFAD4" />
            <stop offset="52%" stopColor="#FAD05E" />
            <stop offset="100%" stopColor="#D69229" />
          </radialGradient>
        ) : null}

        {knownKey === 'ribbon-bow' ? (
          <>
            <linearGradient id={g1} x1="12" y1="22" x2="84" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFC7D6" />
              <stop offset="55%" stopColor="#F58EA9" />
              <stop offset="100%" stopColor="#D96584" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="50" x2="76" y2="86" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F69BB3" />
              <stop offset="100%" stopColor="#C95674" />
            </linearGradient>
          </>
        ) : null}

        {knownKey === 'sparkle-heart' ? (
          <radialGradient id={g1} cx="0.36" cy="0.28" r="0.72">
            <stop offset="0%" stopColor="#FFC2CE" />
            <stop offset="52%" stopColor="#F47995" />
            <stop offset="100%" stopColor="#CC4A6A" />
          </radialGradient>
        ) : null}

        {knownKey === 'snow-globe' ? (
          <>
            <radialGradient id={g1} cx="0.34" cy="0.26" r="0.76">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="38%" stopColor="#DCF1FF" stopOpacity="0.92" />
              <stop offset="78%" stopColor="#9ECAF0" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#72A4D6" stopOpacity="0.96" />
            </radialGradient>
            <linearGradient id={g2} x1="22" y1="68" x2="74" y2="88" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF0C4" />
              <stop offset="52%" stopColor="#E4B558" />
              <stop offset="100%" stopColor="#B87E29" />
            </linearGradient>
          </>
        ) : null}
      </defs>

      {/* Soft luminous halo behind topper */}
      <circle cx="48" cy="48" r="44" fill={`url(#${glow})`} />

      {/* 1. Radiant Plump Golden Star */}
      {knownKey === 'star' ? (
        <g>
          <path
            d="M48 14C51 14 56.5 31 58.8 33C61.2 35 79 35.8 80.5 38.6C82 41.4 69 52.8 68.2 55.8C67.4 58.8 72 75.5 69.2 77.6C66.4 79.8 51.5 71.2 48 71.2C44.5 71.2 29.6 79.8 26.8 77.6C24 75.5 28.6 58.8 27.8 55.8C27 52.8 14 41.4 15.5 38.6C17 35.8 34.8 35 37.2 33C39.5 31 45 14 48 14Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M48 25L53 40L68 42.5L56.5 52.5L59.5 67L48 60L36.5 67L39.5 52.5L28 42.5L43 40L48 25Z"
            fill="#FFF7CE"
            fillOpacity="0.52"
          />
          <path d="M43 24C45 20.5 47 19.5 49 20.5" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="3" strokeLinecap="round" />
          <path d="M18 22L19.6 26.4L24 28L19.6 29.6L18 34L16.4 29.6L12 28L16.4 26.4Z" fill="#FFF7D6" />
          <circle cx="78" cy="24" r="2.6" fill="#FFF7D6" />
        </g>
      ) : null}

      {/* 2. Fluffy Pastel Satin Ribbon Bow */}
      {knownKey === 'ribbon-bow' ? (
        <g>
          {/* Wavy trailing ribbon tails */}
          <path
            d="M44 51C36 62 28 70 22 81L33 77L37 85C42 74 46 63 48 53Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M52 51C60 62 68 70 74 81L63 77L59 85C54 74 50 63 48 53Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Left & right puffy satin bow loops */}
          <path
            d="M46 47C34 26 12 25 14 45C15.5 60 32 60 46 51Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M50 47C62 26 84 25 82 45C80.5 60 64 60 50 51Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Inner crease folds */}
          <path d="M40 46C32 41 25 41 21 44" stroke="#D15D7C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M56 46C64 41 71 41 75 44" stroke="#D15D7C" strokeWidth="2.2" strokeLinecap="round" />
          {/* Specular satin highlights */}
          <path d="M21 35C25 32 30 32 34 34" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M75 35C71 32 66 32 62 34" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="2.8" strokeLinecap="round" />
          {/* Center puffy knot + tiny gold pearl */}
          <rect x="39" y="38" width="18" height="20" rx="8.5" fill="#FFA9BF" stroke={INK} strokeWidth="2.4" />
          <circle cx="48" cy="48" r="4.5" fill="#FFF3BE" stroke="#C88B2B" strokeWidth="1.6" />
          <circle cx="46.6" cy="46.6" r="1.3" fill="#FFFFFF" />
        </g>
      ) : null}

      {/* 3. Dreamy Pastel Crescent Moon + Wish Star */}
      {knownKey === 'crescent' ? (
        <g>
          <path
            d="M54 16C34.5 18 20 34 20 53.5C20 73.5 36.2 86 55.5 84.5C64.5 83.8 72.2 79.4 77.2 73C64.8 76.2 50.8 71 44.2 59.5C37.5 47.6 40.5 31.8 54 16Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M35 28C29 34 25.5 42 25.2 50" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="3.2" strokeLinecap="round" />
          {/* Perched tiny glowing star */}
          <path
            d="M65 30L68.4 40.2L79 42.2L68.4 45.6L65 56L61.6 45.6L51 42.2L61.6 40.2Z"
            fill="#FFF7D6"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="76" cy="24" r="2.5" fill="#FFF7D6" />
        </g>
      ) : null}

      {/* 4. Miniature Royal Pastel Crown */}
      {knownKey === 'crown' ? (
        <g>
          <path
            d="M17 66L13 33L32 47L48 23L64 47L83 33L79 66C78.4 70.5 74.6 74 70 74H26C21.4 74 17.6 70.5 17 66Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Pearl tips */}
          <circle cx="13" cy="31" r="4.5" fill="#FFF6D6" stroke={INK} strokeWidth="2" />
          <circle cx="48" cy="20" r="5.5" fill="#FFF6D6" stroke={INK} strokeWidth="2" />
          <circle cx="83" cy="31" r="4.5" fill="#FFF6D6" stroke={INK} strokeWidth="2" />
          {/* Crown rim & pastel jewels */}
          <rect x="19" y="61" width="58" height="10" rx="5" fill="#FFE699" stroke={INK} strokeWidth="2" />
          <circle cx="32" cy="54" r="4" fill="#9CD9B8" stroke={INK} strokeWidth="1.6" />
          <circle cx="48" cy="51" r="5.2" fill="#F58AA4" stroke={INK} strokeWidth="1.8" />
          <circle cx="64" cy="54" r="4" fill="#C2B1EC" stroke={INK} strokeWidth="1.6" />
          <circle cx="46.4" cy="49.2" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
        </g>
      ) : null}

      {/* 5. Puffy Glossy Sparkle Heart */}
      {knownKey === 'sparkle-heart' ? (
        <g>
          <path
            d="M48 80C48 80 16 61.5 16 39.5C16 26.8 25.5 18 36.8 18C42.5 18 46.2 21 48 24.8C49.8 21 53.5 18 59.2 18C70.5 18 80 26.8 80 39.5C80 61.5 48 80 48 80Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Plump specular highlight */}
          <path d="M26 32C28 26 33 23.5 38 24" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="24" cy="39" r="2.2" fill="#FFFFFF" fillOpacity="0.72" />
          {/* Radiating sparkle stars */}
          <path d="M77 17L78.8 22.2L84 24L78.8 25.8L77 31L75.2 25.8L70 24L75.2 22.2Z" fill="#FFF2B3" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M16 62L17.4 66L21.5 67.4L17.4 68.8L16 73L14.6 68.8L10.5 67.4L14.6 66Z" fill="#FFF2B3" />
        </g>
      ) : null}

      {/* 6. Glossy Winter Snow-Globe Topper */}
      {knownKey === 'snow-globe' ? (
        <g>
          {/* Crystal glass dome */}
          <circle cx="48" cy="45" r="28" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.5" />
          {/* Soft snowy hills inside dome */}
          <path
            d="M24 58C33 52 63 52 72 58C67 67 58 72 48 72C38 72 29 67 24 58Z"
            fill="#FFFDF9"
          />
          {/* Tiny evergreen pine tree inside globe */}
          <path
            d="M48 28L36 46H42L33 58H63L54 46H60L48 28Z"
            fill="#3F8D6A"
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Snow dusting on mini pine */}
          <path d="M48 29L43 37C46 38.5 50 38.5 53 37L48 29Z" fill="#FFFFFF" fillOpacity="0.88" />
          {/* Tiny golden star atop mini pine */}
          <path
            d="M48 21L49.9 25.4L54.5 26.8L49.9 28.2L48 32.6L46.1 28.2L41.5 26.8L46.1 25.4Z"
            fill="#FFE38A"
            stroke={INK}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Floating golden & white snow sparkles */}
          <g
            className="yw-shimmer-glint"
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <circle cx="31" cy="39" r="2.2" fill="#FFFFFF" />
            <circle cx="65" cy="36" r="2" fill="#FFF2B3" />
            <circle cx="35" cy="29" r="1.6" fill="#FFF2B3" />
            <circle cx="66" cy="49" r="1.8" fill="#FFFFFF" />
            <path d="M62 25L63.2 28.2L66.5 29.4L63.2 30.6L62 33.8L60.8 30.6L57.5 29.4L60.8 28.2Z" fill="#FFF5C2" />
          </g>
          {/* Sculpted warm-gold & cream pedestal base */}
          <path
            d="M27 67H69L73 81C73.6 83.4 71.8 85.5 69.3 85.5H26.7C24.2 85.5 22.4 83.4 23 81L27 67Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect x="35" y="73" width="26" height="6.5" rx="3.25" fill="#FFF6D6" stroke="#9F6B20" strokeWidth="1.3" />
          <circle cx="48" cy="76.2" r="2" fill="#E3597C" />
          {/* Curved glass specular reflection */}
          <path d="M28 35C31 27 37.5 22.5 45 21.8" stroke="#FFFFFF" strokeOpacity="0.92" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="25.5" cy="42" r="2" fill="#FFFFFF" fillOpacity="0.78" />
        </g>
      ) : null}
    </svg>
  );
}
