"use client";

export async function copyTextSilently(text: string): Promise<boolean> {
  if (!text || typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadBlobAsPng(blob: Blob, filename: string): void {
  if (typeof document === "undefined") return;
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

export async function shareStoryImageBlob(options: {
  blob: Blob;
  filename: string;
  title: string;
  text: string;
  linkToCopy?: string;
}): Promise<{ outcome: "shared" | "downloaded" | "cancelled"; linkCopied: boolean }> {
  const linkCopied = options.linkToCopy
    ? await copyTextSilently(options.linkToCopy)
    : false;

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof File === "function"
  ) {
    try {
      const file = new File([options.blob], options.filename, {
        type: "image/png",
      });
      const canShareFiles =
        typeof navigator.canShare === "function"
          ? navigator.canShare({ files: [file] })
          : false;

      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: options.title,
          text: options.text,
        });
        return { outcome: "shared", linkCopied };
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return { outcome: "cancelled", linkCopied };
      }
    }
  }

  downloadBlobAsPng(options.blob, options.filename);
  return { outcome: "downloaded", linkCopied };
}

export function buildSafeFileSlug(value: string, fallback = "keepsake"): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}
