import React, { useId } from 'react';

export type CuteGiftCharmVariant =
  | 'strawberry-choco'
  | 'truffle-box'
  | 'matcha-choco'
  | 'chocolate-bonbon'
  | 'strawberry-cupcake'
  | 'hot-cocoa'
  | 'caramel-macaron'
  | 'candy-lollipop'
  | 'ribbon-gift-box'
  | 'crimson-gift-box'
  | 'emerald-gift-box'
  | 'blush-gift-box'
  | 'starlight-gift-box'
  | 'honey-gift-box'
  | 'lavender-gift-box'
  | 'plush-teddy'
  | 'snowglobe'
  | 'knitted-mitten'
  | 'love-letter'
  | 'mini-polaroid'
  | 'folded-note'
  | 'botanical-leaf'
  | 'woven-medallion'
  | 'lantern'
  | 'crescent'
  | 'star-charm'
  | 'crystal-bunny'
  | 'sparkle-bear'
  | 'golden-heart'
  | 'shooting-star'
  | 'fairy-jar'
  | 'velvet-choco-box';

export const CUTE_GIFT_CHARM_VARIANTS: readonly CuteGiftCharmVariant[] = [
  'strawberry-choco',
  'truffle-box',
  'matcha-choco',
  'chocolate-bonbon',
  'strawberry-cupcake',
  'hot-cocoa',
  'caramel-macaron',
  'candy-lollipop',
  'ribbon-gift-box',
  'crimson-gift-box',
  'emerald-gift-box',
  'blush-gift-box',
  'starlight-gift-box',
  'honey-gift-box',
  'lavender-gift-box',
  'plush-teddy',
  'snowglobe',
  'knitted-mitten',
  'love-letter',
  'mini-polaroid',
  'folded-note',
  'botanical-leaf',
  'woven-medallion',
  'lantern',
  'crescent',
  'star-charm',
  'crystal-bunny',
  'sparkle-bear',
  'golden-heart',
  'shooting-star',
  'fairy-jar',
  'velvet-choco-box',
] as const;

const GROUNDED_GIFT_BOX_SET = new Set<CuteGiftCharmVariant>([
  'ribbon-gift-box',
  'crimson-gift-box',
  'emerald-gift-box',
  'blush-gift-box',
  'starlight-gift-box',
  'honey-gift-box',
  'lavender-gift-box',
]);

export interface CuteGiftCharmProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  variant: CuteGiftCharmVariant;
  size?: number;
  accentColor?: string;
  selected?: boolean;
  animated?: boolean;
  shining?: boolean;
  title?: string;
}

const INK = 'rgba(104, 72, 86, 0.32)';
const FACE_INK = '#4A313D';
const SHIMMER_STYLE: React.CSSProperties = {
  transformBox: 'fill-box',
  transformOrigin: 'center',
};

/**
 * Custom y-drop endpoints for charms whose top edge sits below the default brass eyelet (y = 24),
 * ensuring zero floating gaps between the hanging string and the charm.
 */
const CHARM_CORD_EXTENSION_Y: Partial<Record<CuteGiftCharmVariant, number>> = {
  'folded-note': 27,
  'woven-medallion': 27,
  'velvet-choco-box': 27,
  'plush-teddy': 28,
  'caramel-macaron': 28,
  'truffle-box': 30,
  'golden-heart': 30,
  'love-letter': 31,
  'chocolate-bonbon': 34,
  'crystal-bunny': 35,
  'botanical-leaf': 41,
};

/**
 * 32 glossy 3D-shaded + kawaii 2D transparent SVG hanging charms and under-scene gift boxes
 * (wrapped presents, chocolates, sweets, shining crystal plushies, letters, and warm lights)
 * — 100% FREE for Deco My Wall.
 */
export function CuteGiftCharm({
  variant,
  size = 62,
  accentColor,
  selected = false,
  animated = false,
  shining = false,
  title,
  className,
  ...rest
}: CuteGiftCharmProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `yw-c1-${uid}`;
  const g2 = `yw-c2-${uid}`;
  const g3 = `yw-c3-${uid}`;
  const glow = `yw-cg-${uid}`;

  const height = Math.round((size * 92) / 80);
  const knownVariant: CuteGiftCharmVariant = CUTE_GIFT_CHARM_VARIANTS.includes(variant)
    ? variant
    : 'ribbon-gift-box';

  const isGroundedBox = GROUNDED_GIFT_BOX_SET.has(knownVariant);
  const combinedClass =
    [animated && !isGroundedBox ? 'yw-sway-gentle' : '', className]
      .filter(Boolean)
      .join(' ') || undefined;

  const hideDefaultHook =
    isGroundedBox ||
    knownVariant === 'mini-polaroid' ||
    knownVariant === 'shooting-star' ||
    knownVariant === 'hot-cocoa';
  const cordExtensionY = CHARM_CORD_EXTENSION_Y[knownVariant];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 80 92"
      width={size}
      height={height}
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
          <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>

        {knownVariant === 'strawberry-choco' ? (
          <>
            <linearGradient id={g1} x1="22" y1="18" x2="58" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8C533E" />
              <stop offset="55%" stopColor="#6B3A2A" />
              <stop offset="100%" stopColor="#4A251B" />
            </linearGradient>
            <linearGradient id={g2} x1="18" y1="44" x2="62" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFB8C9" />
              <stop offset="60%" stopColor="#F48AA4" />
              <stop offset="100%" stopColor="#DC6483" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'truffle-box' ? (
          <>
            <linearGradient id={g1} x1="14" y1="22" x2="66" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD2DF" />
              <stop offset="55%" stopColor="#F39AB4" />
              <stop offset="100%" stopColor="#D77292" />
            </linearGradient>
            <radialGradient id={g2} cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#9C6047" />
              <stop offset="60%" stopColor="#6A3826" />
              <stop offset="100%" stopColor="#452116" />
            </radialGradient>
            <linearGradient id={g3} x1="22" y1="28" x2="58" y2="72" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF5F7" />
              <stop offset="100%" stopColor="#FADCE6" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'matcha-choco' ? (
          <>
            <linearGradient id={g1} x1="18" y1="24" x2="62" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BEE3AE" />
              <stop offset="55%" stopColor="#8AC47A" />
              <stop offset="100%" stopColor="#5C9452" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="22" x2="60" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="100%" stopColor="#F4EBD7" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'chocolate-bonbon' ? (
          <>
            <radialGradient id={g1} cx="0.35" cy="0.3" r="0.75">
              <stop offset="0%" stopColor="#F5BD7E" />
              <stop offset="48%" stopColor="#C97B48" />
              <stop offset="100%" stopColor="#7C3F25" />
            </radialGradient>
            <linearGradient id={g2} x1="8" y1="36" x2="72" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE196" />
              <stop offset="50%" stopColor="#F0B54B" />
              <stop offset="100%" stopColor="#D68C2E" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'strawberry-cupcake' ? (
          <>
            <linearGradient id={g1} x1="20" y1="26" x2="60" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD6E2" />
              <stop offset="60%" stopColor="#F79BB5" />
              <stop offset="100%" stopColor="#DE7392" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="52" x2="58" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF4DC" />
              <stop offset="100%" stopColor="#EBCFA4" />
            </linearGradient>
            <radialGradient id={g3} cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FF7B89" />
              <stop offset="70%" stopColor="#DA3B52" />
              <stop offset="100%" stopColor="#A62238" />
            </radialGradient>
          </>
        ) : null}

        {knownVariant === 'hot-cocoa' ? (
          <>
            <linearGradient id={g1} x1="16" y1="34" x2="60" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="65%" stopColor="#F7EBDD" />
              <stop offset="100%" stopColor="#E4CEBC" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="34" x2="54" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94583F" />
              <stop offset="100%" stopColor="#5D3020" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'caramel-macaron' ? (
          <>
            <linearGradient id={g1} x1="16" y1="26" x2="64" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E5D7FA" />
              <stop offset="60%" stopColor="#BEA6EA" />
              <stop offset="100%" stopColor="#967CC9" />
            </linearGradient>
            <linearGradient id={g2} x1="16" y1="54" x2="64" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD8C2" />
              <stop offset="60%" stopColor="#F5AD89" />
              <stop offset="100%" stopColor="#DB845E" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'candy-lollipop' ? (
          <radialGradient id={g1} cx="0.35" cy="0.3" r="0.72">
            <stop offset="0%" stopColor="#FFF3F6" />
            <stop offset="50%" stopColor="#FFA5BE" />
            <stop offset="100%" stopColor="#E5688B" />
          </radialGradient>
        ) : null}

        {knownVariant === 'ribbon-gift-box' ? (
          <>
            <linearGradient id={g1} x1="16" y1="32" x2="64" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFC2CE" />
              <stop offset="55%" stopColor="#F28FA4" />
              <stop offset="100%" stopColor="#D76780" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="18" x2="60" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE8A3" />
              <stop offset="55%" stopColor="#EAB44C" />
              <stop offset="100%" stopColor="#C48829" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'plush-teddy' ? (
          <>
            <radialGradient id={g1} cx="0.38" cy="0.3" r="0.72">
              <stop offset="0%" stopColor="#F0CAA1" />
              <stop offset="62%" stopColor="#D59D6B" />
              <stop offset="100%" stopColor="#AD7345" />
            </radialGradient>
            <linearGradient id={g2} x1="24" y1="54" x2="56" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8DFC6" />
              <stop offset="100%" stopColor="#72AE8D" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'snowglobe' ? (
          <>
            <radialGradient id={g1} cx="0.35" cy="0.28" r="0.75">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="38%" stopColor="#D9EEFF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#9AC4E8" stopOpacity="0.95" />
            </radialGradient>
            <linearGradient id={g2} x1="20" y1="62" x2="60" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F7DFC0" />
              <stop offset="100%" stopColor="#D6A979" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'knitted-mitten' ? (
          <>
            <linearGradient id={g1} x1="18" y1="26" x2="62" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFA798" />
              <stop offset="60%" stopColor="#E87767" />
              <stop offset="100%" stopColor="#C45345" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="22" x2="58" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#F0E3D1" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'love-letter' ? (
          <>
            <linearGradient id={g1} x1="14" y1="30" x2="66" y2="76" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="65%" stopColor="#F9EFE0" />
              <stop offset="100%" stopColor="#EAD8BF" />
            </linearGradient>
            <radialGradient id={g2} cx="0.38" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FF97B1" />
              <stop offset="65%" stopColor="#E3597C" />
              <stop offset="100%" stopColor="#B83B5C" />
            </radialGradient>
          </>
        ) : null}

        {knownVariant === 'mini-polaroid' ? (
          <>
            <linearGradient id={g1} x1="18" y1="24" x2="62" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F4ECE1" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="30" x2="58" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9B8FD1" />
              <stop offset="55%" stopColor="#F7A79B" />
              <stop offset="100%" stopColor="#FFE1A6" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'folded-note' ? (
          <>
            <linearGradient id={g1} x1="16" y1="26" x2="64" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7E2" />
              <stop offset="55%" stopColor="#FDE4B6" />
              <stop offset="100%" stopColor="#ECC584" />
            </linearGradient>
            <linearGradient id={g2} x1="16" y1="44" x2="64" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C9B7F0" />
              <stop offset="100%" stopColor="#947ECE" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'botanical-leaf' ? (
          <>
            <radialGradient id={g1} cx="0.35" cy="0.3" r="0.72">
              <stop offset="0%" stopColor="#B6E2C0" />
              <stop offset="60%" stopColor="#6BB084" />
              <stop offset="100%" stopColor="#3B7958" />
            </radialGradient>
            <radialGradient id={g2} cx="0.35" cy="0.3" r="0.72">
              <stop offset="0%" stopColor="#FFF5F8" />
              <stop offset="70%" stopColor="#FBC3D4" />
              <stop offset="100%" stopColor="#E68CA9" />
            </radialGradient>
          </>
        ) : null}

        {knownVariant === 'woven-medallion' ? (
          <>
            <radialGradient id={g1} cx="0.35" cy="0.3" r="0.75">
              <stop offset="0%" stopColor="#FFFBF0" />
              <stop offset="65%" stopColor="#F5E5C6" />
              <stop offset="100%" stopColor="#DFC291" />
            </radialGradient>
            <linearGradient id={g2} x1="20" y1="26" x2="60" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE69A" />
              <stop offset="55%" stopColor="#E5AE47" />
              <stop offset="100%" stopColor="#B77E24" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'lantern' ? (
          <>
            <radialGradient id={g1} cx="0.45" cy="0.42" r="0.62">
              <stop offset="0%" stopColor="#FFF8D9" />
              <stop offset="52%" stopColor="#FFC88A" />
              <stop offset="100%" stopColor="#EB8A5E" />
            </radialGradient>
            <linearGradient id={g2} x1="28" y1="20" x2="52" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE391" />
              <stop offset="100%" stopColor="#CF9130" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'crescent' ? (
          <radialGradient id={g1} cx="0.32" cy="0.28" r="0.75">
            <stop offset="0%" stopColor="#FFF6C4" />
            <stop offset="55%" stopColor="#F7CA63" />
            <stop offset="100%" stopColor="#D7942E" />
          </radialGradient>
        ) : null}

        {knownVariant === 'star-charm' ? (
          <radialGradient id={g1} cx="0.38" cy="0.3" r="0.72">
            <stop offset="0%" stopColor="#FFF9CF" />
            <stop offset="55%" stopColor="#FAD05E" />
            <stop offset="100%" stopColor="#DC9A2D" />
          </radialGradient>
        ) : null}

        {knownVariant === 'crystal-bunny' ? (
          <>
            <linearGradient id={g1} x1="18" y1="18" x2="62" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="38%" stopColor="#E6DCFF" />
              <stop offset="72%" stopColor="#C9E7FF" />
              <stop offset="100%" stopColor="#B8A4F2" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="22" x2="58" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFE0EE" />
              <stop offset="100%" stopColor="#F5A6C8" />
            </linearGradient>
            <linearGradient id={g3} x1="28" y1="54" x2="52" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFEFA8" />
              <stop offset="100%" stopColor="#E5A93D" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'sparkle-bear' ? (
          <>
            <radialGradient id={g1} cx="0.36" cy="0.28" r="0.75">
              <stop offset="0%" stopColor="#FFF2E3" />
              <stop offset="42%" stopColor="#FBC9B8" />
              <stop offset="78%" stopColor="#E794A0" />
              <stop offset="100%" stopColor="#C26A81" />
            </radialGradient>
            <linearGradient id={g2} x1="26" y1="52" x2="54" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF9CF" />
              <stop offset="55%" stopColor="#FBD160" />
              <stop offset="100%" stopColor="#D79025" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'golden-heart' ? (
          <>
            <linearGradient id={g1} x1="14" y1="22" x2="66" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF8CC" />
              <stop offset="35%" stopColor="#FAD366" />
              <stop offset="72%" stopColor="#E39F30" />
              <stop offset="100%" stopColor="#B8731B" />
            </linearGradient>
            <radialGradient id={g2} cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FFC0D2" />
              <stop offset="55%" stopColor="#E95A7E" />
              <stop offset="100%" stopColor="#B02C50" />
            </radialGradient>
          </>
        ) : null}

        {knownVariant === 'shooting-star' ? (
          <>
            <radialGradient id={g1} cx="0.38" cy="0.3" r="0.72">
              <stop offset="0%" stopColor="#FFFBE0" />
              <stop offset="52%" stopColor="#FCE076" />
              <stop offset="100%" stopColor="#E09B2B" />
            </radialGradient>
            <linearGradient id={g2} x1="10" y1="30" x2="66" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFADC9" />
              <stop offset="48%" stopColor="#FFE38A" />
              <stop offset="100%" stopColor="#A6E6FF" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'fairy-jar' ? (
          <>
            <linearGradient id={g1} x1="18" y1="30" x2="62" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EBF8FF" stopOpacity="0.92" />
              <stop offset="52%" stopColor="#BFE5FA" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#89BFE6" stopOpacity="0.9" />
            </linearGradient>
            <radialGradient id={g2} cx="0.5" cy="0.54" r="0.48">
              <stop offset="0%" stopColor="#FFFCE0" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#FFD978" stopOpacity="0.68" />
              <stop offset="100%" stopColor="#FFD978" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={g3} x1="28" y1="21" x2="52" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E9BE8E" />
              <stop offset="100%" stopColor="#B8824F" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'velvet-choco-box' ? (
          <>
            <linearGradient id={g1} x1="14" y1="28" x2="66" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#D8506A" />
              <stop offset="52%" stopColor="#A82442" />
              <stop offset="100%" stopColor="#6D1229" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="18" x2="60" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF3BD" />
              <stop offset="52%" stopColor="#EBB74E" />
              <stop offset="100%" stopColor="#BC7F20" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'crimson-gift-box' ? (
          <>
            <linearGradient id={g1} x1="14" y1="30" x2="66" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F25A62" />
              <stop offset="52%" stopColor="#D33542" />
              <stop offset="100%" stopColor="#9C1D2A" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="14" x2="62" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7C8" />
              <stop offset="50%" stopColor="#F2C050" />
              <stop offset="100%" stopColor="#C78A22" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'emerald-gift-box' ? (
          <>
            <linearGradient id={g1} x1="18" y1="26" x2="62" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#46A17E" />
              <stop offset="54%" stopColor="#266E54" />
              <stop offset="100%" stopColor="#164A37" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="12" x2="58" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="55%" stopColor="#F5E6C8" />
              <stop offset="100%" stopColor="#D9BE8C" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'blush-gift-box' ? (
          <>
            <linearGradient id={g1} x1="10" y1="36" x2="70" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD2DF" />
              <stop offset="55%" stopColor="#F29AB4" />
              <stop offset="100%" stopColor="#D36B8B" />
            </linearGradient>
            <linearGradient id={g2} x1="16" y1="20" x2="64" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF8E2" />
              <stop offset="52%" stopColor="#F4CA74" />
              <stop offset="100%" stopColor="#CC9536" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'starlight-gift-box' ? (
          <>
            <linearGradient id={g1} x1="14" y1="30" x2="66" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4E74BF" />
              <stop offset="52%" stopColor="#2A4684" />
              <stop offset="100%" stopColor="#172954" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="12" x2="60" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF9D2" />
              <stop offset="52%" stopColor="#F1C760" />
              <stop offset="100%" stopColor="#C18D2A" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'honey-gift-box' ? (
          <>
            <linearGradient id={g1} x1="14" y1="30" x2="66" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF1B8" />
              <stop offset="54%" stopColor="#F0BC52" />
              <stop offset="100%" stopColor="#C88725" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="14" x2="60" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F2636F" />
              <stop offset="54%" stopColor="#C93444" />
              <stop offset="100%" stopColor="#941B29" />
            </linearGradient>
          </>
        ) : null}

        {knownVariant === 'lavender-gift-box' ? (
          <>
            <linearGradient id={g1} x1="14" y1="30" x2="66" y2="84" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#D7CDFA" />
              <stop offset="54%" stopColor="#A592E6" />
              <stop offset="100%" stopColor="#725EC0" />
            </linearGradient>
            <linearGradient id={g2} x1="20" y1="14" x2="60" y2="82" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="52%" stopColor="#F2D79A" />
              <stop offset="100%" stopColor="#C7A052" />
            </linearGradient>
          </>
        ) : null}
      </defs>

      {/* Delicate golden sparkle aura for FREE shining gifts */}
      {shining ? (
        <g>
          <circle cx="40" cy="52" r="32" fill={`url(#${glow})`} opacity="0.68" />
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M11 17L12.3 20.7L16 22L12.3 23.3L11 27L9.7 23.3L6 22L9.7 20.7Z"
            fill="#FFF3B8"
          />
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M69 18L70.2 21.3L73.5 22.5L70.2 23.7L69 27L67.8 23.7L64.5 22.5L67.8 21.3Z"
            fill="#FFFFFF"
          />
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M68 70L69 72.7L71.7 73.7L69 74.7L68 77.4L67 74.7L64.3 73.7L67 72.7Z"
            fill="#FFE699"
          />
        </g>
      ) : null}

      {/* Selection radiant halo */}
      {selected ? (
        <g>
          <circle cx="40" cy="52" r="35" fill={`url(#${glow})`} />
          <circle
            cx="40"
            cy="52"
            r="34.5"
            stroke="#FFE599"
            strokeWidth="2.4"
            strokeDasharray="4 4"
          />
        </g>
      ) : null}

      {/* Golden hanging string + shiny brass eyelet ring */}
      {!hideDefaultHook ? (
        <g>
          <path d="M40 1V18" stroke="#E5B95C" strokeWidth="2.2" strokeLinecap="round" />
          {cordExtensionY ? (
            <path
              d={`M40 22V${cordExtensionY}`}
              stroke="#E5B95C"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ) : null}
          <circle cx="40" cy="19.5" r="4" fill="#FFF7DC" stroke="#C98F2E" strokeWidth="2" />
        </g>
      ) : null}

      {/* Custom hanging cord for hot-cocoa so eyelet clears the heart steam */}
      {knownVariant === 'hot-cocoa' ? (
        <g>
          <path d="M40 1V14.5" stroke="#E5B95C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M38.5 18.5L21 40" stroke="#E5B95C" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M41.5 18.5L53 40" stroke="#E5B95C" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="40" cy="16" r="3.6" fill="#FFF7DC" stroke="#C98F2E" strokeWidth="1.9" />
        </g>
      ) : null}

      {/* Custom curved hanging cord for shooting-star connecting cleanly to top star tip */}
      {knownVariant === 'shooting-star' ? (
        <g>
          <path
            d="M40 1C40 8.5 48 9 48 16.5"
            stroke="#E5B95C"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="48" cy="18.2" r="3.6" fill="#FFF7DC" stroke="#C98F2E" strokeWidth="1.9" />
        </g>
      ) : null}

      {/* 1. Strawberry Milk Chocolate Bar */}
      {knownVariant === 'strawberry-choco' ? (
        <g>
          <rect x="20" y="21" width="40" height="58" rx="8" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Glossy beveled chocolate squares */}
          <rect x="25" y="26" width="13" height="10" rx="2.5" fill="#7D4937" stroke="#4D261A" strokeWidth="1.2" />
          <rect x="42" y="26" width="13" height="10" rx="2.5" fill="#7D4937" stroke="#4D261A" strokeWidth="1.2" />
          <rect x="25" y="39" width="13" height="10" rx="2.5" fill="#7D4937" stroke="#4D261A" strokeWidth="1.2" />
          <rect x="42" y="39" width="13" height="10" rx="2.5" fill="#7D4937" stroke="#4D261A" strokeWidth="1.2" />
          {/* Specular chocolate highlights */}
          <path d="M27 28.5H34" stroke="#C99278" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.8" />
          <path d="M44 28.5H51" stroke="#C99278" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.8" />
          {/* Peeled cream foil edge */}
          <path
            d="M18 48C24 44 31 53 40 49C49 45 56 52 62 47V54H18V48Z"
            fill="#FFF7EE"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Pink strawberry wrapper */}
          <path
            d="M18 52H62V74C62 77.5 59.5 80 56 80H24C20.5 80 18 77.5 18 74V52Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cream heart emblem on wrapper */}
          <path
            d="M40 72.5C40 72.5 31 67 31 61.8C31 59 33.2 57 35.8 57C37.6 57 39.2 58 40 59.5C40.8 58 42.4 57 44.2 57C46.8 57 49 59 49 61.8C49 67 40 72.5 40 72.5Z"
            fill="#FFF7FA"
            stroke="#C94B6D"
            strokeWidth="1.3"
          />
          <path d="M23 58V73" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 2. Heart Truffle Box */}
      {knownVariant === 'truffle-box' ? (
        <g>
          <path
            d="M40 80C40 80 12 63.5 12 42.5C12 31.2 20.4 23 30.2 23C35.2 23 38.4 25.4 40 28.5C41.6 25.4 44.8 23 49.8 23C59.6 23 68 31.2 68 42.5C68 63.5 40 80 40 80Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Satin inner tray */}
          <path
            d="M40 73C40 73 18 59.5 18 43C18 35 23.8 29 30.8 29C35.2 29 38.2 31.2 40 34C41.8 31.2 44.8 29 49.2 29C56.2 29 62 35 62 43C62 59.5 40 73 40 73Z"
            fill={`url(#${g3})`}
            stroke="#E589A5"
            strokeWidth="1.4"
          />
          {/* Three glossy truffles in fluted paper cups */}
          <g>
            <circle cx="30" cy="43" r="8.2" fill="#E8C7A5" />
            <circle cx="30" cy="42.5" r="6.8" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.4" />
            <path d="M26 40.5C28 38.5 32 39.5 34 42" stroke="#FFE9D1" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="28" cy="39.5" r="1.4" fill="#FFFFFF" fillOpacity="0.7" />
          </g>
          <g>
            <circle cx="50" cy="43" r="8.2" fill="#E8C7A5" />
            <circle cx="50" cy="42.5" r="6.8" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.4" />
            <path d="M46 43.5C48.5 41 51.5 41 54 43.5" stroke="#FFB8C9" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="48" cy="39.5" r="1.4" fill="#FFFFFF" fillOpacity="0.7" />
          </g>
          <g>
            <circle cx="40" cy="58" r="8.2" fill="#E8C7A5" />
            <circle cx="40" cy="57.5" r="6.8" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.4" />
            <path d="M37 56L43 59M43 56L37 59" stroke="#F8D89C" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="38" cy="54.5" r="1.3" fill="#FFFFFF" fillOpacity="0.7" />
          </g>
          {/* Glossy rim shine */}
          <path d="M18 35C20 30 24 27 29 26.5" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 3. Matcha Chocolate Square */}
      {knownVariant === 'matcha-choco' ? (
        <g>
          <rect x="17" y="25" width="46" height="50" rx="12" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Inner bevel */}
          <rect x="22" y="30" width="36" height="40" rx="8" stroke="#4D8045" strokeOpacity="0.42" strokeWidth="1.5" />
          {/* Creamy white-chocolate glaze drizzle */}
          <path
            d="M19 37C24 44 28 31 35 38C41 44 46 31 53 39C57 43 60 39 61 36V35C61 29.5 56.5 26 51 26H29C23.5 26 19 29.5 19 35V37Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M24 51C30 47 36 55 43 50C49 46 53 53 56 51" stroke="#FFFBF0" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M25 60C32 56 40 63 48 59C52 57 54 60 55 60" stroke="#FFFBF0" strokeOpacity="0.82" strokeWidth="2.2" strokeLinecap="round" />
          {/* Little pink ribbon bow on top corner */}
          <path d="M40 25L32 20C30 22 30 27 33 28L40 25Z" fill="#F59AB3" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M40 25L48 20C50 22 50 27 47 28L40 25Z" fill="#F59AB3" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="40" cy="25" r="3" fill="#FFD3DF" stroke={INK} strokeWidth="1.4" />
          <circle cx="25" cy="31" r="2" fill="#FFFFFF" fillOpacity="0.85" />
        </g>
      ) : null}

      {/* 4. Chocolate Caramel Bonbon */}
      {knownVariant === 'chocolate-bonbon' ? (
        <g>
          {/* Left & right twisted gold foil tails */}
          <path
            d="M23 51L10 38C8 42 8 47 11 51C8 55 8 60 10 64L23 51Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M57 51L70 38C72 42 72 47 69 51C72 55 72 60 70 64L57 51Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Plump glossy bonbon sphere */}
          <ellipse cx="40" cy="51" rx="20" ry="18" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Caramel gold stripes */}
          <path d="M27 36C31 44 31 58 27 66" stroke="#FFE196" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M40 33C43 44 43 58 40 69" stroke="#FFE196" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M53 36C49 44 49 58 53 66" stroke="#FFE196" strokeWidth="3.2" strokeLinecap="round" />
          {/* Specular candy gloss */}
          <ellipse cx="32" cy="43" rx="6" ry="3.2" transform="rotate(-24 32 43)" fill="#FFFFFF" fillOpacity="0.58" />
          <circle cx="48" cy="42" r="2" fill="#FFFFFF" fillOpacity="0.52" />
        </g>
      ) : null}

      {/* 5. Strawberry Frosting Cupcake */}
      {knownVariant === 'strawberry-cupcake' ? (
        <g>
          {/* Striped paper liner */}
          <path
            d="M21 53H59L54 77C53.4 79.5 51.2 81 48.6 81H31.4C28.8 81 26.6 79.5 26 77L21 53Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="30" y1="54" x2="32.5" y2="80" stroke="#E5A2B4" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="40" y1="54" x2="40" y2="80" stroke="#E5A2B4" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="50" y1="54" x2="47.5" y2="80" stroke="#E5A2B4" strokeWidth="2.2" strokeLinecap="round" />
          {/* Fluffy swirled strawberry buttercream */}
          <path
            d="M17 51C17 44.5 22 41 27 40.5C27.5 34.5 33 30 40 30C47 30 52.5 34.5 53 40.5C58 41 63 44.5 63 51C63 55.5 59.2 58 54.5 57.5C51.5 57.2 49.5 55.5 47 57.2C44.5 58.8 42 58.5 40 57.2C38 58.5 35.5 58.8 33 57.2C30.5 55.5 28.5 57.2 25.5 57.5C20.8 58 17 55.5 17 51Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Buttercream highlight & sprinkles */}
          <path d="M24 46C28 42 34 42 38 44" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="28" cy="51" r="1.7" fill="#FFE082" />
          <circle cx="49" cy="49" r="1.7" fill="#A6E3B7" />
          <circle cx="38" cy="52" r="1.7" fill="#FFFDF7" />
          {/* Glossy red strawberry on top */}
          <path
            d="M40 34C35.5 34 32.5 30 33.5 25.5C34.3 22 37.2 20 40 20C42.8 20 45.7 22 46.5 25.5C47.5 30 44.5 34 40 34Z"
            fill={`url(#${g3})`}
            stroke={INK}
            strokeWidth="1.9"
          />
          <path d="M36 22C38 24 42 24 44 22" stroke="#5EA66A" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="37.5" cy="25.5" rx="1.6" ry="2.4" fill="#FFFFFF" fillOpacity="0.68" />
        </g>
      ) : null}

      {/* 6. Smiling Hot Cocoa Mug with Marshmallows */}
      {knownVariant === 'hot-cocoa' ? (
        <g>
          {/* Tiny heart steam */}
          <path
            d="M40 31C40 31 35 28 35 25C35 23.4 36.2 22.3 37.6 22.3C38.6 22.3 39.5 22.9 40 23.8C40.5 22.9 41.4 22.3 42.4 22.3C43.8 22.3 45 23.4 45 25C45 28 40 31 40 31Z"
            fill="#FFD1DC"
            stroke="#E589A5"
            strokeWidth="1.2"
          />
          {/* Mug handle */}
          <path
            d="M55 46H60C64.2 46 67 49.4 67 54C67 58.6 64.2 62 60 62H55"
            stroke="#E4CEBC"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M55 46H60C64.2 46 67 49.4 67 54C67 58.6 64.2 62 60 62H55"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Mug body */}
          <path
            d="M17 40H57V64C57 73 50.5 79 41.5 79H32.5C23.5 79 17 73 17 64V40Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Rich hot cocoa ellipse */}
          <ellipse cx="37" cy="40" rx="20" ry="6.2" fill={`url(#${g2})`} stroke={INK} strokeWidth="2.1" />
          {/* Floating mini marshmallows */}
          <rect x="25" y="34.5" width="9" height="6.5" rx="3" fill="#FFFDF9" stroke={INK} strokeWidth="1.5" />
          <rect x="36" y="36" width="9.5" height="6.5" rx="3" fill="#FFF4F7" stroke={INK} strokeWidth="1.5" />
          <rect x="44" y="33.5" width="8" height="6" rx="2.8" fill="#FFFDF9" stroke={INK} strokeWidth="1.5" />
          {/* Cute kawaii face on mug */}
          <circle cx="29.5" cy="58" r="2.2" fill={FACE_INK} />
          <circle cx="44.5" cy="58" r="2.2" fill={FACE_INK} />
          <circle cx="28.8" cy="57.2" r="0.8" fill="#FFFFFF" />
          <circle cx="43.8" cy="57.2" r="0.8" fill="#FFFFFF" />
          <path d="M34 60.5C35.2 62.6 38.8 62.6 40 60.5" stroke={FACE_INK} strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="25.5" cy="61" rx="3.2" ry="1.8" fill="#F8A3B3" fillOpacity="0.72" />
          <ellipse cx="48.5" cy="61" rx="3.2" ry="1.8" fill="#F8A3B3" fillOpacity="0.72" />
          {/* Mug gloss */}
          <path d="M21 48V64" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 7. Plump Double Pastel Macaron */}
      {knownVariant === 'caramel-macaron' ? (
        <g>
          {/* Top lavender shell */}
          <path
            d="M15 47C15 34 25 27 40 27C55 27 65 34 65 47C65 50.2 62.5 52 59 52H21C17.5 52 15 50.2 15 47Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
          />
          {/* Scalloped creamy caramel filling */}
          <path
            d="M16 52C19 49 23 55 27 52C31 49 35 55 40 52C45 49 49 55 53 52C57 49 61 55 64 52V60C61 63 57 57 53 60C49 63 45 57 40 60C35 63 31 57 27 60C23 63 19 57 16 60V52Z"
            fill="#FFF3D4"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Bottom peach shell */}
          <path
            d="M15 61C15 58 17.5 57 21 57H59C62.5 57 65 58 65 61C65 71.5 55 77 40 77C25 77 15 71.5 15 61Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.2"
          />
          {/* Glossy shell shine + gold drizzle pearl */}
          <path d="M23 36C27 32 34 30.5 41 31" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="52" cy="36" r="2.2" fill="#FFE496" />
          <circle cx="46" cy="40" r="1.5" fill="#FFF7FA" />
        </g>
      ) : null}

      {/* 8. Strawberry-Cream Swirl Lollipop */}
      {knownVariant === 'candy-lollipop' ? (
        <g>
          {/* Paper lollipop stick */}
          <rect x="37" y="58" width="6" height="25" rx="3" fill="#FFFBF2" stroke={INK} strokeWidth="2" />
          {/* Plump glossy candy circle */}
          <circle cx="40" cy="42" r="21" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Cream candy swirl */}
          <path
            d="M40 42C40 38 44 37 46 40C48.5 44 45 49 40 49C33.5 49 30.5 42.5 32.5 36.5C35 29.5 43.5 27 49.5 30.5C56 34.5 57.5 44 53 51C48.5 58 38 60 30.5 55.5"
            stroke="#FFFDF9"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Gloss shine */}
          <path d="M26 33C29 27 35 24.5 41 24.5" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.6" strokeLinecap="round" />
          {/* Little gold ribbon bow at stick */}
          <path d="M40 64L30 59C28.5 62 29 66.5 31.5 67.5L40 64Z" fill="#FAD06A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M40 64L50 59C51.5 62 51 66.5 48.5 67.5L40 64Z" fill="#FAD06A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="40" cy="64" r="3" fill="#FFF0B8" stroke={INK} strokeWidth="1.5" />
        </g>
      ) : null}

      {/* 9. Plump Pastel Ribbon Gift Box (Grounded Under-Scene Present) */}
      {knownVariant === 'ribbon-gift-box' ? (
        <g>
          <ellipse cx="40" cy="83.5" rx="25" ry="4.2" fill="#0B1926" fillOpacity="0.28" />
          {/* Gift box base */}
          <rect x="17" y="42" width="46" height="39" rx="8" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          {/* Gift box lid */}
          <rect x="13" y="31" width="54" height="14" rx="5.5" fill={accentColor ?? '#FFB0C0'} stroke={INK} strokeWidth="2.1" />
          {/* Satin gold ribbon vertical & horizontal */}
          <rect x="35" y="31" width="10" height="50" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.7" />
          <rect x="17" y="56" width="46" height="9" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.7" />
          {/* Fluffy satin bow loops on top */}
          <path
            d="M40 32C30 18 19 21 21 29C22.5 33.5 31.5 33.5 40 32Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M40 32C50 18 61 21 59 29C57.5 33.5 48.5 33.5 40 32Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="31.5" r="5" fill="#FFF1BC" stroke={INK} strokeWidth="1.7" />
          {/* Glossy highlights */}
          <path d="M19 35.5H31" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M22 48V53" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 9b. Classic Festive Ruby Ribbon Box (Iconic Wrapped Present) */}
      {knownVariant === 'crimson-gift-box' ? (
        <g>
          <ellipse cx="40" cy="84" rx="27" ry="4.5" fill="#0B1926" fillOpacity="0.3" />
          {/* Box body */}
          <rect x="15" y="40" width="50" height="42" rx="7.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          {/* Subtle lid cast shadow */}
          <rect x="15" y="42" width="50" height="4.5" fill="#630F1A" fillOpacity="0.28" />
          {/* Overhanging festive lid */}
          <rect x="11.5" y="29" width="57" height="14" rx="5.5" fill="#F25B63" stroke={INK} strokeWidth="2.1" />
          {/* Gleaming gold cross-ribbon */}
          <rect x="34.5" y="29" width="11" height="53" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.7" />
          <rect x="15" y="55" width="50" height="10" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.7" />
          {/* Big lush bow with flowing tails */}
          <path d="M36 33L27 45L32 45.5L39 35Z" fill="#E3AB3B" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M44 33L53 45L48 45.5L41 35Z" fill="#E3AB3B" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path
            d="M40 30C29 12 16 17 19 27C21 32.5 31 32.5 40 30Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M40 30C51 12 64 17 61 27C59 32.5 49 32.5 40 30Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="29.5" r="5.4" fill="#FFF7D4" stroke={INK} strokeWidth="1.7" />
          {/* Tiny cream gift tag dangling on right side of bow */}
          <g transform="translate(47 41) rotate(12)">
            <rect x="0" y="0" width="11.5" height="14.5" rx="3" fill="#FFF8EB" stroke={INK} strokeWidth="1.4" />
            <circle cx="5.75" cy="3.5" r="1.2" fill="#D33542" />
            <path d="M3 8.5H8.5M3 11.2H7" stroke="#C59867" strokeWidth="1.3" strokeLinecap="round" />
          </g>
          {/* Specular gloss */}
          <path d="M17 33.5H30" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M20 49V53" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 9c. Tall Emerald Pine Box with Ivory Ribbon & Holly Sprig */}
      {knownVariant === 'emerald-gift-box' ? (
        <g>
          <ellipse cx="40" cy="84.5" rx="23" ry="4.2" fill="#0B1926" fillOpacity="0.3" />
          {/* Tall rectangular evergreen box */}
          <rect x="20" y="34" width="40" height="48.5" rx="7" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <rect x="20" y="36" width="40" height="4" fill="#0D3426" fillOpacity="0.3" />
          {/* Crisp lid */}
          <rect x="16.5" y="24" width="47" height="12.5" rx="5" fill="#49A883" stroke={INK} strokeWidth="2.1" />
          {/* Soft ivory-cream ribbon wrap + gold edge pinstripes */}
          <rect x="35" y="24" width="10" height="58.5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          <rect x="20" y="54" width="40" height="9" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          <path d="M37 25V81.5M43 25V81.5" stroke="#DFB459" strokeWidth="0.9" strokeOpacity="0.7" />
          {/* Fluffy cream bow */}
          <path
            d="M40 25C30 10 19 14 21.5 22.5C23.5 27.5 32 27.5 40 25Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M40 25C50 10 61 14 58.5 22.5C56.5 27.5 48 27.5 40 25Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="24.8" r="4.6" fill="#FFFDF7" stroke={INK} strokeWidth="1.6" />
          {/* Tiny evergreen holly leaves + red berries */}
          <path d="M35 28C30 30 27 33 28 36C32 36 35 33 37 30Z" fill="#2F865E" stroke={INK} strokeWidth="1.2" />
          <path d="M45 28C50 30 53 33 52 36C48 36 45 33 43 30Z" fill="#2F865E" stroke={INK} strokeWidth="1.2" />
          <circle cx="38.2" cy="30.5" r="2.3" fill="#E14654" />
          <circle cx="41.8" cy="30.5" r="2.3" fill="#E14654" />
          <circle cx="40" cy="28" r="2.2" fill="#F25B69" />
          <path d="M21 28.5H31" stroke="#FFFFFF" strokeOpacity="0.58" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 9d. Wide Blush Polka-Dot Gift Box with Pearl Bow */}
      {knownVariant === 'blush-gift-box' ? (
        <g>
          <ellipse cx="40" cy="84" rx="29" ry="4.5" fill="#0B1926" fillOpacity="0.28" />
          {/* Wide cozy pastel pink box */}
          <rect x="12" y="45" width="56" height="37" rx="8.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          {/* Pearl polka dots across the box */}
          <circle cx="21" cy="53" r="2.6" fill="#FFF7FA" fillOpacity="0.88" />
          <circle cx="28" cy="64" r="2.4" fill="#FFF7FA" fillOpacity="0.85" />
          <circle cx="19" cy="73" r="2.3" fill="#FFF7FA" fillOpacity="0.82" />
          <circle cx="59" cy="53" r="2.6" fill="#FFF7FA" fillOpacity="0.88" />
          <circle cx="52" cy="64" r="2.4" fill="#FFF7FA" fillOpacity="0.85" />
          <circle cx="61" cy="73" r="2.3" fill="#FFF7FA" fillOpacity="0.82" />
          {/* Cozy overhanging lid */}
          <rect x="9" y="34" width="62" height="13.5" rx="6" fill="#FFC4D6" stroke={INK} strokeWidth="2.1" />
          {/* Champagne-gold satin ribbon */}
          <rect x="35" y="34" width="10" height="48" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          <rect x="12" y="59" width="56" height="8.5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          {/* Puffy double bow */}
          <path
            d="M40 35C28 19 16 23 19 31.5C21 36.5 31 36.5 40 35Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M40 35C52 19 64 23 61 31.5C59 36.5 49 36.5 40 35Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="34.5" r="5" fill="#FFF8E2" stroke={INK} strokeWidth="1.6" />
          <path d="M15 38.5H30" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.3" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 9e. Starlight Midnight Sapphire Box with Golden Stars */}
      {knownVariant === 'starlight-gift-box' ? (
        <g>
          <ellipse cx="40" cy="84" rx="26.5" ry="4.4" fill="#0B1926" fillOpacity="0.32" />
          {/* Deep midnight sapphire cube */}
          <rect x="16" y="41" width="48" height="41" rx="7.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          {/* Tiny golden four-point stars printed on wrapping paper */}
          <path d="M24 48L25.2 51L28.2 52.2L25.2 53.4L24 56.4L22.8 53.4L19.8 52.2L22.8 51Z" fill="#FFE699" />
          <path d="M56 67L57.2 70L60.2 71.2L57.2 72.4L56 75.4L54.8 72.4L51.8 71.2L54.8 70Z" fill="#FFE699" />
          <circle cx="24" cy="72" r="1.8" fill="#FFF4CC" />
          <circle cx="56" cy="51" r="1.8" fill="#FFF4CC" />
          {/* Overhanging starry lid */}
          <rect x="12.5" y="30" width="55" height="13.5" rx="5.5" fill="#466BB8" stroke={INK} strokeWidth="2.1" />
          {/* Champagne-gold ribbons */}
          <rect x="35" y="30" width="10" height="52" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          <rect x="16" y="56" width="48" height="9" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          {/* Bow + mini golden star topper on knot */}
          <path
            d="M40 31C29 16 18 19 20.5 27.5C22.5 32.5 31.5 32.5 40 31Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M40 31C51 16 62 19 59.5 27.5C57.5 32.5 48.5 32.5 40 31Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M40 21L42.2 26.2L47.8 27L43.5 30.8L44.8 36.2L40 33.4L35.2 36.2L36.5 30.8L32.2 27L37.8 26.2Z"
            fill="#FFF3B8"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M18 34.5H30" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 9f. Golden Striped Keepsake Box with Berry-Crimson Bow */}
      {knownVariant === 'honey-gift-box' ? (
        <g>
          <ellipse cx="40" cy="84" rx="26.5" ry="4.4" fill="#0B1926" fillOpacity="0.28" />
          {/* Warm honey-gold box */}
          <rect x="16" y="41" width="48" height="41" rx="7.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          {/* Cream decorative vertical stripes */}
          <rect x="21" y="42" width="5" height="39" rx="2" fill="#FFF8DC" fillOpacity="0.45" />
          <rect x="30" y="42" width="5" height="39" rx="2" fill="#FFF8DC" fillOpacity="0.45" />
          <rect x="45" y="42" width="5" height="39" rx="2" fill="#FFF8DC" fillOpacity="0.45" />
          <rect x="54" y="42" width="5" height="39" rx="2" fill="#FFF8DC" fillOpacity="0.45" />
          {/* Lid */}
          <rect x="12.5" y="30" width="55" height="13.5" rx="5.5" fill="#F8CD6B" stroke={INK} strokeWidth="2.1" />
          {/* Berry-crimson satin cross ribbon */}
          <rect x="35" y="30" width="10" height="52" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          <rect x="16" y="56" width="48" height="9" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
          {/* Big berry-crimson bow */}
          <path
            d="M40 31C29 14 17 18 19.5 27.5C21.5 32.5 31 32.5 40 31Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M40 31C51 14 63 18 60.5 27.5C58.5 32.5 49 32.5 40 31Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="30.5" r="5" fill="#F87884" stroke={INK} strokeWidth="1.7" />
          <path d="M18 34.5H31" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 9g. Round Lavender Hatbox Gift with Silk Ribbon & Heart Tag */}
      {knownVariant === 'lavender-gift-box' ? (
        <g>
          <ellipse cx="40" cy="84" rx="26" ry="4.6" fill="#0B1926" fillOpacity="0.28" />
          {/* Cylindrical hatbox base */}
          <path
            d="M17 44H63V75C63 79.5 52.7 83 40 83C27.3 83 17 79.5 17 75V44Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.1"
          />
          {/* Silk band across hatbox waist */}
          <path
            d="M17 59C23 62 57 62 63 59V67C57 70 23 70 17 67V59Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.6"
          />
          {/* Domed round overhanging hatbox lid */}
          <path
            d="M14 36C14 31.8 25.6 29 40 29C54.4 29 66 31.8 66 36V44C66 47.6 54.4 50 40 50C25.6 50 14 47.6 14 44V36Z"
            fill="#C7B9F7"
            stroke={INK}
            strokeWidth="2.1"
          />
          <ellipse cx="40" cy="36" rx="26" ry="5.6" fill="#DFD6FF" stroke={INK} strokeWidth="1.6" />
          {/* Center vertical silk ribbon */}
          <rect x="35.5" y="34" width="9" height="49" rx="3" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.5" />
          {/* Dainty top bow */}
          <path
            d="M40 32C30 17 19 20 21.5 28.5C23.5 33 32 33 40 32Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M40 32C50 17 61 20 58.5 28.5C56.5 33 48 33 40 32Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="31.5" r="4.6" fill="#FFFDF5" stroke={INK} strokeWidth="1.6" />
          {/* Little heart charm at waist */}
          <path
            d="M40 69C40 69 34.5 65.4 34.5 62.2C34.5 60.5 35.8 59.3 37.3 59.3C38.4 59.3 39.4 60 40 61C40.6 60 41.6 59.3 42.7 59.3C44.2 59.3 45.5 60.5 45.5 62.2C45.5 65.4 40 69 40 69Z"
            fill="#F082A8"
            stroke={INK}
            strokeWidth="1.2"
          />
          <path d="M21 35C26 33 32 32.5 36 32.5" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 10. Adorable Honey Plush Teddy Bear */}
      {knownVariant === 'plush-teddy' ? (
        <g>
          {/* Round ears */}
          <circle cx="24" cy="29" r="8.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <circle cx="24" cy="29" r="4.2" fill="#F8DFC6" />
          <circle cx="56" cy="29" r="8.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <circle cx="56" cy="29" r="4.2" fill="#F8DFC6" />
          {/* Chubby torso & paws */}
          <ellipse cx="40" cy="66" rx="16.5" ry="14" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <ellipse cx="27" cy="75" rx="6.5" ry="5.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2" />
          <ellipse cx="53" cy="75" rx="6.5" ry="5.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2" />
          <ellipse cx="27" cy="75.5" rx="3.2" ry="2.6" fill="#F8DFC6" />
          <ellipse cx="53" cy="75.5" rx="3.2" ry="2.6" fill="#F8DFC6" />
          {/* Head */}
          <ellipse cx="40" cy="43" rx="19" ry="16.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Cream snout */}
          <ellipse cx="40" cy="48" rx="8.2" ry="6.2" fill="#FFF4E5" stroke="#C59164" strokeWidth="1.2" />
          <ellipse cx="40" cy="45.8" rx="3" ry="2.1" fill={FACE_INK} />
          <path d="M36.5 50C38 51.8 42 51.8 43.5 50" stroke={FACE_INK} strokeWidth="1.6" strokeLinecap="round" />
          {/* Shiny eyes + rosy blush cheeks */}
          <circle cx="31.5" cy="41.5" r="2.5" fill={FACE_INK} />
          <circle cx="48.5" cy="41.5" r="2.5" fill={FACE_INK} />
          <circle cx="30.8" cy="40.6" r="0.9" fill="#FFFFFF" />
          <circle cx="47.8" cy="40.6" r="0.9" fill="#FFFFFF" />
          <ellipse cx="26.5" cy="46.5" rx="3.5" ry="2" fill="#F79AB0" fillOpacity="0.72" />
          <ellipse cx="53.5" cy="46.5" rx="3.5" ry="2" fill="#F79AB0" fillOpacity="0.72" />
          {/* Cozy sage ribbon scarf */}
          <rect x="26" y="56.5" width="28" height="7" rx="3.5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.7" />
          <path d="M40 60L32 56.5V63.5L40 60Z" fill="#9BD1AE" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M40 60L48 56.5V63.5L40 60Z" fill="#9BD1AE" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="40" cy="60" r="2.6" fill="#E3F5E8" stroke={INK} strokeWidth="1.3" />
        </g>
      ) : null}

      {/* 11. Mini Glass Snowglobe */}
      {knownVariant === 'snowglobe' ? (
        <g>
          {/* Glass dome */}
          <circle cx="40" cy="46" r="23" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Soft snowy mound inside globe */}
          <path d="M21 57C28 53 52 53 59 57C55 64 48 68 40 68C32 68 25 64 21 57Z" fill="#FFFFFF" />
          {/* Tiny glowing pine tree inside */}
          <path d="M40 31L30 46H35L28 56H52L45 46H50L40 31Z" fill="#4C9370" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M40 27L41.4 30.2L44.8 31.2L41.4 32.2L40 35.4L38.6 32.2L35.2 31.2L38.6 30.2Z" fill="#FAD05E" />
          {/* Floating snow sparkles */}
          <circle cx="27" cy="40" r="1.8" fill="#FFFFFF" />
          <circle cx="52" cy="38" r="1.6" fill="#FFFFFF" />
          <circle cx="31" cy="33" r="1.3" fill="#FFF4BF" />
          <circle cx="53" cy="49" r="1.5" fill="#FFFFFF" />
          {/* Cream wooden base */}
          <path
            d="M23 64H57L60 76C60.4 78.2 58.6 80 56.4 80H23.6C21.4 80 19.6 78.2 20 76L23 64Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="31" y="69" width="18" height="5.5" rx="2.75" fill="#FFE6A3" stroke="#B68232" strokeWidth="1.2" />
          {/* Curved glass reflection highlight */}
          <path d="M24 37C26.5 31 32 27.5 38 27" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 12. Cozy Knitted Mitten */}
      {knownVariant === 'knitted-mitten' ? (
        <g>
          {/* Thumb */}
          <path
            d="M24 46C17 44 13 49 15.5 55C17.5 59.5 23 61 28 60"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Main mitten body */}
          <path
            d="M26 35H55V58C55 71 48.5 79 40 79C31.5 79 26 71 26 58V35Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Fluffy knitted cream cuff */}
          <rect x="23" y="23" width="35" height="14" rx="7" fill={`url(#${g2})`} stroke={INK} strokeWidth="2.2" />
          <path d="M31 25V35M40 25V35M49 25V35" stroke="#DECBB6" strokeWidth="1.8" strokeLinecap="round" />
          {/* Stitched cozy heart & knit dots */}
          <path
            d="M40.5 64C40.5 64 33 59.2 33 54.6C33 52.2 34.8 50.5 37 50.5C38.6 50.5 39.8 51.4 40.5 52.7C41.2 51.4 42.4 50.5 44 50.5C46.2 50.5 48 52.2 48 54.6C48 59.2 40.5 64 40.5 64Z"
            fill="#FFF7EF"
          />
          <path d="M30 43H51" stroke="#FFF4E6" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="2 4" strokeLinecap="round" />
          <path d="M49 47V64" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 13. Cute Love Letter with Glossy Berry Wax Seal */}
      {knownVariant === 'love-letter' ? (
        <g>
          <rect x="13" y="30" width="54" height="42" rx="9" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          <path d="M16 69L34 53" stroke="#E0C9AE" strokeWidth="2" strokeLinecap="round" />
          <path d="M64 69L46 53" stroke="#E0C9AE" strokeWidth="2" strokeLinecap="round" />
          {/* Envelope top flap */}
          <path
            d="M15 33L40 54L65 33"
            fill="#FFFDF9"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Glossy berry wax seal with heart */}
          <circle cx="40" cy="54" r="10.5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.9" />
          <path
            d="M40 59C40 59 35 55.8 35 52.8C35 51.2 36.2 50 37.6 50C38.6 50 39.5 50.6 40 51.5C40.5 50.6 41.4 50 42.4 50C43.8 50 45 51.2 45 52.8C45 55.8 40 59 40 59Z"
            fill="#FFF5F8"
          />
          <circle cx="36.5" cy="48.5" r="1.6" fill="#FFFFFF" fillOpacity="0.72" />
        </g>
      ) : null}

      {/* 14. Cute Mini Polaroid with Wooden Clothespin */}
      {knownVariant === 'mini-polaroid' ? (
        <g>
          {/* Wooden mini clothespin */}
          <path d="M40 1V11" stroke="#E5B95C" strokeWidth="2" strokeLinecap="round" />
          <rect x="35" y="10" width="10" height="18" rx="3" fill="#E3B37B" stroke={INK} strokeWidth="2" />
          <line x1="35" y1="19" x2="45" y2="19" stroke="#B68046" strokeWidth="1.8" />
          {/* Tilted instant Polaroid frame */}
          <g transform="rotate(-4 40 54)">
            <rect x="17" y="24" width="46" height="56" rx="6" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
            {/* Painted sunset photo square */}
            <rect x="22" y="29" width="36" height="33" rx="3.5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.6" />
            <circle cx="48" cy="39" r="5" fill="#FFF4B8" />
            <path d="M22 54C29 48 36 52 43 49C49 46.5 54 50 58 53V62H22V54Z" fill="#5D7496" />
            <path d="M22 57C31 54 44 56 58 55V62H22V57Z" fill="#3B4E73" />
            {/* Tiny pastel doodle heart in white margin */}
            <path
              d="M40 74.5C40 74.5 36.5 72.2 36.5 70.1C36.5 69 37.3 68.2 38.4 68.2C39.1 68.2 39.7 68.6 40 69.2C40.3 68.6 40.9 68.2 41.6 68.2C42.7 68.2 43.5 69 43.5 70.1C43.5 72.2 40 74.5 40 74.5Z"
              fill="#F0829C"
            />
          </g>
        </g>
      ) : null}

      {/* 15. Kawaii Folded Origami Note */}
      {knownVariant === 'folded-note' ? (
        <g>
          <rect x="16" y="26" width="48" height="48" rx="9" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Folded corner flap */}
          <path d="M48 26V42H64L48 26Z" fill="#FFFDF7" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          {/* Pastel lavender ribbon tie */}
          <rect x="16" y="48" width="48" height="9" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.8" />
          {/* Cute tiny bow */}
          <path d="M40 52.5L31 46.5C29.5 49.5 29.5 55.5 31 58.5L40 52.5Z" fill="#D5C6F7" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M40 52.5L49 46.5C50.5 49.5 50.5 55.5 49 58.5L40 52.5Z" fill="#D5C6F7" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="40" cy="52.5" r="3.4" fill="#FFFDF9" stroke={INK} strokeWidth="1.5" />
          {/* Tiny ink lines */}
          <path d="M23 36H41" stroke="#C59D64" strokeWidth="2" strokeLinecap="round" />
          <path d="M23 42H36" stroke="#C59D64" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 16. Glossy Sage Botanical Clover & Blossom Sprig */}
      {knownVariant === 'botanical-leaf' ? (
        <g>
          {/* Three plump glossy leaves */}
          <path
            d="M40 54C26 52 17 42 20 31C23 23 35 26 40 39C45 26 57 23 60 31C63 42 54 52 40 54Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M40 54C30 56 23 65 28 73C32 79 39 75 40 67C41 75 48 79 52 73C57 65 50 56 40 54Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Leaf shine streaks */}
          <path d="M25 35C26 31 29 29 32 30" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M55 35C54 31 51 29 48 30" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
          {/* Cute pastel pink blossom in center */}
          <circle cx="40" cy="45" r="5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.5" />
          <circle cx="47" cy="51" r="5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.5" />
          <circle cx="33" cy="51" r="5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.5" />
          <circle cx="44" cy="58" r="5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.5" />
          <circle cx="36" cy="58" r="5" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.5" />
          <circle cx="40" cy="52.5" r="4.5" fill="#FFE07D" stroke={INK} strokeWidth="1.5" />
        </g>
      ) : null}

      {/* 17. Glossy Cream & Gold Woven Medallion */}
      {knownVariant === 'woven-medallion' ? (
        <g>
          <circle cx="40" cy="50" r="24" fill={`url(#${g2})`} stroke={INK} strokeWidth="2.2" />
          <circle cx="40" cy="50" r="19" fill={`url(#${g1})`} stroke="#C79238" strokeWidth="1.6" />
          <circle cx="40" cy="50" r="15.5" stroke="#E5B75C" strokeDasharray="2.5 3" strokeWidth="1.2" />
          {/* Woven pastel silk knot */}
          <path
            d="M40 37C44.5 37 47.5 40 47.5 44C47.5 48.5 43 50 40 50C37 50 32.5 51.5 32.5 56C32.5 60 35.5 63 40 63"
            stroke="#5C8F78"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M27 50C27 45.5 30 42.5 34 42.5C38.5 42.5 40 47 40 50C40 53 41.5 57.5 46 57.5C50 57.5 53 54.5 53 50"
            stroke="#E87D96"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle cx="40" cy="50" r="4.2" fill="#FFE38A" stroke={INK} strokeWidth="1.4" />
          {/* Glossy bezel highlight */}
          <path d="M23 39C26 33 32 29.5 38 29" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.6" strokeLinecap="round" />
          {/* Little gold tassel */}
          <line x1="40" y1="74" x2="40" y2="85" stroke="#D79932" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="40" cy="85" r="2.6" fill="#FFE082" stroke={INK} strokeWidth="1.4" />
        </g>
      ) : null}

      {/* 18. Plump Glowing Warm-Peach Paper Lantern */}
      {knownVariant === 'lantern' ? (
        <g>
          <circle cx="40" cy="49" r="28" fill={`url(#${glow})`} />
          {/* Top cap */}
          <rect x="29" y="23" width="22" height="6" rx="2.5" fill={`url(#${g2})`} stroke={INK} strokeWidth="2" />
          {/* Plump lantern globe */}
          <ellipse cx="40" cy="49" rx="22" ry="21" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Ribbed lantern hoops */}
          <ellipse cx="40" cy="49" rx="13" ry="20.2" stroke="#D9784E" strokeOpacity="0.58" strokeWidth="1.6" />
          <ellipse cx="40" cy="49" rx="5.5" ry="20.4" stroke="#D9784E" strokeOpacity="0.45" strokeWidth="1.4" />
          {/* Soft warm inner bulb */}
          <circle cx="40" cy="49" r="7.5" fill="#FFFDF0" fillOpacity="0.78" />
          {/* Gloss arc */}
          <path d="M24 41C26 35 30 32 34 31" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.6" strokeLinecap="round" />
          {/* Bottom cap + golden tassel */}
          <rect x="30" y="69" width="20" height="5.5" rx="2.2" fill={`url(#${g2})`} stroke={INK} strokeWidth="2" />
          <path d="M40 74.5V86" stroke="#E5AC42" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M36.5 80L35 86M43.5 80L45 86" stroke="#F4C55D" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 19. Smiling Dreamy Pastel-Gold Crescent Moon */}
      {knownVariant === 'crescent' ? (
        <g>
          <path
            d="M46 23C31 24.5 19.5 36.8 19.5 52C19.5 67.5 32 80 47.5 80C55.5 80 62.6 76.5 67.4 71C57 73.6 45.2 69.2 39.8 59.5C34.2 49.5 36.2 36.2 46 23Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Sleepy happy face on crescent */}
          <path d="M27.5 52C29 50 31.5 50 33 52" stroke={FACE_INK} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="29" cy="56.5" rx="3.2" ry="1.8" fill="#F596A8" fillOpacity="0.72" />
          <path d="M32 58.5C33.5 60 36 60 37.5 58.5" stroke={FACE_INK} strokeWidth="1.6" strokeLinecap="round" />
          {/* Gloss curve */}
          <path d="M31 31C26.5 35.5 24 41.5 23.8 47" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.6" strokeLinecap="round" />
          {/* Tiny dangling charm star */}
          <line x1="56" y1="31" x2="56" y2="44" stroke="#E8B952" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M56 42L58.4 48L64.5 49.2L58.4 51.6L56 57.5L53.6 51.6L47.5 49.2L53.6 48Z"
            fill="#FFF3B8"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      ) : null}

      {/* 20. Plump Puffy 3D Golden Wish Star */}
      {knownVariant === 'star-charm' ? (
        <g>
          <path
            d="M40 21C42.2 21 46.8 32.5 48.5 34C50.2 35.5 63 36.2 64.2 38.4C65.4 40.6 55.8 49.2 55.2 51.5C54.6 53.8 58 66 56 67.8C54 69.6 42.5 63.4 40 63.4C37.5 63.4 26 69.6 24 67.8C22 66 25.4 53.8 24.8 51.5C24.2 49.2 14.6 40.6 15.8 38.4C17 36.2 29.8 35.5 31.5 34C33.2 32.5 37.8 21 40 21Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cute kawaii eyes + rosy cheeks */}
          <circle cx="34.5" cy="46.5" r="2.2" fill={FACE_INK} />
          <circle cx="45.5" cy="46.5" r="2.2" fill={FACE_INK} />
          <circle cx="33.8" cy="45.7" r="0.8" fill="#FFFFFF" />
          <circle cx="44.8" cy="45.7" r="0.8" fill="#FFFFFF" />
          <path d="M37.5 50.5C38.7 52.3 41.3 52.3 42.5 50.5" stroke={FACE_INK} strokeWidth="1.7" strokeLinecap="round" />
          <ellipse cx="30.5" cy="50" rx="3" ry="1.7" fill="#F792A7" fillOpacity="0.72" />
          <ellipse cx="49.5" cy="50" rx="3" ry="1.7" fill="#F792A7" fillOpacity="0.72" />
          {/* Glossy highlight */}
          <path d="M36 29C37.5 26 39 25 40.5 26" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 21. Shining Crystal Bunny Plushie */}
      {knownVariant === 'crystal-bunny' ? (
        <g>
          {/* Tall faceted crystal bunny ears */}
          <ellipse cx="30" cy="29" rx="6.2" ry="13.5" transform="rotate(-11 30 29)" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <ellipse cx="30.5" cy="30" rx="2.8" ry="8.5" transform="rotate(-11 30.5 30)" fill={`url(#${g2})`} />
          <ellipse cx="50" cy="29" rx="6.2" ry="13.5" transform="rotate(11 50 29)" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <ellipse cx="49.5" cy="30" rx="2.8" ry="8.5" transform="rotate(11 49.5 30)" fill={`url(#${g2})`} />
          {/* Chubby crystal torso & little paws */}
          <ellipse cx="40" cy="68" rx="15" ry="12.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <path d="M31 62L40 76L49 62" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="29" cy="76.5" rx="5.5" ry="4.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="1.9" />
          <ellipse cx="51" cy="76.5" rx="5.5" ry="4.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="1.9" />
          {/* Faceted glossy crystal head */}
          <ellipse cx="40" cy="48" rx="18" ry="15" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Prism facet reflection planes */}
          <path d="M25 43L34 36L46 36L55 43" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Sparkly kawaii eyes, pink nose & cheeks */}
          <circle cx="33" cy="48" r="2.4" fill={FACE_INK} />
          <circle cx="47" cy="48" r="2.4" fill={FACE_INK} />
          <circle cx="32.2" cy="47.2" r="0.9" fill="#FFFFFF" />
          <circle cx="46.2" cy="47.2" r="0.9" fill="#FFFFFF" />
          <ellipse cx="40" cy="50.5" rx="2" ry="1.4" fill="#E8729A" />
          <path d="M37.5 53C38.8 54.4 41.2 54.4 42.5 53" stroke={FACE_INK} strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="28" cy="51.5" rx="3.2" ry="1.8" fill="#F8A1BE" fillOpacity="0.72" />
          <ellipse cx="52" cy="51.5" rx="3.2" ry="1.8" fill="#F8A1BE" fillOpacity="0.72" />
          {/* Tiny golden ribbon bow at neck */}
          <path d="M40 61L32 57.5C30.8 59.8 30.8 63 32.5 64.2L40 61Z" fill={`url(#${g3})`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M40 61L48 57.5C49.2 59.8 49.2 63 47.5 64.2L40 61Z" fill={`url(#${g3})`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="40" cy="61" r="2.6" fill="#FFF7CC" stroke={INK} strokeWidth="1.3" />
          {/* Crystal shimmer glint */}
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M58 34L59.4 37.6L63 39L59.4 40.4L58 44L56.6 40.4L53 39L56.6 37.6Z"
            fill="#FFFFFF"
          />
        </g>
      ) : null}

      {/* 22. Shining Rose-Gold Sparkle Bear */}
      {knownVariant === 'sparkle-bear' ? (
        <g>
          {/* Shimmering round bear ears */}
          <circle cx="24" cy="29" r="8.2" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <circle cx="24" cy="29" r="4" fill="#FFF3E0" />
          <circle cx="56" cy="29" r="8.2" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          <circle cx="56" cy="29" r="4" fill="#FFF3E0" />
          {/* Miniature golden crown nestled snugly atop head */}
          <path
            d="M31.5 29L33.5 19.5L40 23.5L46.5 19.5L48.5 29H31.5Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Plump rose-gold body */}
          <ellipse cx="40" cy="66" rx="16.5" ry="14" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.1" />
          {/* Plump head */}
          <ellipse cx="40" cy="43" rx="18.5" ry="16" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Glossy highlight on forehead */}
          <path d="M29 33C33 30 39 29.5 44 30.5" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2.4" strokeLinecap="round" />
          {/* Cream snout & happy kawaii face */}
          <ellipse cx="40" cy="47.5" rx="7.8" ry="5.8" fill="#FFF7F2" stroke="#D18E98" strokeWidth="1.2" />
          <ellipse cx="40" cy="45.5" rx="2.7" ry="1.9" fill={FACE_INK} />
          <path d="M36.8 49.4C38.2 51 41.8 51 43.2 49.4" stroke={FACE_INK} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="31.5" cy="41.5" r="2.4" fill={FACE_INK} />
          <circle cx="48.5" cy="41.5" r="2.4" fill={FACE_INK} />
          <circle cx="30.8" cy="40.6" r="0.9" fill="#FFFFFF" />
          <circle cx="47.8" cy="40.6" r="0.9" fill="#FFFFFF" />
          <ellipse cx="26.5" cy="46.2" rx="3.4" ry="1.8" fill="#FF85A1" fillOpacity="0.7" />
          <ellipse cx="53.5" cy="46.2" rx="3.4" ry="1.8" fill="#FF85A1" fillOpacity="0.7" />
          {/* Glowing golden wishing star hugged in paws */}
          <path
            d="M40 54L43.2 61.5L51 62.6L45.2 68L46.8 75.8L40 72L33.2 75.8L34.8 68L29 62.6L36.8 61.5Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="28.5" cy="66" r="4.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="1.8" />
          <circle cx="51.5" cy="66" r="4.5" fill={`url(#${g1})`} stroke={INK} strokeWidth="1.8" />
          {/* Shimmer glint */}
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M20 55L21.3 58.2L24.5 59.5L21.3 60.8L20 64L18.7 60.8L15.5 59.5L18.7 58.2Z"
            fill="#FFF7C8"
          />
        </g>
      ) : null}

      {/* 23. Shining Faceted 24k Golden Crystal Heart */}
      {knownVariant === 'golden-heart' ? (
        <g>
          {/* Main jewel heart silhouette */}
          <path
            d="M40 80C40 80 13 62.5 13 42.2C13 30.8 21.5 22.8 31.2 22.8C36 22.8 38.6 25.4 40 28.6C41.4 25.4 44 22.8 48.8 22.8C58.5 22.8 67 30.8 67 42.2C67 62.5 40 80 40 80Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Crystal diamond facet cuts */}
          <path
            d="M40 72C40 72 21 58.5 21 43.2C21 35.5 26.5 30 32.8 30C36.4 30 38.8 32 40 34.6C41.2 32 43.6 30 47.2 30C53.5 30 59 35.5 59 43.2C59 58.5 40 72 40 72Z"
            fill="#FFF4BD"
            fillOpacity="0.4"
            stroke="#C98722"
            strokeWidth="1.4"
          />
          <path d="M13.6 40L21 43M66.4 40L59 43M40 28.6V34.6M40 72V80" stroke="#FFF9D6" strokeOpacity="0.72" strokeWidth="1.4" />
          {/* Inset glossy ruby-rose heart gem */}
          <path
            d="M40 59.5C40 59.5 30 53 30 46.2C30 42.5 32.8 39.8 36 39.8C37.8 39.8 39.2 40.8 40 42.2C40.8 40.8 42.2 39.8 44 39.8C47.2 39.8 50 42.5 50 46.2C50 53 40 59.5 40 59.5Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M33.5 44C34.5 42 36 41.5 37.5 42" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" strokeLinecap="round" />
          {/* Bright upper-left crystal specular gleam */}
          <path d="M21 34C23.5 29 27.5 26.8 32 26.5" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="3" strokeLinecap="round" />
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M59 58L60.4 61.6L64 63L60.4 64.4L59 68L57.6 64.4L54 63L57.6 61.6Z"
            fill="#FFFFFF"
          />
        </g>
      ) : null}

      {/* 24. Shining Iridescent Shooting Star */}
      {knownVariant === 'shooting-star' ? (
        <g>
          {/* Sweeping iridescent pastel-gold comet tail */}
          <path
            d="M45 48C33 56 20 61 10 61C18 67 31 70 46 63C38 71 27 76 17 78C30 80 46 75 56 62Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M18 64C27 64 36 60 44 54" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="2" strokeLinecap="round" />
          {/* Plump radiant star head */}
          <path
            d="M48 21C50 21 53.8 30.8 55.2 32C56.8 33.2 67.2 33.8 68.2 35.8C69.2 37.8 61.2 44.8 60.8 46.8C60.2 48.8 63 58.8 61.2 60.2C59.4 61.6 50 56.5 48 56.5C46 56.5 36.6 61.6 34.8 60.2C33 58.8 35.8 48.8 35.2 46.8C34.8 44.8 26.8 37.8 27.8 35.8C28.8 33.8 39.2 33.2 40.8 32C42.2 30.8 46 21 48 21Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cute joyful face on shooting star */}
          <circle cx="43.5" cy="42.5" r="2.1" fill={FACE_INK} />
          <circle cx="52.5" cy="42.5" r="2.1" fill={FACE_INK} />
          <circle cx="42.9" cy="41.8" r="0.8" fill="#FFFFFF" />
          <circle cx="51.9" cy="41.8" r="0.8" fill="#FFFFFF" />
          <path d="M46 46C47 47.6 49 47.6 50 46" stroke={FACE_INK} strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="40" cy="45.5" rx="2.6" ry="1.5" fill="#F88EA8" fillOpacity="0.72" />
          <ellipse cx="56" cy="45.5" rx="2.6" ry="1.5" fill="#F88EA8" fillOpacity="0.72" />
          {/* Trailing starlight specks */}
          <g className="yw-shimmer-glint" style={SHIMMER_STYLE}>
            <path d="M21 43L22.3 46.7L26 48L22.3 49.3L21 53L19.7 49.3L16 48L19.7 46.7Z" fill="#FFF5C2" />
            <circle cx="15" cy="71" r="2.2" fill="#FFE699" />
            <circle cx="31" cy="76" r="1.8" fill="#FFFFFF" />
          </g>
        </g>
      ) : null}

      {/* 25. Shining Fairy-Light Wishing Jar */}
      {knownVariant === 'fairy-jar' ? (
        <g>
          {/* Warm cork stopper */}
          <path
            d="M31 21H49L47.5 31H32.5L31 21Z"
            fill={`url(#${g3})`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Rounded apothecary glass jar body */}
          <path
            d="M28 31H52V35C58 37.5 62 43.5 62 51V67C62 75 56 80 48 80H32C24 80 18 75 18 67V51C18 43.5 22 37.5 28 35V31Z"
            fill={`url(#${g1})`}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Inner warm firefly glow */}
          <circle cx="40" cy="57" r="18" fill={`url(#${g2})`} />
          {/* Glowing miniature fairy stars & fireflies inside */}
          <g className="yw-shimmer-glint" style={SHIMMER_STYLE}>
            <path d="M40 44L42 50L48 52L42 54L40 60L38 54L32 52L38 50Z" fill="#FFFDF0" stroke="#E5A835" strokeWidth="1" strokeLinejoin="round" />
            <path d="M29 59L30.2 62.3L33.5 63.5L30.2 64.7L29 68L27.8 64.7L24.5 63.5L27.8 62.3Z" fill="#FFE896" />
            <path d="M51 56L52.2 59.3L55.5 60.5L52.2 61.7L51 65L49.8 61.7L46.5 60.5L49.8 59.3Z" fill="#FFF5C4" />
            <circle cx="34" cy="45" r="2" fill="#FFFDF0" />
            <circle cx="49" cy="46" r="1.8" fill="#FFE699" />
            <circle cx="41" cy="70" r="2.2" fill="#FFF5C4" />
          </g>
          {/* Glass rim & rose-gold ribbon collar */}
          <rect x="25" y="29" width="30" height="6" rx="3" fill="#FFFDF7" stroke={INK} strokeWidth="2" />
          <path d="M27 36H53" stroke="#E87A96" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M40 36L32 33C30.8 35 31 38 33 39L40 36Z" fill="#F59AB3" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M40 36L48 33C49.2 35 49 38 47 39L40 36Z" fill="#F59AB3" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="40" cy="36" r="2.5" fill="#FFE8A3" stroke={INK} strokeWidth="1.3" />
          {/* Curved glass highlights */}
          <path d="M23 47V66" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="3" strokeLinecap="round" />
          <path d="M56.5 48V55" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : null}

      {/* 26. Shining Luxury Velvet Chocolate Keepsake Box */}
      {knownVariant === 'velvet-choco-box' ? (
        <g>
          {/* Scalloped crimson velvet keepsake box */}
          <rect x="16" y="40" width="48" height="39" rx="10" fill={`url(#${g1})`} stroke={INK} strokeWidth="2.2" />
          {/* Plush bevel lid */}
          <rect x="12" y="30" width="56" height="15" rx="6.5" fill="#C43454" stroke={INK} strokeWidth="2.2" />
          {/* Embossed gold framing trim */}
          <rect x="20" y="47" width="40" height="27" rx="6" stroke="#F8D67E" strokeOpacity="0.65" strokeWidth="1.5" />
          {/* Satin gold cross ribbons */}
          <rect x="35" y="30" width="10" height="49" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.8" />
          <rect x="16" y="54" width="48" height="9" fill={`url(#${g2})`} stroke={INK} strokeWidth="1.8" />
          {/* Lush golden double satin bow */}
          <path
            d="M40 31C30 17 18 19 20.5 28C22 33 31 33 40 31Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M40 31C50 17 62 19 59.5 28C58 33 49 33 40 31Z"
            fill={`url(#${g2})`}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Sparkling heart jewel medallion at ribbon center */}
          <circle cx="40" cy="58.5" r="7.5" fill="#FFF4C2" stroke={INK} strokeWidth="1.7" />
          <path
            d="M40 62.5C40 62.5 35.8 59.8 35.8 57.3C35.8 55.9 36.9 54.9 38.1 54.9C38.9 54.9 39.6 55.4 40 56.1C40.4 55.4 41.1 54.9 41.9 54.9C43.1 54.9 44.2 55.9 44.2 57.3C44.2 59.8 40 62.5 40 62.5Z"
            fill="#C73252"
          />
          <circle cx="40" cy="30.5" r="4.6" fill="#FFF4C2" stroke={INK} strokeWidth="1.8" />
          {/* Velvet sheen & golden diamond glints */}
          <path d="M18 35H30" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M23 48L24.2 51L27.2 52.2L24.2 53.4L23 56.4L21.8 53.4L18.8 52.2L21.8 51Z"
            fill="#FFF4BF"
          />
          <path
            className="yw-shimmer-glint"
            style={SHIMMER_STYLE}
            d="M57 65L58 67.5L60.5 68.5L58 69.5L57 72L56 69.5L53.5 68.5L56 67.5Z"
            fill="#FFF4BF"
          />
        </g>
      ) : null}
    </svg>
  );
}

export interface CuteWrappedGiftIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  size?: number;
  title?: string;
}

/**
 * Bouncy wrapped pastel present with a cute golden heart-padlock charm,
 * used in sealed visitor popups when messages inside are kept secret for the wall owner.
 */
export function CuteWrappedGiftIcon({
  size = 76,
  title,
  className,
  ...rest
}: CuteWrappedGiftIconProps) {
  const uid = useId().replace(/:/g, '');
  const boxGrad = `yw-wg-box-${uid}`;
  const goldGrad = `yw-wg-gold-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 96"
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
      <defs>
        <linearGradient id={boxGrad} x1="18" y1="30" x2="78" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD0DC" />
          <stop offset="55%" stopColor="#F594AE" />
          <stop offset="100%" stopColor="#DA6C89" />
        </linearGradient>
        <linearGradient id={goldGrad} x1="24" y1="14" x2="72" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0B0" />
          <stop offset="55%" stopColor="#EBB74E" />
          <stop offset="100%" stopColor="#C48727" />
        </linearGradient>
      </defs>

      {/* Soft grounding shadow */}
      <ellipse cx="48" cy="86" rx="28" ry="5" fill="#3B2834" fillOpacity="0.14" />

      {/* Plump gift box */}
      <rect x="20" y="38" width="56" height="44" rx="10" fill={`url(#${boxGrad})`} stroke={INK} strokeWidth="2.4" />
      <rect x="15" y="27" width="66" height="15" rx="6.5" fill="#FFB3C6" stroke={INK} strokeWidth="2.4" />

      {/* Satin gold ribbons */}
      <rect x="42" y="27" width="12" height="55" fill={`url(#${goldGrad})`} stroke={INK} strokeWidth="2" />
      <rect x="20" y="53" width="56" height="10" fill={`url(#${goldGrad})`} stroke={INK} strokeWidth="2" />

      {/* Fluffy bow */}
      <path d="M48 28C37 12 24 14 27 24C29 29 39 29.5 48 28Z" fill={`url(#${goldGrad})`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M48 28C59 12 72 14 69 24C67 29 57 29.5 48 28Z" fill={`url(#${goldGrad})`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="48" cy="27.5" r="5.5" fill="#FFF3C2" stroke={INK} strokeWidth="2" />

      {/* Cute golden padlock badge pinned to front of gift */}
      <g transform="translate(46 47)">
        <path d="M12 10V6.5C12 3.2 14.7 0.5 18 0.5C21.3 0.5 24 3.2 24 6.5V10" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
        <path d="M12 10V6.5C12 3.2 14.7 0.5 18 0.5C21.3 0.5 24 3.2 24 6.5V10" stroke="#FFE9A3" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="6" y="9" width="24" height="22" rx="7" fill={`url(#${goldGrad})`} stroke={INK} strokeWidth="2.2" />
        {/* Tiny heart keyhole */}
        <path
          d="M18 24.5C18 24.5 13.5 21.5 13.5 18.8C13.5 17.3 14.6 16.2 16 16.2C16.9 16.2 17.6 16.7 18 17.5C18.4 16.7 19.1 16.2 20 16.2C21.4 16.2 22.5 17.3 22.5 18.8C22.5 21.5 18 24.5 18 24.5Z"
          fill={FACE_INK}
        />
      </g>

      {/* Little twinkle sparkles */}
      <path d="M15 16L16.5 20.5L21 22L16.5 23.5L15 28L13.5 23.5L9 22L13.5 20.5Z" fill="#FAD05E" />
      <circle cx="81" cy="19" r="2.6" fill="#F594AE" />
    </svg>
  );
}
