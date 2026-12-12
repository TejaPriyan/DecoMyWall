import React, { useId } from 'react';

export interface IllustrationProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  title?: string;
}

/**
 * Editorial empty-state illustration for the creator dashboard before any walls exist.
 */
export function EmptyDashboardIllustration({ title, className, ...rest }: IllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const paperId = `yw-edash-paper-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 240"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={paperId} x1="80" y1="30" x2="280" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBF7F0" />
          <stop offset="100%" stopColor="#F3ECE0" />
        </linearGradient>
      </defs>

      {/* Soft archival backdrop arch */}
      <path
        d="M54 202V116C54 57.5 101.5 16 180 16C258.5 16 306 57.5 306 116V202H54Z"
        fill="#F3ECE0"
        stroke="#D4A44C"
        strokeOpacity="0.38"
        strokeWidth="1.25"
      />

      {/* Constellation thread behind the 3 gift-set cards */}
      <path
        d="M84 90C132 58 228 58 276 90"
        stroke="#D4A44C"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeDasharray="3 4"
      />
      <circle cx="180" cy="48" r="3" fill="#D4A44C" />
      <circle cx="106" cy="76" r="2.2" fill="#9589B3" />
      <circle cx="254" cy="76" r="2.2" fill="#D97864" />

      {/* Left ghost card */}
      <g transform="translate(76 96) rotate(-7)">
        <rect width="84" height="96" rx="10" fill={`url(#${paperId})`} stroke="#162238" strokeOpacity="0.2" strokeWidth="1.2" />
        <rect x="14" y="18" width="42" height="5" rx="2.5" fill="#9589B3" fillOpacity="0.55" />
        <rect x="14" y="32" width="56" height="4" rx="2" fill="#252320" fillOpacity="0.22" />
        <rect x="14" y="42" width="46" height="4" rx="2" fill="#252320" fillOpacity="0.16" />
      </g>

      {/* Right ghost card */}
      <g transform="translate(202 88) rotate(7)">
        <rect width="84" height="96" rx="10" fill={`url(#${paperId})`} stroke="#162238" strokeOpacity="0.2" strokeWidth="1.2" />
        <rect x="14" y="18" width="44" height="5" rx="2.5" fill="#D97864" fillOpacity="0.6" />
        <rect x="14" y="32" width="56" height="4" rx="2" fill="#252320" fillOpacity="0.22" />
        <rect x="14" y="42" width="40" height="4" rx="2" fill="#252320" fillOpacity="0.16" />
      </g>

      {/* Center hero keepsake card with ribbon bow */}
      <g transform="translate(132 76)">
        <rect x="3" y="6" width="98" height="118" rx="12" fill="#162238" fillOpacity="0.09" />
        <rect width="98" height="118" rx="12" fill="#FBF7F0" stroke="#162238" strokeOpacity="0.28" strokeWidth="1.4" />
        <line x1="49" y1="0" x2="49" y2="118" stroke="#D4A44C" strokeOpacity="0.55" strokeWidth="2.5" />
        <line x1="0" y1="54" x2="98" y2="54" stroke="#D4A44C" strokeOpacity="0.55" strokeWidth="2.5" />
        {/* Woven center medallion */}
        <circle cx="49" cy="54" r="16" fill="#162238" />
        <path
          d="M49 43C50.1 49.4 53.6 52.9 60 54C53.6 55.1 50.1 58.6 49 65C47.9 58.6 44.4 55.1 38 54C44.4 52.9 47.9 49.4 49 43Z"
          fill="#E8C67D"
        />
        <rect x="20" y="84" width="58" height="5" rx="2.5" fill="#162238" fillOpacity="0.4" />
        <rect x="30" y="96" width="38" height="4" rx="2" fill="#1F4E46" fillOpacity="0.45" />
      </g>

      {/* Botanical baseline */}
      <line x1="36" y1="204" x2="324" y2="204" stroke="#162238" strokeOpacity="0.2" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M58 204C62 192 74 185 88 186C82 197 72 203 58 204Z" fill="#1F4E46" fillOpacity="0.72" />
      <path d="M302 204C298 192 286 185 272 186C278 197 288 203 302 204Z" fill="#1F4E46" fillOpacity="0.72" />
    </svg>
  );
}

/**
 * Editorial empty-state illustration for a memory wall awaiting its first contribution.
 */
export function EmptyWallIllustration({ title, className, ...rest }: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 230"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}

      {/* Framed linen wall board */}
      <rect x="34" y="24" width="292" height="178" rx="18" fill="#F3ECE0" stroke="#162238" strokeOpacity="0.22" strokeWidth="1.4" />
      <rect x="46" y="36" width="268" height="154" rx="11" fill="#FBF7F0" stroke="#D4A44C" strokeOpacity="0.42" strokeDasharray="4 4" />

      {/* Hanging silk twine across top of wall */}
      <path d="M52 72C122 96 238 96 308 72" stroke="#D97864" strokeWidth="1.6" strokeOpacity="0.75" />

      {/* Pinned blank keepsake card waiting for first memory */}
      <g transform="translate(128 74)">
        <rect x="3" y="5" width="104" height="92" rx="10" fill="#162238" fillOpacity="0.08" />
        <rect width="104" height="92" rx="10" fill="#FBF7F0" stroke="#162238" strokeOpacity="0.26" strokeWidth="1.25" />
        {/* Brass pin */}
        <circle cx="52" cy="8" r="5" fill="#D4A44C" stroke="#162238" strokeWidth="1.2" />
        {/* Invitation pen mark & lines */}
        <rect x="18" y="30" width="68" height="5" rx="2.5" fill="#162238" fillOpacity="0.25" />
        <rect x="18" y="44" width="54" height="4.5" rx="2.25" fill="#162238" fillOpacity="0.16" />
        <rect x="18" y="57" width="62" height="4.5" rx="2.25" fill="#162238" fillOpacity="0.12" />
        {/* Small star stamp */}
        <path d="M82 68L83.4 72.6L88 74L83.4 75.4L82 80L80.6 75.4L76 74L80.6 72.6L82 68Z" fill="#D4A44C" />
      </g>

      {/* Tiny hanging lantern charm on left */}
      <g className="yw-float-slow">
        <line x1="90" y1="81" x2="90" y2="96" stroke="#D4A44C" strokeWidth="1.2" />
        <ellipse cx="90" cy="110" rx="10" ry="13" fill="#E8C67D" fillOpacity="0.88" stroke="#A77B2C" strokeWidth="1.1" />
        <line x1="90" y1="123" x2="90" y2="132" stroke="#D4A44C" strokeWidth="1.2" />
      </g>

      {/* Resting botanical sprig on right */}
      <g>
        <path d="M254 156C266 138 278 122 292 108" stroke="#1F4E46" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M266 140C258 132 258 122 266 116C273 123 272 133 266 140Z" fill="#3B7468" />
        <path d="M278 124C286 124 294 128 298 136C289 138 282 134 278 124Z" fill="#6E9C8F" />
        <path d="M282 118C278 109 282 100 291 97C294 106 290 114 282 118Z" fill="#1F4E46" />
      </g>
    </svg>
  );
}

/**
 * Sealed warm-gold ribbon envelope and softly glowing lantern for the Surprise Reveal gate.
 */
export function SurpriseRevealIllustration({ title, className, ...rest }: IllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `yw-rev-bg-${uid}`;
  const goldId = `yw-rev-gold-${uid}`;
  const haloId = `yw-rev-halo-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 420 280"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={bgId} x1="20" y1="10" x2="400" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#162238" />
          <stop offset="100%" stopColor="#1E2F4D" />
        </linearGradient>
        <linearGradient id={goldId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F0D391" />
          <stop offset="55%" stopColor="#D4A44C" />
          <stop offset="100%" stopColor="#B07E2A" />
        </linearGradient>
        <radialGradient id={haloId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(210 144) rotate(90) scale(110 145)">
          <stop offset="0%" stopColor="#E8C67D" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#162238" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="10" y="10" width="400" height="260" rx="24" fill={`url(#${bgId})`} />
      <rect x="10" y="10" width="400" height="260" rx="24" fill={`url(#${haloId})`} />
      <rect x="20" y="20" width="380" height="240" rx="16" stroke="#D4A44C" strokeOpacity="0.34" strokeWidth="1.2" />

      {/* Ambient twinkling stars */}
      <g
        className="yw-twinkle"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      >
        <path d="M74 52L75.6 57.4L81 59L75.6 60.6L74 66L72.4 60.6L67 59L72.4 57.4L74 52Z" fill="#E8C67D" />
        <path d="M348 56L349.6 61.4L355 63L349.6 64.6L348 70L346.4 64.6L341 63L346.4 61.4L348 56Z" fill="#FBF7F0" />
        <circle cx="118" cy="46" r="2" fill="#EBB1A3" />
        <circle cx="304" cy="48" r="2" fill="#C2B9D6" />
      </g>

      {/* Softly glowing lantern hanging top right */}
      <g className="yw-float-slow">
        <line x1="336" y1="20" x2="336" y2="74" stroke="#E8C67D" strokeWidth="1.2" />
        <circle cx="336" cy="96" r="30" fill="#E8C67D" fillOpacity="0.22" />
        <rect x="329" y="72" width="14" height="4" rx="1.5" fill="#D4A44C" />
        <ellipse cx="336" cy="96" rx="14" ry="18" fill={`url(#${goldId})`} />
        <ellipse cx="336" cy="96" rx="7" ry="17" stroke="#FBF7F0" strokeOpacity="0.55" />
        <rect x="330" y="113" width="12" height="3.5" rx="1.5" fill="#D4A44C" />
        <line x1="336" y1="116.5" x2="336" y2="128" stroke="#E8C67D" strokeWidth="1.2" />
      </g>

      {/* Sealed archival envelope */}
      <g transform="translate(88 86)">
        <rect x="4" y="8" width="236" height="146" rx="14" fill="#0B1322" fillOpacity="0.45" />
        <rect width="236" height="146" rx="14" fill="#FBF7F0" stroke="#E8DEC8" strokeWidth="1.4" />
        {/* Inner envelope folds */}
        <path d="M10 138L94 76" stroke="#E8DEC8" strokeWidth="1.5" />
        <path d="M226 138L142 76" stroke="#E8DEC8" strokeWidth="1.5" />
        <path d="M8 12L118 90L228 12" fill="#F3ECE0" stroke="#D4A44C" strokeOpacity="0.55" strokeWidth="1.4" strokeLinejoin="round" />

        {/* Woven warm-gold silk ribbon band */}
        <rect x="0" y="68" width="236" height="14" fill={`url(#${goldId})`} fillOpacity="0.88" />
        <line x1="0" y1="71" x2="236" y2="71" stroke="#FBF7F0" strokeOpacity="0.5" strokeWidth="0.9" />
        <line x1="0" y1="79" x2="236" y2="79" stroke="#A77B2C" strokeOpacity="0.5" strokeWidth="0.9" />

        {/* Botanical sprig tucked beneath ribbon */}
        <path d="M138 74C158 58 176 48 196 42" stroke="#1F4E46" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M158 60C154 49 160 40 170 39C172 48 166 56 158 60Z" fill="#3B7468" />
        <path d="M174 52C182 54 188 58 190 66C181 66 175 61 174 52Z" fill="#1F4E46" />

        {/* Coral letterpress wax seal */}
        <circle cx="118" cy="76" r="24" fill="#D97864" />
        <circle cx="118" cy="76" r="19" stroke="#FBF7F0" strokeOpacity="0.7" strokeWidth="1.2" strokeDasharray="2 2.5" />
        <path
          d="M118 65C119.3 71.4 122.6 74.7 129 76C122.6 77.3 119.3 80.6 118 87C116.7 80.6 113.4 77.3 107 76C113.4 74.7 116.7 71.4 118 65Z"
          fill="#FBF7F0"
        />
      </g>
    </svg>
  );
}
