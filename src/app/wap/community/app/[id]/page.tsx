import { cache } from 'react';
import type { Metadata } from 'next';
import type { WebAppDetailData } from '@/types/webapp';
import MarkdownContentServer from '@/components/common/markdown/MarkdownContentServer';
import { ssrFetch, stripMarkdown, type SsrFetchError } from '@/lib/ssrFetch';
import { normalizeInputNodes } from '@/utils/webapp';
import WapAppDetailClient from './WapAppDetailClient';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    taskId?: string;
    creation_id?: string;
    source?: string;
  }>;
}

interface WebAppDetailResult {
  detail: WebAppDetailData | null;
  error?: SsrFetchError;
}

function getPublicDescription(detail: WebAppDetailData | null) {
  return stripMarkdown(detail?.intro || detail?.description).slice(0, 160) || 'BizyAir AI 应用详情';
}

function buildWebAppDetailPath(
  id: string,
  searchParams: Awaited<PageProps['searchParams']>,
  options: { includePersonalParams: boolean }
) {
  const params = new URLSearchParams();

  if (searchParams.source) {
    params.set('source', searchParams.source);
  }

  if (options.includePersonalParams) {
    if (searchParams.taskId) {
      params.set('task_id', searchParams.taskId);
    }
    if (searchParams.creation_id) {
      params.set('creation_id', searchParams.creation_id);
    }
  }

  const queryString = params.toString();
  return `/x/v1/webapp/${id}${queryString ? `?${queryString}` : ''}`;
}

const getWebAppDetail = cache(
  async (
    id: string,
    searchParams: Awaited<PageProps['searchParams']>,
    includePersonalParams = true
  ): Promise<WebAppDetailResult> => {
    const result = await ssrFetch<{ data?: WebAppDetailData }>(
      buildWebAppDetailPath(id, searchParams, { includePersonalParams }),
      { scope: 'wap webapp detail', fallbackErrorMessage: '获取应用详情失败' }
    );

    return { detail: result.data?.data || null, error: result.error };
  }
);

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const { detail } = await getWebAppDetail(id, resolvedSearchParams, false);
  const title = detail?.name ? `${detail.name} - BizyAir AI 应用` : 'AI 应用详情 - BizyAir';
  const description = getPublicDescription(detail);
  const image = detail?.cover_urls?.[0];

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

export default async function WapAppPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const { detail, error } = await getWebAppDetail(id, resolvedSearchParams);

  return (
    <WapAppDetailClient
      id={id}
      initialDetailData={detail}
      initialInputValues={normalizeInputNodes(detail?.input_nodes)}
      initialError={
        error ||
        (!detail
          ? {
              status: 404,
              message: '应用不存在或暂无访问权限',
            }
          : undefined)
      }
    >
      <MarkdownContentServer value={detail?.intro} />
    </WapAppDetailClient>
  );
}
