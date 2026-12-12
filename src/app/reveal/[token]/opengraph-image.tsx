import { BRAND_MOTTO, BRAND_NAME } from "@/config/brand";
import {
  getRevealSharePreviewByToken,
  renderWallShareOgImage,
} from "@/lib/seo/wall-share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = `${BRAND_NAME} — ${BRAND_MOTTO} 2026 Surprise Reveal`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const preview = await getRevealSharePreviewByToken(token);
  return renderWallShareOgImage({
    ...preview,
    mode: "reveal",
  });
}
