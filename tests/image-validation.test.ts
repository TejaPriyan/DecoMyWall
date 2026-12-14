import crypto from "node:crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  resolveClientImageMime,
  validateSelectedImageFile,
} from "@/lib/media/client-optimize";
import {
  DISPLAY_MAX_DIMENSION,
  ImageValidationError,
  MAX_IMAGE_BYTES,
  MAX_IMAGES_PER_CONTRIBUTION,
  THUMB_MAX_DIMENSION,
  detectImageMimeFromMagicBytes,
  processUploadedImage,
  validateImageBatchCount,
} from "@/lib/media/process-image";

async function createSampleJpegWithExif(
  width = 2000,
  height = 1200
): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 22, g: 34, b: 56 },
    },
  })
    .jpeg({ quality: 85 })
    .withExif({
      IFD0: {
        Make: "YearwovenTestCamera",
        Model: "YW-EXIF-9000",
        ImageDescription: "Private location metadata test",
      },
      IFD3: {
        GPSLatitudeRef: "N",
        GPSLongitudeRef: "W",
      },
    })
    .toBuffer();
}

async function createSamplePng(width = 640, height = 480): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 31, g: 78, b: 70, alpha: 1 },
    },
  })
    .png()
    .toBuffer();
}

async function createSampleWebp(width = 800, height = 600): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 217, g: 120, b: 100 },
    },
  })
    .webp({ quality: 80 })
    .toBuffer();
}

describe("Server-side Image Validation, EXIF Stripping, and Resizing", () => {
  it("accepts valid JPEG, strips EXIF Make/Model/GPS metadata, and produces resized display + thumbnail outputs", async () => {
    const rawJpegWithExif = await createSampleJpegWithExif(2000, 1200);

    // Sanity check: confirm the input genuinely contains EXIF metadata before processing
    const beforeMeta = await sharp(rawJpegWithExif).metadata();
    expect(beforeMeta.exif).toBeDefined();
    expect(beforeMeta.exif?.toString("latin1")).toContain("YearwovenTestCamera");
    expect(beforeMeta.exif?.toString("latin1")).toContain("YW-EXIF-9000");

    const processed = await processUploadedImage({
      buffer: rawJpegWithExif,
      declaredMime: "image/jpeg",
      filename: "summer-picnic.jpg",
    });

    expect(processed.mimeType).toBe("image/jpeg");
    expect(processed.extension).toBe("jpg");
    expect(processed.width).toBeLessThanOrEqual(DISPLAY_MAX_DIMENSION);
    expect(processed.height).toBeLessThanOrEqual(DISPLAY_MAX_DIMENSION);
    expect(processed.thumbWidth).toBeLessThanOrEqual(THUMB_MAX_DIMENSION);
    expect(processed.thumbHeight).toBeLessThanOrEqual(THUMB_MAX_DIMENSION);
    expect(processed.fileSize).toBe(processed.displayBuffer.byteLength);
    expect(processed.fileSize).toBeLessThanOrEqual(MAX_IMAGE_BYTES);

    // Verify EXIF metadata is completely removed from both display and thumbnail outputs
    const displayMeta = await sharp(processed.displayBuffer).metadata();
    const thumbMeta = await sharp(processed.thumbBuffer).metadata();
    expect(displayMeta.exif).toBeUndefined();
    expect(thumbMeta.exif).toBeUndefined();
    expect(processed.displayBuffer.toString("latin1")).not.toContain(
      "YearwovenTestCamera"
    );
    expect(processed.displayBuffer.toString("latin1")).not.toContain(
      "YW-EXIF-9000"
    );
    expect(processed.thumbBuffer.toString("latin1")).not.toContain(
      "YearwovenTestCamera"
    );
  });

  it("accepts valid PNG and WebP buffers and outputs resized display + thumbnail variants", async () => {
    const pngBuf = await createSamplePng(900, 600);
    const pngResult = await processUploadedImage({
      buffer: pngBuf,
      declaredMime: "image/png",
      filename: "keepsake.png",
    });
    expect(pngResult.mimeType).toBe("image/png");
    expect(pngResult.extension).toBe("png");
    expect(pngResult.width).toBe(900);
    expect(pngResult.height).toBe(600);
    expect(pngResult.thumbWidth).toBeLessThanOrEqual(THUMB_MAX_DIMENSION);
    expect(pngResult.thumbHeight).toBeLessThanOrEqual(THUMB_MAX_DIMENSION);

    const webpBuf = await createSampleWebp(1000, 750);
    const webpResult = await processUploadedImage({
      buffer: webpBuf,
      declaredMime: "image/webp",
      filename: "moment.webp",
    });
    expect(webpResult.mimeType).toBe("image/webp");
    expect(webpResult.extension).toBe("webp");
    expect(webpResult.width).toBe(1000);
    expect(webpResult.height).toBe(750);
    expect(webpResult.thumbWidth).toBeLessThanOrEqual(THUMB_MAX_DIMENSION);
    expect(webpResult.thumbHeight).toBeLessThanOrEqual(THUMB_MAX_DIMENSION);
  });

  it("strictly rejects SVG payloads even when disguised as .jpg with image/jpeg MIME", async () => {
    const maliciousSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert("xss")</script></svg>',
      "utf8"
    );

    expect(detectImageMimeFromMagicBytes(maliciousSvg)).toBeNull();

    await expect(
      processUploadedImage({
        buffer: maliciousSvg,
        declaredMime: "image/jpeg",
        filename: "innocent-photo.jpg",
      })
    ).rejects.toMatchObject({
      name: "ImageValidationError",
      code: "SVG_REJECTED",
    });

    const xmlPrefixedSvg = Buffer.from(
      '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg"></svg>',
      "utf8"
    );
    await expect(
      processUploadedImage({
        buffer: xmlPrefixedSvg,
        declaredMime: "image/png",
        filename: "disguised.png",
      })
    ).rejects.toMatchObject({
      name: "ImageValidationError",
      code: "SVG_REJECTED",
    });
  });

  it("rejects executables, plain text, HTML, and unsupported GIF files disguised as images", async () => {
    // Windows PE executable header ("MZ...")
    const fakeExe = Buffer.concat([
      Buffer.from("MZ\x90\x00\x03\x00\x00\x00", "latin1"),
      Buffer.alloc(128, 0x41),
    ]);
    await expect(
      processUploadedImage({
        buffer: fakeExe,
        declaredMime: "image/jpeg",
        filename: "photo.jpg",
      })
    ).rejects.toThrow(ImageValidationError);

    // Plain text / shell script disguised as PNG
    const plainText = Buffer.from("#!/bin/sh\necho hello\n", "utf8");
    await expect(
      processUploadedImage({
        buffer: plainText,
        declaredMime: "image/png",
        filename: "notes.png",
      })
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FORMAT" });

    // Valid GIF89a image (explicitly unsupported format)
    const gifBuffer = Buffer.from(
      "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      "base64"
    );
    expect(detectImageMimeFromMagicBytes(gifBuffer)).toBeNull();
    await expect(
      processUploadedImage({
        buffer: gifBuffer,
        declaredMime: "image/gif",
        filename: "animation.gif",
      })
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FORMAT" });

    // Corrupt buffer with valid JPEG magic bytes
    const corruptJpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x02, 0x03, 0x04,
    ]);
    await expect(
      processUploadedImage({
        buffer: corruptJpeg,
        declaredMime: "image/jpeg",
        filename: "broken.jpg",
      })
    ).rejects.toMatchObject({ code: "CORRUPT_IMAGE" });
  });

  it("rejects empty buffers, oversized (> 5 MB) files, and > 3 images per contribution", async () => {
    await expect(
      processUploadedImage({
        buffer: Buffer.alloc(0),
        declaredMime: "image/jpeg",
        filename: "empty.jpg",
      })
    ).rejects.toMatchObject({ code: "EMPTY_FILE" });

    // 5 MB + 1 byte buffer starting with JPEG magic bytes
    const oversized = Buffer.alloc(MAX_IMAGE_BYTES + 1, 0x00);
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;

    await expect(
      processUploadedImage({
        buffer: oversized,
        declaredMime: "image/jpeg",
        filename: "huge.jpg",
      })
    ).rejects.toMatchObject({ code: "FILE_TOO_LARGE" });

    // Batch count enforcement (max 3)
    expect(() => validateImageBatchCount(0)).not.toThrow();
    expect(() => validateImageBatchCount(MAX_IMAGES_PER_CONTRIBUTION)).not.toThrow();
    expect(() =>
      validateImageBatchCount(MAX_IMAGES_PER_CONTRIBUTION + 1)
    ).toThrow(ImageValidationError);
  });

  it("handles heavy 2MB+ noisy PNGs and PNGs with trailing bytes without failing or exceeding 5 MB", async () => {
    // Generate a 1200x1000 noisy RGBA PNG (~2.5-3.5 MB) similar to phone screenshots / Canva exports
    const width = 1100;
    const height = 900;
    const noisyRaw = crypto.randomBytes(width * height * 4);
    const heavyPng = await sharp(noisyRaw, {
      raw: { width, height, channels: 4 },
    })
      .png({ compressionLevel: 6 })
      .toBuffer();

    expect(heavyPng.byteLength).toBeGreaterThan(1_800_000);
    expect(heavyPng.byteLength).toBeLessThanOrEqual(MAX_IMAGE_BYTES);

    // Also append harmless trailing bytes after PNG IEND chunk (common in mobile exports)
    const pngWithTrailing = Buffer.concat([heavyPng, Buffer.from([0x00, 0x00, 0x0a])]);
    expect(pngWithTrailing.byteLength).toBeLessThanOrEqual(MAX_IMAGE_BYTES);

    const processed = await processUploadedImage({
      buffer: pngWithTrailing,
      declaredMime: "",
      filename: "screenshot-2mb.PNG",
    });

    expect(["image/png", "image/webp"]).toContain(processed.mimeType);
    expect(processed.fileSize).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    expect(processed.width).toBe(width);
    expect(processed.height).toBe(height);
  });

  it("client validator accepts PNGs with empty or alias MIME types while rejecting SVGs", () => {
    const emptyMimePng = new File([new Uint8Array(1024)], "holiday.PNG", { type: "" });
    expect(resolveClientImageMime(emptyMimePng)).toBe("image/png");
    expect(validateSelectedImageFile(emptyMimePng)).toEqual({
      ok: true,
      mime: "image/png",
    });

    const aliasPng = new File([new Uint8Array(1024)], "photo.png", {
      type: "image/x-png",
    });
    expect(resolveClientImageMime(aliasPng)).toBe("image/png");

    const aliasJpg = new File([new Uint8Array(1024)], "camera.jpeg", {
      type: "image/jpg",
    });
    expect(resolveClientImageMime(aliasJpg)).toBe("image/jpeg");

    const svgFile = new File(["<svg></svg>"], "icon.svg", {
      type: "image/svg+xml",
    });
    expect(validateSelectedImageFile(svgFile).ok).toBe(false);
  });
});
