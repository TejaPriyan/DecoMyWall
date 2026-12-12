import type { Metadata } from 'next';
import { PosterPageClient } from './PosterPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Printable Keepsake Poster',
  description: 'Printable 2026-2027 archival keepsake poster for a Yearwoven memory wall.',
  robots: {
    index: false,
    follow: false,
  },
};

interface PosterPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PosterPage({ params }: PosterPageProps) {
  const { slug } = await params;
  return <PosterPageClient slug={slug} />;
}
