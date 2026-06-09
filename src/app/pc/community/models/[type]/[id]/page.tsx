import { cache } from 'react';
import type { Metadata } from 'next';
import ModelDetailClient from './ModelDetailClient';
import type { Model, ModelDetailError, ModelVersion } from './types';
import MarkdownContentServer from '@/components/common/markdown/MarkdownContentServer';
import { ssrFetch, stripMarkdown } from '@/lib/ssrFetch';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface PageProps {
  params: Promise<{ id: string; type: string }>;
  searchParams: Promise<{
    vId?: string;
    creationId?: string;
    share_code?: string;
    source?: string;
    type?: string;
  }>;
}

function getSource(routeType: string, searchSource?: string) {
  if (searchSource === 'my_fork') return 'my_fork';
  if (routeType === 'my') return searchSource === 'my_fork' ? 'my_fork' : 'my';
  return 'publicity';
}

interface ModelDetailResult {
  model: Model | null;
  error?: ModelDetailError;
}

function getSelectedVersion(model: Model | null, vId?: string): ModelVersion | null {
  if (!model?.versions?.length) return null;
  if (!vId) return model.versions[0];
  return model.versions.find(version => String(version.id) === String(vId)) || model.versions[0];
}

const getModelDetail = cache(async (id: string, source: string): Promise<ModelDetailResult> => {
  const query = source ? `?source=${encodeURIComponent(source)}` : '';
  const result = await ssrFetch<{ data?: Model }>(`/x/v1/bizy_models/${id}/detail${query}`, {
    scope: 'model detail',
    fallbackErrorMessage: '获取模型详情失败',
  });
  return { model: result.data?.data || null, error: result.error };
});

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { id, type } = await params;
  const { vId, source: searchSource, type: legacyType } = await searchParams;
  const { model } = await getModelDetail(id, getSource(type, searchSource ?? legacyType));
  const selectedVersion = getSelectedVersion(model, vId);
  const title = model?.name
    ? `${model.name}${selectedVersion?.version ? ` ${selectedVersion.version}` : ''} - BizyAir ${model?.type === 'Workflow' ? '工作流详情' : '模型详情'}`
    : '模型详情 - BizyAir';
  const description =
    stripMarkdown(selectedVersion?.intro || model?.description).slice(0, 160) ||
    'BizyAir 社区模型详情';
  const image = selectedVersion?.cover_urls?.[0];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export default async function ModelDetailPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const source = getSource(
    resolvedParams.type,
    resolvedSearchParams.source ?? resolvedSearchParams.type
  );
  const { model, error } = await getModelDetail(resolvedParams.id, source);
  const selectedVersion = getSelectedVersion(model, resolvedSearchParams.vId);

  return (
    <ModelDetailClient
      params={resolvedParams}
      initialModel={model}
      initialVersionId={selectedVersion ? String(selectedVersion.id) : undefined}
      initialError={
        error ||
        (!model
          ? {
              status: 404,
              message: '模型不存在或暂无访问权限',
            }
          : undefined)
      }
    >
      <MarkdownContentServer value={selectedVersion?.intro} />
    </ModelDetailClient>
  );
}
