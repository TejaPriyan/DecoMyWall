import type { Metadata } from 'next';
import { BRAND_NAME, OG_IMAGE_VERSION } from '@/config/brand';
import {
  buildWallShareCopy,
  getRevealSharePreviewByToken,
} from '@/lib/seo/wall-share';
import { RevealPageClient } from './RevealPageClient';

export const dynamic = 'force-dynamic';

interface RevealPageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({
  params,
}: RevealPageProps): Promise<Metadata> {
  const { token } = await params;
  const preview = await getRevealSharePreviewByToken(token);
  const copy = buildWallShareCopy({
    recipientDisplayName: preview.recipientName,
    layoutKey: preview.layoutKey,
    mode: 'reveal',
    isOpaque: preview.isOpaque,
  });

  const encodedToken = encodeURIComponent(token);
  const ogImageUrl = `/reveal/${encodedToken}/opengraph-image?v=${OG_IMAGE_VERSION}`;
  const twitterImageUrl = `/reveal/${encodedToken}/twitter-image?v=${OG_IMAGE_VERSION}`;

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
      url: `/reveal/${encodedToken}`,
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

export default async function RevealPage({ params }: RevealPageProps) {
  const { token } = await params;
  return <RevealPageClient token={token} />;
}
