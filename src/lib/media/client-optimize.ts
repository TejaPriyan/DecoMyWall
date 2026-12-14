import { ALLOWED_IMAGE_MIME_TYPES, MAX_PHOTO_SIZE_BYTES } from '@/config/brand';

const MAX_RAW_SELECT_BYTES = 15 * 1024 * 1024; // Accept up to 15 MB raw phone photos before browser optimization
const CLIENT_MAX_DIMENSION = 1600;
const CLIENT_OPTIMIZE_TRIGGER_BYTES = 900 * 1024; // Optimize photos > 900 KB so 3 photos always stay far below Vercel's 4.5 MB limit
const CLIENT_TARGET_MAX_BYTES = 1150 * 1024; // Keep each optimized photo <= ~1.15 MB (3 photos <= ~3.45 MB)

type CanonicalMime = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

const MIME_ALIASES: Record<string, CanonicalMime> = {
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/png': 'image/png',
  'image/x-png': 'image/png',
  'image/webp': 'image/webp',
};

function inferMimeFromFilename(filename: string): CanonicalMime | null {
  const lower = filename.trim().toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

export function resolveClientImageMime(file: File): CanonicalMime | null {
  const lowerName = file.name.trim().toLowerCase();
  const lowerType = file.type.trim().toLowerCase();

  if (lowerName.endsWith('.svg') || lowerType === 'image/svg+xml') {
    return null;
  }

  if (lowerType && MIME_ALIASES[lowerType]) {
    return MIME_ALIASES[lowerType];
  }

  // Android / WhatsApp / Instagram in-app browsers frequently supply "" or
  // "application/octet-stream" for valid .png / .jpg / .webp gallery files.
  if (!lowerType || lowerType === 'application/octet-stream') {
    return inferMimeFromFilename(file.name);
  }

  return null;
}

export function validateSelectedImageFile(
  file: File
): { ok: true; mime: CanonicalMime } | { ok: false; reason: string } {
  const lowerName = file.name.trim().toLowerCase();
  const lowerType = file.type.trim().toLowerCase();

  if (lowerName.endsWith('.svg') || lowerType === 'image/svg+xml') {
    return {
      ok: false,
      reason: `"${file.name}" is an SVG file. Please upload a JPEG, PNG, or WebP photograph instead.`,
    };
  }

  const resolvedMime = resolveClientImageMime(file);
  if (!resolvedMime) {
    return {
      ok: false,
      reason: `"${file.name}" is not a supported format. Only JPEG, PNG, and WebP photos are accepted.`,
    };
  }

  if (file.size <= 0) {
    return { ok: false, reason: `"${file.name}" appears to be empty.` };
  }

  if (file.size > MAX_RAW_SELECT_BYTES) {
    return {
      ok: false,
      reason: `"${file.name}" is larger than 15 MB. Please choose a smaller photo.`,
    };
  }

  return { ok: true, mime: resolvedMime };
}

function replaceExtension(filename: string, ext: 'jpg' | 'png' | 'webp'): string {
  const cleaned = filename.trim() || `photo.${ext}`;
  const dotIdx = cleaned.lastIndexOf('.');
  const stem = dotIdx > 0 ? cleaned.slice(0, dotIdx) : cleaned;
  return `${stem}.${ext}`;
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image in browser.'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mime, quality);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Normalizes missing/alias MIME types and shrinks large (> 900 KB or > 1600px) PNG/JPEG/WebP
 * photos directly in the browser so mobile uploads stay fast, crisp, and well under
 * Vercel's 4.5 MB total request limit (even when attaching 3 high-resolution photos).
 * Server-side magic-byte validation, EXIF stripping, and resizing still always run too.
 */
export async function preparePhotoForUpload(
  file: File,
  resolvedMime: CanonicalMime
): Promise<{ file: File; wasOptimized: boolean }> {
  const normalizedFile =
    file.type === resolvedMime
      ? file
      : new File([file], file.name, {
          type: resolvedMime,
          lastModified: file.lastModified || Date.now(),
        });

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { file: normalizedFile, wasOptimized: false };
  }

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource | null = null;
    let bitmap: ImageBitmap | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(normalizedFile);
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = bitmap;
      } catch {
        bitmap = null;
      }
    }

    if (!drawSource) {
      const img = await loadHtmlImage(normalizedFile);
      sourceWidth = img.naturalWidth || img.width;
      sourceHeight = img.naturalHeight || img.height;
      drawSource = img;
    }

    const needsResize =
      sourceWidth > CLIENT_MAX_DIMENSION || sourceHeight > CLIENT_MAX_DIMENSION;
    const needsShrink = normalizedFile.size > CLIENT_OPTIMIZE_TRIGGER_BYTES;

    if (!needsResize && !needsShrink) {
      bitmap?.close();
      return { file: normalizedFile, wasOptimized: false };
    }

    const scale = needsResize
      ? Math.min(
          CLIENT_MAX_DIMENSION / sourceWidth,
          CLIENT_MAX_DIMENSION / sourceHeight
        )
      : 1;
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap?.close();
      return { file: normalizedFile, wasOptimized: false };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);
    bitmap?.close();

    // Prefer WebP for PNG/WebP (preserves transparency at a fraction of PNG size),
    // and JPEG for JPEG (with WebP/JPEG fallback if a browser lacks WebP encode).
    const preferWebp =
      resolvedMime === 'image/png' || resolvedMime === 'image/webp';
    const tryOrder: Array<{ mime: 'image/webp' | 'image/jpeg'; ext: 'webp' | 'jpg' }> =
      preferWebp
        ? [
            { mime: 'image/webp', ext: 'webp' },
            { mime: 'image/jpeg', ext: 'jpg' },
          ]
        : [
            { mime: 'image/jpeg', ext: 'jpg' },
            { mime: 'image/webp', ext: 'webp' },
          ];

    for (const candidate of tryOrder) {
      // For JPEG fallback from PNG, paint a soft cream background so transparent
      // areas don't turn solid black.
      if (candidate.mime === 'image/jpeg' && resolvedMime === 'image/png') {
        const bgCanvas = document.createElement('canvas');
        bgCanvas.width = targetWidth;
        bgCanvas.height = targetHeight;
        const bgCtx = bgCanvas.getContext('2d');
        if (bgCtx) {
          bgCtx.fillStyle = '#fff9f2';
          bgCtx.fillRect(0, 0, targetWidth, targetHeight);
          bgCtx.drawImage(canvas, 0, 0);
          ctx.clearRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(bgCanvas, 0, 0);
        }
      }

      const qualities = [0.85, 0.74, 0.62];
      let bestBlob: Blob | null = null;

      for (const quality of qualities) {
        const blob = await canvasToBlob(canvas, candidate.mime, quality);
        // Safari/older browsers sometimes ignore 'image/webp' and silently emit 'image/png'
        if (!blob || blob.type !== candidate.mime) {
          bestBlob = null;
          break;
        }
        bestBlob = blob;
        if (blob.size <= CLIENT_TARGET_MAX_BYTES) {
          break;
        }
      }

      if (bestBlob && bestBlob.size > 0 && bestBlob.size <= MAX_PHOTO_SIZE_BYTES) {
        // Only swap if it's genuinely smaller OR we had to resize an oversized file
        if (
          bestBlob.size < normalizedFile.size ||
          normalizedFile.size > MAX_PHOTO_SIZE_BYTES
        ) {
          const optimized = new File(
            [bestBlob],
            replaceExtension(normalizedFile.name, candidate.ext),
            {
              type: candidate.mime,
              lastModified: Date.now(),
            }
          );
          return { file: optimized, wasOptimized: true };
        }
      }
    }
  } catch {
    // Fall back gracefully to the original file if canvas decode/encode fails.
  }

  return { file: normalizedFile, wasOptimized: false };
}
