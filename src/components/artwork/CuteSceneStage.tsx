import React from 'react';
import { CuteTopper, type CuteTopperKey } from './CuteToppers';

export type SceneLayoutKey = 'wish_tree' | 'memory_wall' | 'constellation';

export interface SceneGiftSlot {
  /** Horizontal center percentage (0..100) within the 3:4 scene stage. */
  x: number;
  /** Vertical center percentage (0..100) within the 3:4 scene stage. */
  y: number;
  /** Gentle resting tilt in degrees for natural DecoMyTree charm. */
  tilt: number;
}

/**
 * Twelve curated, generously spaced non-overlapping hanging positions per 3:4 3D clay scene,
 * calibrated directly to the Wish Tree tiers (1-3-4-4), Cozy Wall fairy-light cords (4-4-4),
 * and Cozy Gift House roofline/eaves/facade (2-4-3-3) in `public/assets/cute/*.png`,
 * keeping charms and sender pills clear of stage chevrons and scene landmarks on 360px-390px phones.
 */
export const SCENE_GIFT_SLOTS: Record<SceneLayoutKey, readonly SceneGiftSlot[]> = {
  // Exact DecoMyTree 1-3-4-4 pyramid calibrated across the frosted evergreen boughs above the cream pot
  wish_tree: [
    // Row 1 (1)
    { x: 50, y: 23.5, tilt: -2 },
    // Row 2 (3)
    { x: 31, y: 39.5, tilt: -4 },
    { x: 50, y: 39, tilt: 2 },
    { x: 69, y: 39.5, tilt: 4 },
    // Row 3 (4)
    { x: 21.5, y: 55, tilt: -5 },
    { x: 40.5, y: 54.5, tilt: -2 },
    { x: 59.5, y: 54.5, tilt: 2 },
    { x: 78.5, y: 55, tilt: 5 },
    // Row 4 (4)
    { x: 18, y: 70.5, tilt: -4 },
    { x: 39, y: 70, tilt: -2 },
    { x: 61, y: 70, tilt: 2 },
    { x: 82, y: 70.5, tilt: 4 },
  ],
  // Clean 4-4-4 3-row draped fairy-light string layout calibrated to cozy-wall-3d.png
  // Outer columns at x: 26 / 74 comfortably clear the mid-height < / > stage chevrons on 390px phones
  memory_wall: [
    // Row 1 (4 along top draped garland)
    { x: 26, y: 33, tilt: -4 },
    { x: 42, y: 36.5, tilt: -1 },
    { x: 58, y: 36.5, tilt: 1 },
    { x: 74, y: 33, tilt: 4 },
    // Row 2 (4 along middle draped garland)
    { x: 26, y: 50, tilt: -3 },
    { x: 42, y: 53.5, tilt: 2 },
    { x: 58, y: 53.5, tilt: -2 },
    { x: 74, y: 50, tilt: 3 },
    // Row 3 (4 along lower draped garland)
    { x: 26, y: 67, tilt: -4 },
    { x: 42, y: 70.5, tilt: -1 },
    { x: 58, y: 70.5, tilt: 1 },
    { x: 74, y: 67, tilt: 4 },
  ],
  // Charming 2-4-3-3 roofline/eaves/facade hanging layout calibrated to cozy-house-3d.png
  constellation: [
    // Row 1 (2 in starry sky well clear of the chimney top & smoke puff)
    { x: 34, y: 25, tilt: -4 },
    { x: 67, y: 25, tilt: 4 },
    // Row 2 (4 along upper eaves, shingled roof & flanking snowy pines)
    { x: 18, y: 42, tilt: -5 },
    { x: 39, y: 41.5, tilt: -2 },
    { x: 61, y: 41.5, tilt: 2 },
    { x: 82, y: 42, tilt: 5 },
    // Row 3 (3 along glowing cottage eaves & porch fairy lights)
    { x: 23, y: 57.5, tilt: -4 },
    { x: 50, y: 57, tilt: 2 },
    { x: 77, y: 57.5, tilt: 4 },
    // Row 4 (3 nestled along snowy porch, cottage facade & snowdrifts)
    { x: 22, y: 73.5, tilt: -3 },
    { x: 50, y: 73, tilt: -2 },
    { x: 78, y: 73.5, tilt: 3 },
  ],
} as const;

export const SCENE_IMAGE_MAP: Record<SceneLayoutKey, string> = {
  wish_tree: '/assets/cute/wish-tree-3d.webp',
  memory_wall: '/assets/cute/cozy-wall-3d.webp',
  constellation: '/assets/cute/cozy-house-3d.webp',
} as const;

export const SCENE_TOPPER_POSITION: Record<SceneLayoutKey, { x: number; y: number; size: number }> = {
  wish_tree: { x: 50, y: 12.2, size: 64 },
  memory_wall: { x: 50, y: 12.6, size: 58 },
  constellation: { x: 50, y: 15, size: 60 },
} as const;

const FAIRY_BULBS: Record<SceneLayoutKey, ReadonlyArray<{ cx: number; cy: number; r: number }>> = {
  wish_tree: [
    { cx: 132, cy: 92, r: 5 },
    { cx: 150, cy: 100, r: 5 },
    { cx: 176, cy: 103, r: 4.5 },
    { cx: 118, cy: 132, r: 5 },
    { cx: 141, cy: 141, r: 5.5 },
    { cx: 164, cy: 145, r: 5.5 },
    { cx: 189, cy: 142, r: 5 },
    { cx: 99, cy: 174, r: 5.5 },
    { cx: 131, cy: 184, r: 5.5 },
    { cx: 162, cy: 180, r: 5.5 },
    { cx: 192, cy: 171, r: 5 },
    { cx: 95, cy: 212, r: 5.5 },
    { cx: 136, cy: 224, r: 6 },
    { cx: 172, cy: 228, r: 6 },
    { cx: 204, cy: 218, r: 5.5 },
    { cx: 82, cy: 256, r: 5.5 },
    { cx: 124, cy: 268, r: 6 },
    { cx: 160, cy: 265, r: 6 },
    { cx: 198, cy: 256, r: 5.5 },
    { cx: 220, cy: 245, r: 5 },
  ],
  memory_wall: [
    { cx: 70, cy: 128, r: 6 },
    { cx: 92, cy: 136, r: 6 },
    { cx: 114, cy: 142, r: 6 },
    { cx: 138, cy: 145, r: 6 },
    { cx: 162, cy: 145, r: 6 },
    { cx: 186, cy: 142, r: 6 },
    { cx: 208, cy: 136, r: 6 },
    { cx: 230, cy: 128, r: 6 },
    { cx: 70, cy: 195, r: 6 },
    { cx: 92, cy: 203, r: 6 },
    { cx: 114, cy: 209, r: 6 },
    { cx: 138, cy: 212, r: 6 },
    { cx: 162, cy: 212, r: 6 },
    { cx: 186, cy: 209, r: 6 },
    { cx: 208, cy: 203, r: 6 },
    { cx: 230, cy: 195, r: 6 },
    { cx: 70, cy: 260, r: 6 },
    { cx: 92, cy: 268, r: 6 },
    { cx: 114, cy: 274, r: 6 },
    { cx: 138, cy: 277, r: 6 },
    { cx: 162, cy: 277, r: 6 },
    { cx: 186, cy: 274, r: 6 },
    { cx: 208, cy: 268, r: 6 },
    { cx: 230, cy: 260, r: 6 },
  ],
  constellation: [
    // Warm cottage roofline & front gable fairy-light string
    { cx: 116, cy: 174, r: 5.5 },
    { cx: 108, cy: 189, r: 5.5 },
    { cx: 99, cy: 204, r: 5.5 },
    { cx: 87, cy: 219, r: 5.5 },
    { cx: 77, cy: 232, r: 5.5 },
    { cx: 125, cy: 190, r: 5.5 },
    { cx: 136, cy: 207, r: 5.5 },
    { cx: 147, cy: 229, r: 5.5 },
    { cx: 158, cy: 240, r: 6 },
    // Right cottage eave fairy-light garland
    { cx: 171, cy: 247, r: 5.5 },
    { cx: 184, cy: 250, r: 5.5 },
    { cx: 193, cy: 251, r: 5.5 },
    { cx: 204, cy: 248, r: 5.5 },
    { cx: 215, cy: 246, r: 5.5 },
    { cx: 224, cy: 245, r: 5.5 },
    { cx: 232, cy: 239, r: 5 },
    // Front wooden porch fairy-light bulbs
    { cx: 103, cy: 245, r: 5 },
    { cx: 94, cy: 254, r: 5 },
    { cx: 115, cy: 256, r: 5 },
    { cx: 126, cy: 265, r: 5 },
    { cx: 131, cy: 275, r: 5 },
  ],
};

const SNOW_PARTICLES: ReadonlyArray<{
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  warm?: boolean;
}> = [
  { left: '8%', top: '8%', size: 4, delay: '0s', duration: '9s' },
  { left: '19%', top: '18%', size: 3, delay: '1.8s', duration: '11s', warm: true },
  { left: '31%', top: '6%', size: 4.5, delay: '3.2s', duration: '10s' },
  { left: '44%', top: '14%', size: 3, delay: '0.9s', duration: '12s' },
  { left: '58%', top: '9%', size: 4, delay: '4.1s', duration: '9.5s', warm: true },
  { left: '72%', top: '16%', size: 3.5, delay: '2.4s', duration: '11.5s' },
  { left: '85%', top: '10%', size: 4, delay: '0.5s', duration: '10.5s' },
  { left: '92%', top: '24%', size: 3, delay: '3.8s', duration: '12.5s', warm: true },
  { left: '14%', top: '42%', size: 3, delay: '2.1s', duration: '11s' },
  { left: '88%', top: '48%', size: 3.5, delay: '1.2s', duration: '9.8s' },
  { left: '26%', top: '28%', size: 2.5, delay: '4.6s', duration: '13s', warm: true },
  { left: '66%', top: '31%', size: 3, delay: '2.9s', duration: '10.8s' },
];

const SCENE_ALT_LABELS: Record<SceneLayoutKey, string> = {
  wish_tree: 'Cozy 3D frosted evergreen wish tree with warm fairy lights',
  memory_wall: 'Cozy 3D scalloped corkboard memory wall draped with warm fairy lights and pastel ribbons',
  constellation: 'Cozy 3D snowy winter gift cottage with warm glowing windows, fairy-light eaves, and starry night sky',
};

export interface CuteSceneBackdropProps {
  layoutKey: SceneLayoutKey;
  topperKey?: CuteTopperKey | null;
  showTopper?: boolean;
  topperSize?: number;
  priority?: boolean;
  alt?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Renders the 3:4 generated 3D clay backdrop (`wish-tree-3d.webp`, `cozy-wall-3d.webp`,
 * or `cozy-house-3d.webp`) layered with softly glowing SVG fairy-light halos,
 * twinkling sparkles, gentle reduced-motion-safe falling snow/starlight, and the wall's `CuteTopper`.
 */
export function CuteSceneBackdrop({
  layoutKey = 'wish_tree',
  topperKey = 'star',
  showTopper = true,
  topperSize,
  priority = false,
  alt,
  className,
  children,
}: CuteSceneBackdropProps) {
  const knownLayout: SceneLayoutKey =
    layoutKey === 'memory_wall' || layoutKey === 'constellation' ? layoutKey : 'wish_tree';

  const imgSrc = SCENE_IMAGE_MAP[knownLayout];
  const topperPos = SCENE_TOPPER_POSITION[knownLayout];
  const bulbs = FAIRY_BULBS[knownLayout];
  const resolvedTopperSize = topperSize ?? topperPos.size;

  const isPositioned = Boolean(className && /\b(absolute|fixed)\b/.test(className));
  const hasAspectOrHeight = Boolean(className && /\b(aspect-|h-|inset-)\b/.test(className));

  const wrapperClasses = [
    isPositioned ? '' : 'relative',
    hasAspectOrHeight ? '' : 'aspect-[3/4] w-full',
    'overflow-hidden',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClasses}>
      {/* Generated 3D clay scene illustration */}
      <img
        src={imgSrc}
        alt={alt ?? SCENE_ALT_LABELS[knownLayout]}
        draggable={false}
        decoding="async"
        loading={priority ? 'eager' : undefined}
        fetchPriority={priority ? 'high' : undefined}
        className="pointer-events-none block h-full w-full select-none object-cover"
      />

      {/* Crisp SVG fairy-light halos, twinkling sparkles, and starry dream-threads */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 300 400"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Soft warm fairy-light bulb halos aligned onto the 3D scene lights */}
        <g
          className="yw-fairy-glow"
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          {bulbs.map((bulb, index) => (
            <circle
              key={index}
              cx={bulb.cx}
              cy={bulb.cy}
              r={bulb.r}
              fill="#FFE9A3"
              fillOpacity="0.36"
            />
          ))}
        </g>

        {/* Subtle ambient twinkling four-point sparkles */}
        <g
          className="yw-twinkle"
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          {knownLayout === 'wish_tree' ? (
            <>
              <path d="M56 76L57.8 81.2L63 83L57.8 84.8L56 90L54.2 84.8L49 83L54.2 81.2Z" fill="#FFFDF4" fillOpacity="0.9" />
              <path d="M242 96L243.6 100.4L248 102L243.6 103.6L242 108L240.4 103.6L236 102L240.4 100.4Z" fill="#FFF2BA" fillOpacity="0.9" />
              <circle cx="42" cy="148" r="2" fill="#FFFDF4" fillOpacity="0.72" />
              <circle cx="264" cy="176" r="2.2" fill="#FFFDF4" fillOpacity="0.72" />
              <circle cx="212" cy="48" r="1.8" fill="#FFF2BA" fillOpacity="0.8" />
            </>
          ) : null}

          {knownLayout === 'memory_wall' ? (
            <>
              <path d="M40 44L41.5 48.5L46 50L41.5 51.5L40 56L38.5 51.5L34 50L38.5 48.5Z" fill="#FFF3C2" fillOpacity="0.85" />
              <path d="M266 56L267.5 60.5L272 62L267.5 63.5L266 68L264.5 63.5L260 62L264.5 60.5Z" fill="#FFF3C2" fillOpacity="0.85" />
              <circle cx="150" cy="78" r="2" fill="#FFE8A8" fillOpacity="0.75" />
            </>
          ) : null}

          {knownLayout === 'constellation' ? (
            <>
              <path d="M56 54L57.6 58.4L62 60L57.6 61.6L56 66L54.4 61.6L50 60L54.4 58.4Z" fill="#FFF7D6" fillOpacity="0.95" />
              <path d="M253 64L254.6 68.4L259 70L254.6 71.6L253 76L251.4 71.6L247 70L251.4 68.4Z" fill="#FFF3C2" fillOpacity="0.92" />
              <path d="M125 36L126.4 39.6L130 41L126.4 42.4L125 46L123.6 42.4L120 41L123.6 39.6Z" fill="#FFFDF7" fillOpacity="0.9" />
              <circle cx="182" cy="80" r="2.2" fill="#FFE8A3" fillOpacity="0.86" />
              <circle cx="63" cy="127" r="2" fill="#FFFDF7" fillOpacity="0.84" />
              <circle cx="231" cy="122" r="1.8" fill="#FFE8A3" fillOpacity="0.82" />
            </>
          ) : null}
        </g>
      </svg>

      {/* Delicate reduced-motion-safe falling snow & starlight dust */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {SNOW_PARTICLES.map((particle, index) => (
          <span
            key={index}
            className="yw-snow-dot pointer-events-none absolute"
            style={{
              left: particle.left,
              top: particle.top,
              width: '12px',
              height: '68px',
              animationDelay: particle.delay,
              animationDuration: particle.duration,
            }}
          >
            <span
              className="block rounded-full"
              style={{
                width: `${particle.size}px`,
                height: `${particle.size}px`,
                backgroundColor: particle.warm
                  ? 'rgba(255, 238, 184, 0.78)'
                  : 'rgba(255, 253, 246, 0.72)',
                boxShadow: particle.warm
                  ? '0 0 6px rgba(255, 232, 163, 0.55)'
                  : '0 0 5px rgba(255, 255, 255, 0.45)',
              }}
            />
          </span>
        ))}
      </div>

      {/* Positioned glossy CuteTopper crowning the scene */}
      {showTopper && topperKey ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 select-none"
          style={{
            left: `${topperPos.x}%`,
            top: `${topperPos.y}%`,
            transform: 'translate(-50%, -50%)',
            filter: 'drop-shadow(0 6px 10px rgba(8, 22, 20, 0.34))',
          }}
        >
          <CuteTopper topperKey={topperKey} size={resolvedTopperSize} animated />
        </div>
      ) : null}

      {/* Smooth dark-pine atmospheric top & bottom blend so scene melts into full-bleed canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0b2522]/70 via-[#0b2522]/22 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0b2522] via-[#0b2522]/50 to-transparent"
      />

      {children}
    </div>
  );
}
