import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";
import { renderWallShareOgImage } from "@/lib/seo/wall-share";

export const runtime = "nodejs";
export const alt = `${BRAND_NAME} — ${BRAND_MOTTO} 2026 Memory Wall & Wish Tree`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderWallShareOgImage({
    recipientName: null,
    layoutKey: "memory_wall",
    mode: "wall",
    isOpaque: false,
  });
}
