import type { Metadata } from 'next';
import { PageShell } from '@/components/layout';
import { WallManagementClient } from '@/components/moderation';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Manage & Moderate Memory Wall',
  description: 'Creator moderation, privacy controls, and share settings for a Yearwoven wall.',
  robots: {
    index: false,
    follow: false,
  },
};

interface ManageWallPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ManageWallPage({ params }: ManageWallPageProps) {
  const { slug } = await params;

  return (
    <PageShell maxWidth="lg">
      <WallManagementClient slug={slug} />
    </PageShell>
  );
}
