import * as THREE from 'three';

const TAU = Math.PI * 2;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options?: { colorSpace?: THREE.ColorSpace; anisotropy?: number }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = options?.colorSpace ?? THREE.SRGBColorSpace;
  texture.anisotropy = options?.anisotropy ?? 4;
  return texture;
}

export interface SharedTextureBundle {
  sky: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
  snowFlake: THREE.CanvasTexture;
  cork: THREE.CanvasTexture;
  wallpaper: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  aurora: THREE.CanvasTexture;
  clayNoise: THREE.CanvasTexture;
  paintSky: (stops: readonly [string, string, string, string]) => void;
  paintAurora: (stops: readonly [string, string, string, string]) => void;
  paintWallpaper: (base: string, stripe: string, dot: string) => void;
  dispose: () => void;
}

function drawSkyOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stops: readonly [string, string, string, string]
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.42, stops[1]);
  grad.addColorStop(0.76, stops[2]);
  grad.addColorStop(1, stops[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawWallpaperOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  base: string,
  stripe: string,
  dot: string
): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, w);
  ctx.fillStyle = stripe;
  for (let x = 0; x < w; x += 64) {
    ctx.fillRect(x, 0, 30, w);
  }
  ctx.fillStyle = dot;
  for (let i = 0; i < 16; i += 1) {
    ctx.beginPath();
    ctx.arc(
      (i % 4) * 64 + 47,
      ((i / 4) | 0) * 64 + 16 + (i % 2) * 32,
      3.4,
      0,
      TAU
    );
    ctx.fill();
  }
}

function drawAuroraOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stops: readonly [string, string, string, string]
): void {
  const rand = createSeededRandom(908172);
  ctx.clearRect(0, 0, w, h);
  for (let x = 0; x < w; x += 2) {
    const wave =
      h * 0.56 +
      Math.sin((x / w) * TAU * 3) * 34 +
      Math.sin((x / w) * TAU * 7) * 16;
    const grad = ctx.createLinearGradient(0, wave - 120, 0, wave + 40);
    grad.addColorStop(0, stops[0]);
    grad.addColorStop(0.55, stops[1]);
    grad.addColorStop(0.8, stops[2]);
    grad.addColorStop(1, stops[3]);
    ctx.globalAlpha = 0.38 + rand() * 0.52;
    ctx.fillStyle = grad;
    ctx.fillRect(x, wave - 120, 2, 160);
  }
  ctx.globalAlpha = 1;
}

export function createSharedTextures(maxAnisotropy: number): SharedTextureBundle {
  const anisotropy = Math.min(Math.max(1, maxAnisotropy), 4);
  const rand = createSeededRandom(20262027);

  const sky = makeCanvasTexture(
    128,
    256,
    (ctx, w, h) => {
      drawSkyOnCanvas(ctx, w, h, ['#061326', '#102D50', '#1E4970', '#0A1B33']);
    },
    { anisotropy: 1 }
  );

  const glow = makeCanvasTexture(
    64,
    64,
    (ctx, w) => {
      const r = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      r.addColorStop(0, 'rgba(255, 255, 245, 1)');
      r.addColorStop(0.22, 'rgba(255, 217, 138, 0.58)');
      r.addColorStop(0.55, 'rgba(255, 185, 92, 0.16)');
      r.addColorStop(1, 'rgba(255, 179, 71, 0)');
      ctx.fillStyle = r;
      ctx.fillRect(0, 0, w, w);
    },
    { anisotropy: 1 }
  );

  const snowFlake = makeCanvasTexture(
    32,
    32,
    (ctx) => {
      const r = ctx.createRadialGradient(16, 16, 1, 16, 16, 14);
      r.addColorStop(0, 'rgba(255, 255, 255, 1)');
      r.addColorStop(0.6, 'rgba(240, 247, 255, 0.85)');
      r.addColorStop(1, 'rgba(240, 247, 255, 0)');
      ctx.fillStyle = r;
      ctx.beginPath();
      ctx.arc(16, 16, 14, 0, TAU);
      ctx.fill();
    },
    { anisotropy: 1 }
  );

  const cork = makeCanvasTexture(
    512,
    512,
    (ctx, w) => {
      ctx.fillStyle = '#bd8a57';
      ctx.fillRect(0, 0, w, w);
      const colors = ['#8e5f35', '#d6a873', '#a4713f', '#e0b98a', '#9c6a3d'];
      for (let i = 0; i < 9500; i += 1) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.ellipse(
          rand() * w,
          rand() * w,
          1 + rand() * 3.2,
          0.8 + rand() * 1.8,
          rand() * Math.PI,
          0,
          TAU
        );
        ctx.fill();
      }
    },
    { anisotropy }
  );

  const wallpaper = makeCanvasTexture(
    256,
    256,
    (ctx, w) => {
      drawWallpaperOnCanvas(ctx, w, '#3f6a5d', '#4c7a6c', 'rgba(243, 226, 196, 0.62)');
    },
    { anisotropy }
  );
  wallpaper.wrapS = THREE.RepeatWrapping;
  wallpaper.wrapT = THREE.RepeatWrapping;
  wallpaper.repeat.set(8, 8);

  const wood = makeCanvasTexture(
    256,
    256,
    (ctx, w) => {
      ctx.fillStyle = '#9a6a42';
      ctx.fillRect(0, 0, w, w);
      ctx.globalAlpha = 0.48;
      for (let i = 0; i < 360; i += 1) {
        ctx.fillStyle = rand() < 0.5 ? '#6f4729' : '#bd8a5d';
        ctx.fillRect(rand() * w, rand() * w, 24 + rand() * 120, 1 + rand() * 2.4);
      }
      ctx.globalAlpha = 1;
    },
    { anisotropy }
  );

  const aurora = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      drawAuroraOnCanvas(ctx, w, h, [
        'rgba(122, 92, 255, 0)',
        'rgba(78, 224, 182, 0.36)',
        'rgba(120, 212, 232, 0.22)',
        'rgba(70, 224, 176, 0)',
      ]);
    },
    { anisotropy: 1 }
  );

  const clayNoise = makeCanvasTexture(
    256,
    256,
    (ctx, w) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, w);
      for (let i = 0; i < 3600; i += 1) {
        const v = Math.floor(114 + rand() * 28);
        ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * w, 0.9 + rand() * 2.4, 0, TAU);
        ctx.fill();
      }
    },
    { colorSpace: THREE.NoColorSpace, anisotropy: 1 }
  );
  clayNoise.wrapS = THREE.RepeatWrapping;
  clayNoise.wrapT = THREE.RepeatWrapping;

  const paintSky = (stops: readonly [string, string, string, string]) => {
    const canvas = sky.image as HTMLCanvasElement | undefined;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      drawSkyOnCanvas(ctx, canvas.width, canvas.height, stops);
      sky.needsUpdate = true;
    }
  };

  const paintAurora = (stops: readonly [string, string, string, string]) => {
    const canvas = aurora.image as HTMLCanvasElement | undefined;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      drawAuroraOnCanvas(ctx, canvas.width, canvas.height, stops);
      aurora.needsUpdate = true;
    }
  };

  const paintWallpaper = (base: string, stripe: string, dot: string) => {
    const canvas = wallpaper.image as HTMLCanvasElement | undefined;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      drawWallpaperOnCanvas(ctx, canvas.width, base, stripe, dot);
      wallpaper.needsUpdate = true;
    }
  };

  const all = [sky, glow, snowFlake, cork, wallpaper, wood, aurora, clayNoise];

  return {
    sky,
    glow,
    snowFlake,
    cork,
    wallpaper,
    wood,
    aurora,
    clayNoise,
    paintSky,
    paintAurora,
    paintWallpaper,
    dispose: () => {
      for (const t of all) {
        t.dispose();
      }
    },
  };
}

export interface LabelSpriteEntry {
  sprite: THREE.Sprite;
  texture: THREE.CanvasTexture;
  material: THREE.SpriteMaterial;
}

export function createNamePillSprite(
  label: string,
  options: {
    isSealed: boolean;
    isSelected: boolean;
    targetHeight?: number;
    maxWorldWidth?: number;
  }
): LabelSpriteEntry {
  const safeLabel = (label || 'Friend').trim().slice(0, 14);
  const canvasH = 112;
  const padX = 28;
  const padY = 10;
  const lockSize = 30;
  const lockGap = 12;
  const fontSpec = '700 50px Fredoka, Quicksand, system-ui, sans-serif';

  // Measure text cleanly on a scratch canvas so pills hug the name without squishing
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  let rawTextW = safeLabel.length * 28;
  if (mctx) {
    mctx.font = fontSpec;
    rawTextW = mctx.measureText(safeLabel).width;
  }

  const maxTextW = options.isSealed ? 320 : 360;
  const textW = Math.min(rawTextW, maxTextW);
  const contentW = textW + (options.isSealed ? lockSize + lockGap : 0);
  const canvasW = Math.max(220, Math.min(460, Math.ceil(contentW + padX * 2 + 16)));

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const pillX = 6;
    const pillY = padY;
    const pillW = canvasW - 12;
    const pillH = canvasH - padY * 2;
    const radius = pillH / 2;

    ctx.clearRect(0, 0, canvasW, canvasH);

    // Luminous frosted slate pill fill so both white text and dark glyphs/emojis remain crisp
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, radius);
    if (options.isSelected) {
      ctx.fillStyle = '#c74449';
    } else {
      const fillGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
      fillGrad.addColorStop(0, 'rgba(48, 70, 84, 0.94)');
      fillGrad.addColorStop(1, 'rgba(24, 40, 52, 0.96)');
      ctx.fillStyle = fillGrad;
    }
    ctx.fill();

    // Subtle warm pearl rim for instant readability against busy gifts/snow/lights
    ctx.lineWidth = options.isSelected ? 6 : 4;
    ctx.strokeStyle = options.isSelected
      ? '#ffe4b5'
      : 'rgba(246, 236, 212, 0.78)';
    ctx.stroke();

    // Inner soft top highlight arc
    if (!options.isSelected) {
      ctx.beginPath();
      ctx.roundRect(pillX + 4, pillY + 4, pillW - 8, pillH / 2 - 4, radius);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.fill();
    }

    ctx.font = fontSpec;
    ctx.textBaseline = 'middle';

    const textY = canvasH / 2 + 2;

    const drawReadableLabel = (text: string, x: number, align: CanvasTextAlign) => {
      ctx.textAlign = align;
      // Soft light backing halo keeps dark emoji symbols visible against the frosted pill
      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.42)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, x, textY, maxTextW);
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, x, textY, maxTextW);
      ctx.restore();
    };

    if (options.isSealed) {
      const groupW = lockSize + lockGap + textW;
      const startX = canvasW / 2 - groupW / 2;

      ctx.save();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.translate(startX + lockSize / 2, canvasH / 2 + 1);
      ctx.strokeStyle = options.isSelected ? '#fff6dc' : '#f3d997';
      ctx.fillStyle = options.isSelected ? '#fff6dc' : '#f3d997';
      ctx.lineWidth = 4.6;
      // Shackle
      ctx.beginPath();
      ctx.arc(0, -5, 8, Math.PI, 0, false);
      ctx.stroke();
      // Body
      ctx.beginPath();
      ctx.roundRect(-12, -2, 24, 19, 5);
      ctx.fill();
      ctx.restore();

      drawReadableLabel(safeLabel, startX + lockSize + lockGap, 'left');
    } else {
      drawReadableLabel(safeLabel, canvasW / 2, 'center');
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = 4;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  const targetH = options.targetHeight ?? 0.19;
  const maxW = options.maxWorldWidth ?? 0.62;
  let scaleH = targetH;
  let scaleW = scaleH * (canvasW / canvasH);
  if (scaleW > maxW) {
    const ratio = maxW / scaleW;
    scaleW = maxW;
    scaleH *= ratio;
  }

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scaleW, scaleH, 1);

  return { sprite, texture, material };
}
