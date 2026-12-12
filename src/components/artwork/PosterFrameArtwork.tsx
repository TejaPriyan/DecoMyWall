import React from 'react';

export interface PosterCornerFlourishProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  size?: number;
  accentColor?: string;
  title?: string;
}

const CORNER_ROTATION = {
  'top-left': undefined,
  'top-right': 'scale(-1, 1)',
  'bottom-left': 'scale(1, -1)',
  'bottom-right': 'scale(-1, -1)',
} as const;

/**
 * Print-safe archival letterpress corner flourish for the Keepsake Poster.
 */
export function PosterCornerFlourish({
  position = 'top-left',
  size = 54,
  accentColor = '#D4A44C',
  title,
  className,
  style,
  ...rest
}: PosterCornerFlourishProps) {
  const transform = CORNER_ROTATION[position];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={className}
      style={{ transform, ...style }}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path d="M6 58V14C6 9.6 9.6 6 14 6H58" stroke="#162238" strokeWidth="1.6" />
      <path d="M12 52V18C12 14.7 14.7 12 18 12H52" stroke={accentColor} strokeWidth="1.2" />
      <path d="M22 18C26 18 30 22 30 26C26 26 22 22 22 18Z" fill="#1F4E46" fillOpacity="0.72" />
      <path d="M18 22C18 26 22 30 26 30C26 26 22 22 18 22Z" fill={accentColor} fillOpacity="0.82" />
      <circle cx="15.5" cy="15.5" r="2.2" fill="#162238" />
    </svg>
  );
}

export interface PosterOrnamentDividerProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  accentColor?: string;
  title?: string;
}

/**
 * Archival header crest ornament for the printable Keepsake Poster.
 */
export function PosterHeaderOrnament({
  accentColor = '#D4A44C',
  title,
  className,
  ...rest
}: PosterOrnamentDividerProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 44"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <line x1="12" y1="22" x2="136" y2="22" stroke="#162238" strokeOpacity="0.34" strokeWidth="1.2" />
      <line x1="224" y1="22" x2="348" y2="22" stroke="#162238" strokeOpacity="0.34" strokeWidth="1.2" />
      <line x1="48" y1="26" x2="128" y2="26" stroke={accentColor} strokeOpacity="0.65" strokeWidth="0.9" />
      <line x1="232" y1="26" x2="312" y2="26" stroke={accentColor} strokeOpacity="0.65" strokeWidth="0.9" />
      {/* Botanical side leaves */}
      <path d="M142 22C148 15 156 14 162 18C156 23 148 25 142 22Z" fill="#1F4E46" fillOpacity="0.75" />
      <path d="M218 22C212 15 204 14 198 18C204 23 212 25 218 22Z" fill="#1F4E46" fillOpacity="0.75" />
      {/* Center woven star crest */}
      <circle cx="180" cy="22" r="14" fill="#FBF7F0" stroke={accentColor} strokeWidth="1.4" />
      <path d="M180 12L182.4 19.6L190 22L182.4 24.4L180 32L177.6 24.4L170 22L177.6 19.6L180 12Z" fill="#162238" />
      <circle cx="180" cy="22" r="2.2" fill={accentColor} />
    </svg>
  );
}

/**
 * Archival footer colophon ornament for the printable Keepsake Poster.
 */
export function PosterFooterOrnament({
  accentColor = '#D4A44C',
  title,
  className,
  ...rest
}: PosterOrnamentDividerProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 280 32"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <line x1="8" y1="16" x2="110" y2="16" stroke="#162238" strokeOpacity="0.28" strokeWidth="1.1" />
      <line x1="170" y1="16" x2="272" y2="16" stroke="#162238" strokeOpacity="0.28" strokeWidth="1.1" />
      <circle cx="122" cy="16" r="2.2" fill={accentColor} />
      <circle cx="158" cy="16" r="2.2" fill={accentColor} />
      <path d="M140 6L142.3 13.7L150 16L142.3 18.3L140 26L137.7 18.3L130 16L137.7 13.7L140 6Z" fill={accentColor} />
    </svg>
  );
}

export interface PosterFrameArtworkProps {
  children?: React.ReactNode;
  accentColor?: string;
  brandName?: string;
  yearLabel?: string;
  className?: string;
}

/**
 * Print-friendly archival keepsake frame wrapping poster content with letterpress borders,
 * corner flourishes, header crest, and colophon footer ornament.
 */
export function PosterFrameArtwork({
  children,
  accentColor = '#D4A44C',
  brandName = 'Yearwoven',
  yearLabel = '2026 - 2027',
  className,
}: PosterFrameArtworkProps) {
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        backgroundColor: '#FBF7F0',
        color: '#252320',
        border: '1.5px solid rgba(22, 34, 56, 0.28)',
        borderRadius: '14px',
        padding: 'clamp(1.5rem, 4vw, 3rem)',
        boxShadow: 'inset 0 0 0 8px #FBF7F0, inset 0 0 0 9px rgba(212, 164, 76, 0.45)',
      }}
    >
      {/* Four archival corner flourishes */}
      <PosterCornerFlourish
        position="top-left"
        accentColor={accentColor}
        style={{ position: 'absolute', top: '10px', left: '10px', pointerEvents: 'none' }}
      />
      <PosterCornerFlourish
        position="top-right"
        accentColor={accentColor}
        style={{ position: 'absolute', top: '10px', right: '10px', pointerEvents: 'none' }}
      />
      <PosterCornerFlourish
        position="bottom-left"
        accentColor={accentColor}
        style={{ position: 'absolute', bottom: '10px', left: '10px', pointerEvents: 'none' }}
      />
      <PosterCornerFlourish
        position="bottom-right"
        accentColor={accentColor}
        style={{ position: 'absolute', bottom: '10px', right: '10px', pointerEvents: 'none' }}
      />

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
        <PosterHeaderOrnament accentColor={accentColor} style={{ width: '100%', maxWidth: '340px', height: 'auto' }} />
      </div>

      {children}

      <div
        style={{
          marginTop: '2rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.35rem',
        }}
      >
        <PosterFooterOrnament accentColor={accentColor} style={{ width: '100%', maxWidth: '240px', height: 'auto' }} />
        <p
          style={{
            margin: 0,
            fontSize: '0.75rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#5B554D',
          }}
        >
          {brandName} Keepsake Archive {yearLabel}
        </p>
      </div>
    </div>
  );
}
