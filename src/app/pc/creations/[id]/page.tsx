import type { Metadata } from 'next';
import CreationDetail from '@/components/creations/CreationDetail';
import {
  buildCreationMetadata,
  getCreationDetail,
  getInitialCreationError,
} from '@/lib/creationDetailSsr';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  return buildCreationMetadata(await getCreationDetail(id));
}

export default async function CreationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getCreationDetail(id);

  return (
    <CreationDetail
      id={Number(id)}
      initialCreation={result.creation}
      initialError={getInitialCreationError(result)}
    />
  );
}
