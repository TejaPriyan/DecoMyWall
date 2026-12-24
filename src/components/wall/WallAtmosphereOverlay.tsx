'use client';

import * as React from 'react';
import { getWallAtmosphere } from '@/config/wall-atmospheres';
import type { LayoutKey, ThemeKey } from '@/types/yearwoven';

interface SnowFlakeSpec {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
  warm?: boolean;
}

/** 22 lightweight drifting snow / fairy-sparkle specks covering the entire screen. */
const FULL_SCREEN_FLAKES: readonly SnowFlakeSpec[] = [
  { left: '4%', top: '-4%', size: 3.5, duration: '11s', delay: '-1.2s', sway: '14px', opacity: 0.78 },
  { left: '10%', top: '-6%', size: 2.5, duration: '14s', delay: '-6.5s', sway: '-10px', opacity: 0.56 },
  { left: '16%', top: '-3%', size: 4, duration: '10.5s', delay: '-3.1s', sway: '18px', opacity: 0.82, warm: true },
  { left: '22%', top: '-5%', size: 2.2, duration: '15s', delay: '-9.2s', sway: '-12px', opacity: 0.52 },
  { left: '28%', top: '-4%', size: 3.2, duration: '12.5s', delay: '-4.8s', sway: '12px', opacity: 0.72 },
  { left: '34%', top: '-7%', size: 4.5, duration: '11.5s', delay: '-0.6s', sway: '-16px', opacity: 0.76 },
  { left: '41%', top: '-3%', size: 2.4, duration: '16s', delay: '-11.4s', sway: '10px', opacity: 0.5, warm: true },
  { left: '47%', top: '-5%', size: 3.4, duration: '13s', delay: '-2.7s', sway: '-14px', opacity: 0.7 },
  { left: '53%', top: '-4%', size: 2.8, duration: '14.5s', delay: '-8.3s', sway: '16px', opacity: 0.62 },
  { left: '59%', top: '-6%', size: 4.2, duration: '10.8s', delay: '-5.4s', sway: '-12px', opacity: 0.8, warm: true },
  { left: '65%', top: '-3%', size: 2.5, duration: '15.5s', delay: '-12.1s', sway: '14px', opacity: 0.54 },
  { left: '71%', top: '-5%', size: 3.6, duration: '12s', delay: '-3.9s', sway: '-18px', opacity: 0.76 },
  { left: '77%', top: '-4%', size: 2.2, duration: '13.8s', delay: '-7.6s', sway: '12px', opacity: 0.52 },
  { left: '83%', top: '-6%', size: 4.4, duration: '11.2s', delay: '-1.9s', sway: '-14px', opacity: 0.82, warm: true },
  { left: '89%', top: '-3%', size: 3, duration: '14.2s', delay: '-10.5s', sway: '10px', opacity: 0.66 },
  { left: '95%', top: '-5%', size: 3.8, duration: '12.4s', delay: '-4.2s', sway: '-16px', opacity: 0.74 },
  { left: '13%', top: '-8%', size: 2.6, duration: '16.5s', delay: '-13.4s', sway: '15px', opacity: 0.48 },
  { left: '38%', top: '-6%', size: 3, duration: '13.2s', delay: '-6.8s', sway: '-11px', opacity: 0.65 },
  { left: '62%', top: '-7%', size: 2.4, duration: '15.2s', delay: '-9.9s', sway: '13px', opacity: 0.54 },
  { left: '86%', top: '-8%', size: 2.8, duration: '14.8s', delay: '-2.3s', sway: '-15px', opacity: 0.62 },
  { left: '50%', top: '-9%', size: 3.6, duration: '12.8s', delay: '-11.8s', sway: '12px', opacity: 0.68, warm: true },
  { left: '74%', top: '-9%', size: 2.6, duration: '15.8s', delay: '-5.9s', sway: '-10px', opacity: 0.56 },
];

const STAR_SPECKS: ReadonlyArray<{ left: string; top: string; size: number; opacity: number }> = [
  { left: '11%', top: '7%', size: 2.2, opacity: 0.72 },
  { left: '24%', top: '12%', size: 1.8, opacity: 0.55 },
  { left: '36%', top: '5%', size: 2.4, opacity: 0.68 },
  { left: '58%', top: '8%', size: 2, opacity: 0.62 },
  { left: '72%', top: '15%', size: 2.2, opacity: 0.58 },
  { left: '88%', top: '9%', size: 2.5, opacity: 0.74 },
  { left: '18%', top: '23%', size: 1.8, opacity: 0.45 },
  { left: '92%', top: '26%', size: 2, opacity: 0.5 },
  { left: '8%', top: '36%', size: 1.6, opacity: 0.42 },
  { left: '84%', top: '39%', size: 1.8, opacity: 0.46 },
];

export interface WallAtmosphereOverlayProps {
  mood: ThemeKey;
  layoutKey: LayoutKey;
  /** Keep snow subtle in 3D outdoor mode since Three.js already renders 3D snow in the center. */
  is3dActive?: boolean;
  /** Hide the decorative moon orb on form-heavy views like the creation wizard. */
  hideMoon?: boolean;
}

export function WallAtmosphereOverlay({
  mood,
  layoutKey,
  is3dActive = false,
  hideMoon = false,
}: WallAtmosphereOverlayProps) {
  const atmosphere = getWallAtmosphere(mood);
  const isIndoorWall = layoutKey === 'memory_wall';
  const isHouse = layoutKey === 'constellation';
  const showMoon = !hideMoon && !isIndoorWall && !is3dActive;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      {/* Scene-specific soft sky aurora / room warmth sheen */}
      {isIndoorWall ? (
        <>
          <div
            className="absolute -top-12 -left-10 h-56 w-56 rounded-full blur-3xl opacity-55"
            style={{ background: atmosphere.glowA }}
          />
          <div
            className="absolute top-1/3 -right-12 h-60 w-60 rounded-full blur-3xl opacity-45"
            style={{ background: atmosphere.glowB }}
          />
        </>
      ) : isHouse ? (
        <div
          className="absolute inset-x-0 top-0 h-[44%] opacity-75"
          style={{
            background: `radial-gradient(ellipse 85% 55% at 32% 18%, ${atmosphere.glowA}, transparent 68%), radial-gradient(ellipse 75% 48% at 74% 24%, ${atmosphere.glowB}, transparent 68%)`,
          }}
        />
      ) : (
        <div
          className="absolute inset-x-0 top-0 h-[46%] opacity-80"
          style={{
            background: `radial-gradient(ellipse 70% 50% at 78% 18%, ${atmosphere.glowA}, transparent 65%), radial-gradient(ellipse 80% 50% at 22% 28%, ${atmosphere.glowB}, transparent 68%)`,
          }}
        />
      )}

      {/* Subtle twinkling starfield across the upper sky for outdoor scenes */}
      {!isIndoorWall ? (
        <div className="absolute inset-0">
          {STAR_SPECKS.map((star, idx) => (
            <span
              key={idx}
              className="yw-twinkle absolute rounded-full bg-[#fffdf4]"
              style={{
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                opacity: star.opacity,
                animationDelay: `${(idx * 0.65).toFixed(2)}s`,
              }}
            />
          ))}
        </div>
      ) : null}

      {/* Soft glowing moon orb positioned in the open upper-right stage sky clear of header controls */}
      {showMoon ? (
        <div className="absolute right-5 top-[26%] h-9 w-9">
          <span
            className="absolute -inset-6 rounded-full blur-2xl opacity-55"
            style={{ background: 'rgba(255, 241, 206, 0.4)' }}
          />
          <span
            className="relative block h-9 w-9 rounded-full opacity-85 shadow-[0_0_22px_rgba(255,241,206,0.5)]"
            style={{
              background:
                'radial-gradient(circle at 35% 35%, #fffdf5 0%, #f5e5bf 55%, #d6bf8d 100%)',
            }}
          />
        </div>
      ) : null}

      {/* Soft snowbank mist glow along the lower edge for outdoor Tree & House */}
      {!isIndoorWall ? (
        <div
          className="absolute inset-x-0 bottom-0 h-36 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 100% 60% at 50% 100%, rgba(226, 239, 255, 0.24) 0%, transparent 72%)',
          }}
        />
      ) : null}

      {/* Full-screen drifting snow / cozy fairy sparkles */}
      <div className="absolute inset-0 overflow-hidden">
        {FULL_SCREEN_FLAKES.map((flake, idx) => {
          const isWarm = isIndoorWall || Boolean(flake.warm);
          return (
            <span
              key={idx}
              className="yw-snowfall-flake absolute rounded-full"
              style={
                {
                  left: flake.left,
                  top: flake.top,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  backgroundColor: isWarm
                    ? 'rgba(255, 240, 198, 0.85)'
                    : 'rgba(244, 249, 255, 0.88)',
                  boxShadow: isWarm
                    ? '0 0 6px rgba(255, 232, 166, 0.55)'
                    : '0 0 5px rgba(226, 240, 255, 0.5)',
                  '--yw-flake-duration': flake.duration,
                  '--yw-flake-delay': flake.delay,
                  '--yw-flake-sway': flake.sway,
                  '--yw-flake-opacity': String(
                    is3dActive && !isIndoorWall ? flake.opacity * 0.72 : flake.opacity
                  ),
                } as React.CSSProperties
              }
            />
          );
        })}
      </div>
    </div>
  );
}
