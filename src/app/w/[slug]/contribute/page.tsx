import type { Metadata } from 'next';
import { BRAND_NAME, OG_IMAGE_VERSION } from '@/config/brand';
import {
  buildWallShareCopy,
  getWallSharePreviewBySlug,
} from '@/lib/seo/wall-share';
import { ContributePageClient } from './ContributePageClient';

export const dynamic = 'force-dynamic';

interface ContributePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ContributePageProps): Promise<Metadata> {
  const { slug } = await params;
  const preview = await getWallSharePreviewBySlug(slug);
  const copy = buildWallShareCopy({
    recipientDisplayName: preview.recipientName,
    layoutKey: preview.layoutKey,
    mode: 'contribute',
    isOpaque: preview.isOpaque,
  });

  const encodedSlug = encodeURIComponent(slug);
  const ogImageUrl = `/w/${encodedSlug}/contribute/opengraph-image?v=${OG_IMAGE_VERSION}`;
  const twitterImageUrl = `/w/${encodedSlug}/contribute/twitter-image?v=${OG_IMAGE_VERSION}`;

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
      url: `/w/${encodedSlug}/contribute`,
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

export default async function ContributePage({ params }: ContributePageProps) {
  const { slug } = await params;
  return <ContributePageClient slug={slug} />;
}
