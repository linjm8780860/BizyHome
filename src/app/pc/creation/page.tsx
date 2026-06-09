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
      title: 'AI作品广场 - AI创作灵感与案例展示 | BizyAir',
      description:
        '在 BizyAir 作品广场浏览 AI 绘画、AI视频和 ComfyUI 工作流作品，按推荐、最热、最新发现创作灵感，查看作品详情并探索云端 AI 创作案例。',
      keywords:
        'AI作品广场,AI创作灵感,AI绘画作品,AI视频作品,ComfyUI作品,ComfyUI工作流,AI生成图片,AI创作案例,BizyAir',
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
