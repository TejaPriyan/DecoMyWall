'use client';

import * as React from 'react';

export interface NewYearFireworksOverlayProps {
  /** Increment to trigger a celebratory pastel firework show. 0 = inactive. */
  burstKey: number;
  onComplete?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
}

const PASTEL_PALETTE = [
  '#FFE599',
  '#FF7B98',
  '#8CE8CA',
  '#D6C2FF',
  '#FFF8E6',
  '#FFB870',
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (document.documentElement.getAttribute('data-reduced-motion') === 'true') {
    return true;
  }
  return Boolean(
    window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Lightweight, auto-unmounting browser Canvas fireworks overlay.
 * Consumes 0 ms server CPU and stops automatically after ~4.2 seconds.
 */
export function NewYearFireworksOverlay({
  burstKey,
  onComplete,
}: NewYearFireworksOverlayProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = React.useState(false);
  const [reducedMode, setReducedMode] = React.useState(false);

  // Step 1: Activate overlay when burstKey increments
  React.useEffect(() => {
    if (burstKey <= 0) return;
    setReducedMode(prefersReducedMotion());
    setActive(true);
  }, [burstKey]);

  // Step 2: Run reduced-motion glow OR canvas particle loop once mounted
  React.useEffect(() => {
    if (!active || burstKey <= 0) return;

    if (reducedMode) {
      const timer = window.setTimeout(() => {
        setActive(false);
        onComplete?.();
      }, 1500);
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = [];

    const spawnBurst = (cxRatio: number, cyRatio: number, count: number) => {
      const cx = window.innerWidth * cxRatio;
      const cy = window.innerHeight * cyRatio;
      const primaryColor =
        PASTEL_PALETTE[Math.floor(Math.random() * PASTEL_PALETTE.length)];
      const secondaryColor =
        PASTEL_PALETTE[Math.floor(Math.random() * PASTEL_PALETTE.length)];

      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = 1.8 + Math.random() * 4.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          color: i % 3 === 0 ? secondaryColor : primaryColor,
          size: 2.2 + Math.random() * 2.4,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.01,
          gravity: 0.045,
        });
      }
    };

    const schedule: Array<{ delay: number; x: number; y: number; n: number }> = [
      { delay: 0, x: 0.5, y: 0.28, n: 34 },
      { delay: 260, x: 0.26, y: 0.24, n: 26 },
      { delay: 520, x: 0.74, y: 0.25, n: 26 },
      { delay: 900, x: 0.36, y: 0.36, n: 28 },
      { delay: 1220, x: 0.65, y: 0.32, n: 30 },
      { delay: 1620, x: 0.5, y: 0.22, n: 36 },
    ];

    const timers = schedule.map((item) =>
      window.setTimeout(() => spawnBurst(item.x, item.y, item.n), item.delay)
    );

    const startTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 + p.gravity;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const elapsed = now - startTime;
      if (elapsed < 4200 && (particles.length > 0 || elapsed < 1800)) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        setActive(false);
        onComplete?.();
      }
    };

    rafId = window.requestAnimationFrame(frame);
    window.addEventListener('resize', resize);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, reducedMode, burstKey, onComplete]);

  if (!active) return null;

  if (reducedMode) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 flex items-start justify-center pt-20"
      >
        <div
          className="h-44 w-44 rounded-full blur-3xl opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(255,229,153,0.7) 0%, rgba(255,123,152,0.35) 55%, transparent 75%)',
          }}
        />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
