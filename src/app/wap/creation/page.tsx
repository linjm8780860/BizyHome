import type { Metadata } from 'next';
import WorksGalleryClient from './WorksGalleryClient';
import {
  buildCreationMetadata,
  getCreationDetail,
  getInitialCreationError,
} from '@/lib/creationDetailSsr';

interface PageProps {
  searchParams: Promise<{
    creationId?: string;
  }>;
}

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { creationId } = await searchParams;
  if (!creationId) {
    return {
      title: 'BizyAir: 基于ComfyUI的即开即用的云端AI创作空间 - 移动端',
      description: '稳定、高效、变现——云端ComfyUI全托管方案，开放AI应用市场，让创意轻松变现。',
    };
  }

  return buildCreationMetadata(await getCreationDetail(creationId));
}

export default async function WorksGalleryPage({ searchParams }: PageProps) {
  const { creationId } = await searchParams;
  const detailResult = creationId ? await getCreationDetail(creationId) : null;

  return (
    <WorksGalleryClient
      initialCreationId={creationId}
      initialCreation={detailResult?.creation}
      initialError={detailResult ? getInitialCreationError(detailResult) : undefined}
    />
  );
}
