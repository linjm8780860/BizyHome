import ModelApiDetail from '@/components/pc/modelzoo/detail/ModelApiDetail';
import type { Metadata } from 'next';
import { ssrFetch, stripMarkdown } from '@/lib/ssrFetch';
import type { ModelDetail } from '@/services/modelzooService';

const DEFAULT_TITLE = '模型服务详情 | BizyAir';
const DEFAULT_DESCRIPTION =
  '稳定、高效、变现——云端ComfyUI全托管方案，开放AI应用市场，让创意轻松变现。';

function resolveModelZooEndpoint(segments: string[] | undefined): string | null {
  if (!segments || segments.length === 0) return null;
  const decodedSegments = segments.map(decodeURIComponent);
  const isTraversal = decodedSegments.some(
    segment => segment === '..' || segment === '.' || segment.length === 0
  );
  if (isTraversal) return null;
  return decodedSegments.join('/');
}

function encodeModelZooEndpoint(endpoint: string): string {
  return endpoint
    .split('/')
    .filter(Boolean)
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

async function getModelDetail(endpoint: string): Promise<ModelDetail | null> {
  const result = await ssrFetch<{ data?: ModelDetail }>(
    `/x/v1/modelzoo/detail/${encodeModelZooEndpoint(endpoint)}`,
    {
      scope: 'modelzoo detail metadata',
      fallbackErrorMessage: '获取模型详情失败',
    }
  );

  return result.data?.data || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ endpoint: string[] }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const endpoint = resolveModelZooEndpoint(resolvedParams.endpoint);

  if (!endpoint) {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
    };
  }

  const detail = await getModelDetail(endpoint);
  const description = stripMarkdown(detail?.description) || DEFAULT_DESCRIPTION;

  return {
    title: detail?.display_name || DEFAULT_TITLE,
    description,
  };
}

export default function ModelApiDetailPage({
  params,
}: {
  params: Promise<{ endpoint: string[] }>;
}) {
  return <ModelApiDetail params={params} />;
}
