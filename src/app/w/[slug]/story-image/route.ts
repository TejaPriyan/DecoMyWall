import type { NextRequest } from "next/server";
import {
  getWallStoryPreviewBySlug,
  normalizeStoryStyle,
  renderWallStoryImage,
} from "@/lib/seo/wall-share";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const styleParam = request.nextUrl.searchParams.get("style");
  const style = normalizeStoryStyle(styleParam);

  const preview = await getWallStoryPreviewBySlug(slug);
  return renderWallStoryImage({
    ...preview,
    style,
  });
}
