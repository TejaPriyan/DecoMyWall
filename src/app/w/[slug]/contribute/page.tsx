import type { Metadata } from 'next';
import { ContributePageClient } from './ContributePageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Add a 2026 Memory or 2027 Wish',
  description: 'Share a memory, wish, tiny plan, or Open-When note on a Yearwoven wall.',
  robots: {
    index: false,
    follow: false,
  },
};

interface ContributePageProps {
  params: Promise<{ slug: string }>;
}

export default async function ContributePage({ params }: ContributePageProps) {
  const { slug } = await params;
  return <ContributePageClient slug={slug} />;
}
