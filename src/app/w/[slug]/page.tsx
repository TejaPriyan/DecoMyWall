import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageShell } from '@/components/layout';
import { LoadingSkeleton } from '@/components/ui';
import { WallPageClient } from './WallPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shared Memory Wall',
  description: 'A private Yearwoven memory wall for 2026 moments and 2027 wishes.',
  robots: {
    index: false,
    follow: false,
  },
};

interface WallPageProps {
  params: Promise<{ slug: string }>;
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
