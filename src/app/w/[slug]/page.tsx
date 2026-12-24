import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageShell } from '@/components/layout';
import { LoadingSkeleton } from '@/components/ui';
import { BRAND_NAME, OG_IMAGE_VERSION } from '@/config/brand';
import {
  buildWallShareCopy,
  getWallSharePreviewBySlug,
} from '@/lib/seo/wall-share';
import { WallPageClient } from './WallPageClient';

export const dynamic = 'force-dynamic';

interface WallPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: WallPageProps): Promise<Metadata> {
  const { slug } = await params;
  const preview = await getWallSharePreviewBySlug(slug);
  const copy = buildWallShareCopy({
    recipientDisplayName: preview.recipientName,
    layoutKey: preview.layoutKey,
    mode: 'wall',
    isOpaque: preview.isOpaque,
  });

  const encodedSlug = encodeURIComponent(slug);
  const ogImageUrl = `/w/${encodedSlug}/opengraph-image?v=${OG_IMAGE_VERSION}`;
  const twitterImageUrl = `/w/${encodedSlug}/twitter-image?v=${OG_IMAGE_VERSION}`;

  return {
    title: copy.title,
    description: copy.description,
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      title: copy.title,
      description: copy.description,
      url: `/w/${encodedSlug}`,
      siteName: BRAND_NAME,
      locale: 'en_US',
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: copy.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.title,
      description: copy.description,
      images: [twitterImageUrl],
    },
  };
}

export default async function WallPage({ params }: WallPageProps) {
  const { slug } = await params;

  return (
    <Suspense
      fallback={
        <PageShell fullBleed chrome="transparent">
          <div className="px-4 pt-20 pb-8">
            <LoadingSkeleton variant="wall" />
          </div>
        </PageShell>
      }
    >
      <WallPageClient slug={slug} />
    </Suspense>
  );
}
