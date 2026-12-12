import type { Metadata } from 'next';
import { RevealPageClient } from './RevealPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your 2026 Surprise Reveal',
  description: 'A private Yearwoven Surprise Reveal of 2026 memories and 2027 wishes.',
  robots: {
    index: false,
    follow: false,
  },
};

interface RevealPageProps {
  params: Promise<{ token: string }>;
}

export default async function RevealPage({ params }: RevealPageProps) {
  const { token } = await params;
  return <RevealPageClient token={token} />;
}
