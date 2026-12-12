import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";
import {
  getWallSharePreviewBySlug,
  renderWallShareOgImage,
} from "@/lib/seo/wall-share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = `${BRAND_NAME} — ${BRAND_MOTTO} 2026 Gift & Memory Keepsake`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const preview = await getWallSharePreviewBySlug(slug);
  return renderWallShareOgImage({
    ...preview,
    mode: "wall",
  });
}
