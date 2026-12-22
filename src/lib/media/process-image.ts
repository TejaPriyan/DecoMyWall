import sharp, { type Sharp, type Metadata } from "sharp";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMAGES_PER_CONTRIBUTION = 3;
export const DISPLAY_MAX_DIMENSION = 1600;
export const THUMB_MAX_DIMENSION = 480;
const MAX_INPUT_PIXELS = 64_000_000; // Allow modern 48-64 MP phone photos while blocking decompression bombs
const LARGE_PNG_WEBP_THRESHOLD_BYTES = 1_500_000; // Re-encode heavy >1.5 MB PNGs as lossless-alpha WebP so 2-5 MB PNGs never blow past 5 MB

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIMES)[number];

export type ImageValidationErrorCode =
  | "EMPTY_FILE"
  | "FILE_TOO_LARGE"
  | "TOO_MANY_IMAGES"
  | "SVG_REJECTED"
  | "UNSUPPORTED_FORMAT"
  | "CORRUPT_IMAGE";

export class ImageValidationError extends Error {
  readonly code: ImageValidationErrorCode;

  constructor(code: ImageValidationErrorCode, message: string) {
    super(message);
    this.name = "ImageValidationError";
    this.code = code;
  }
}

export interface ProcessImageInput {
  buffer: Buffer;
  declaredMime?: string | null;
  filename?: string | null;
}

export interface ProcessedImage {
  displayBuffer: Buffer;
  thumbBuffer: Buffer;
  mimeType: AllowedImageMime;
  extension: "jpg" | "png" | "webp";
  fileSize: number;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
}

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function looksLikeSvgOrMarkup(buffer: Buffer): boolean {
  const sampleLen = Math.min(buffer.byteLength, 512);
  const sample = buffer
    .subarray(0, sampleLen)
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimStart()
    .toLowerCase();

  return (
    sample.startsWith("<svg") ||
    sample.startsWith("<?xml") ||
    sample.startsWith("<!doctype svg") ||
    sample.startsWith("<!doctype html") ||
    sample.startsWith("<html") ||
    sample.startsWith("<script") ||
    sample.includes("<svg")
  );
}

/**
 * Inspects binary file headers (magic bytes) to verify whether a buffer is genuinely
 * JPEG, PNG, or WebP. Never trusts file extensions or client MIME headers.
 */
export function detectImageMimeFromMagicBytes(
  buffer: Buffer
): AllowedImageMime | null {
  if (!Buffer.isBuffer(buffer) || buffer.byteLength < 12) {
    return null;
  }

  if (looksLikeSvgOrMarkup(buffer)) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export function validateImageBatchCount(count: number): void {
  if (count > MAX_IMAGES_PER_CONTRIBUTION) {
    throw new ImageValidationError(
      "TOO_MANY_IMAGES",
      `You can attach at most ${MAX_IMAGES_PER_CONTRIBUTION} photos per contribution.`
    );
  }
}

function extensionForMime(mime: AllowedImageMime): "jpg" | "png" | "webp" {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

function expectedSharpFormat(mime: AllowedImageMime): "jpeg" | "png" | "webp" {
  switch (mime) {
    case "image/jpeg":
      return "jpeg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

function applyFormatEncoding(
  pipeline: Sharp,
  mime: AllowedImageMime,
  qualityOverride?: number
): Sharp {
  // Sharp strips EXIF, GPS, IPTC, XMP, and ICC metadata by default unless keepMetadata/withMetadata
  // is requested. Re-encoding after .rotate() guarantees a clean image buffer with no EXIF data.
  switch (mime) {
    case "image/jpeg":
      return pipeline.jpeg({ quality: qualityOverride ?? 84, mozjpeg: true });
    case "image/png":
      return pipeline.png({ compressionLevel: 6, adaptiveFiltering: true });
    case "image/webp":
      return pipeline.webp({ quality: qualityOverride ?? 82 });
  }
}

/**
 * Validates raw uploaded bytes via magic-byte inspection, rejects SVG/GIF/spoofed files,
 * enforces the 5 MB limit, auto-orients pixels, strips all EXIF/GPS/IPTC/ICC metadata,
 * and outputs resized display (max 1600px) and thumbnail (max 480px) buffers.
 */
export async function processUploadedImage(
  input: ProcessImageInput
): Promise<ProcessedImage> {
  const { buffer, declaredMime, filename } = input;

  if (!Buffer.isBuffer(buffer) || buffer.byteLength === 0) {
    throw new ImageValidationError(
      "EMPTY_FILE",
      "Uploaded image file is empty."
    );
  }

  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new ImageValidationError(
      "FILE_TOO_LARGE",
      "Each photo must be 5 MB or smaller."
    );
  }

  const lowerDeclared = declaredMime?.toLowerCase().trim() ?? "";
  const lowerName = filename?.toLowerCase().trim() ?? "";
  if (
    lowerDeclared === "image/svg+xml" ||
    lowerName.endsWith(".svg") ||
    looksLikeSvgOrMarkup(buffer)
  ) {
    throw new ImageValidationError(
      "SVG_REJECTED",
      "SVG files are not allowed. Please upload a JPEG, PNG, or WebP photo."
    );
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    throw new ImageValidationError(
      "UNSUPPORTED_FORMAT",
      "Unsupported file format. Only valid JPEG, PNG, and WebP images are accepted."
    );
  }

  let metadata: Metadata;
  try {
    // Use failOn: "none" after strict magic-byte & SVG validation so real-world
    // Android/iOS/Canva PNGs with benign iCCP profile warnings or trailing padding
    // decode reliably instead of triggering false CORRUPT_IMAGE errors.
    metadata = await sharp(buffer, {
      failOn: "none",
      limitInputPixels: MAX_INPUT_PIXELS,
    }).metadata();
  } catch {
    throw new ImageValidationError(
      "CORRUPT_IMAGE",
      "The uploaded file could not be decoded as a valid image."
    );
  }

  const expectedFormat = expectedSharpFormat(detectedMime);
  if (metadata.format !== expectedFormat) {
    throw new ImageValidationError(
      "UNSUPPORTED_FORMAT",
      "Image content does not match a supported JPEG, PNG, or WebP image."
    );
  }

  if (!metadata.width || !metadata.height) {
    throw new ImageValidationError(
      "CORRUPT_IMAGE",
      "Image dimensions could not be determined."
    );
  }

  try {
    const buildDisplay = (mime: AllowedImageMime, qualityOverride?: number) =>
      applyFormatEncoding(
        sharp(buffer, { failOn: "none", limitInputPixels: MAX_INPUT_PIXELS })
          .rotate()
          .resize({
            width: DISPLAY_MAX_DIMENSION,
            height: DISPLAY_MAX_DIMENSION,
            fit: "inside",
            withoutEnlargement: true,
          }),
        mime,
        qualityOverride
      ).toBuffer({ resolveWithObject: true });

    const buildThumb = (mime: AllowedImageMime, qualityOverride?: number) =>
      applyFormatEncoding(
        sharp(buffer, { failOn: "none", limitInputPixels: MAX_INPUT_PIXELS })
          .rotate()
          .resize({
            width: THUMB_MAX_DIMENSION,
            height: THUMB_MAX_DIMENSION,
            fit: "inside",
            withoutEnlargement: true,
          }),
        mime,
        qualityOverride
      ).toBuffer({ resolveWithObject: true });

    let outputMime: AllowedImageMime = detectedMime;
    let [displayResult, thumbResult] = await Promise.all([
      buildDisplay(outputMime),
      buildThumb(outputMime),
    ]);

    // Large 2-5 MB PNGs (screenshots, illustrations, indexed PNGs) often balloon
    // past 5 MB when re-encoded to 24/32-bit RGBA PNG. Automatically convert heavy
    // PNGs to crisp WebP (preserves full alpha transparency + strips EXIF).
    if (
      outputMime === "image/png" &&
      displayResult.data.byteLength > LARGE_PNG_WEBP_THRESHOLD_BYTES
    ) {
      outputMime = "image/webp";
      [displayResult, thumbResult] = await Promise.all([
        buildDisplay("image/webp", 84),
        buildThumb("image/webp", 80),
      ]);
    }

    // Safety fallback for unusually dense JPEG/WebP images close to 5 MB
    if (displayResult.data.byteLength > MAX_IMAGE_BYTES) {
      const retryMime: AllowedImageMime =
        outputMime === "image/jpeg" ? "image/jpeg" : "image/webp";
      outputMime = retryMime;
      [displayResult, thumbResult] = await Promise.all([
        buildDisplay(retryMime, 72),
        buildThumb(retryMime, 72),
      ]);
    }

    if (displayResult.data.byteLength > MAX_IMAGE_BYTES) {
      throw new ImageValidationError(
        "FILE_TOO_LARGE",
        "Processed image exceeds the 5 MB limit."
      );
    }

    return {
      displayBuffer: displayResult.data,
      thumbBuffer: thumbResult.data,
      mimeType: outputMime,
      extension: extensionForMime(outputMime),
      fileSize: displayResult.data.byteLength,
      width: displayResult.info.width,
      height: displayResult.info.height,
      thumbWidth: thumbResult.info.width,
      thumbHeight: thumbResult.info.height,
    };
  } catch (err) {
    if (err instanceof ImageValidationError) {
      throw err;
    }
    throw new ImageValidationError(
      "CORRUPT_IMAGE",
      "Failed to process the uploaded image."
    );
  }
}
