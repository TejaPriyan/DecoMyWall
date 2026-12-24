import OpenGraphImage from "./opengraph-image";
import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";

export const runtime = "nodejs";
export const alt = `${BRAND_NAME} — ${BRAND_MOTTO} 2026 Memory Wall & Wish Tree`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function TwitterImage() {
  return OpenGraphImage();
}
