import { cache } from 'react';
import type { Metadata } from 'next';
import type { Creation } from '@/types/creations';
import { ssrFetch, stripMarkdown, type SsrFetchError } from '@/lib/ssrFetch';

export interface CreationDetailResult {
  creation: Creation | null;
  error?: SsrFetchError;
}

function getCreationDescription(creation: Creation | null) {
  return stripMarkdown(creation?.intro || creation?.name).slice(0, 160) || 'BizyAir 作品详情';
}

function isVideoExt(ext?: string) {
  return ['.mp4', '.webm'].includes((ext || '').toLowerCase());
}

function resolveCreationMediaUrl(creation: Creation | null, key: string) {
  if (key.startsWith('http')) return key;
  if (!creation?.content_url) return key;
  return `${creation.content_url.replace(/\/$/, '')}/${key.replace(/^\//, '')}`;
}

function getCreationMediaUrl(creation: Creation | null) {
  const object = creation?.objects?.[0];
  const key = object?.key || creation?.image_url || creation?.cover_url || '';
  if (!key) return '';

  const url = resolveCreationMediaUrl(creation, key);

  if (object?.ext && isVideoExt(object.ext)) {
    const baseUrl = url.split('?')[0];
    return `${baseUrl}?x-oss-process=video/snapshot,t_000,f_jpg,w_720,m_fast`;
  }

  return url;
}

export const getCreationDetail = cache(async (id: string): Promise<CreationDetailResult> => {
  const result = await ssrFetch<{ data?: Creation }>(`/x/v1/creations/${id}/detail`, {
    scope: 'creation detail',
    fallbackErrorMessage: '获取作品详情失败',
  });

  return {
    creation: result.data?.data || null,
    error: result.error,
  };
});

export function buildCreationMetadata({ creation, error }: CreationDetailResult): Metadata {
  const title = creation?.name ? `${creation.name} - BizyAir 作品详情` : '作品详情 - BizyAir';
  const description = getCreationDescription(creation);
  const image = getCreationMediaUrl(creation);

  return {
    title,
    description,
    robots:
      error || !creation || creation.public === false
        ? {
            index: false,
            follow: false,
          }
        : undefined,
    openGraph: {
      title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export function getInitialCreationError({
  creation,
  error,
}: CreationDetailResult): SsrFetchError | undefined {
  if (!creation && (error?.status === 401 || error?.status === 403 || error?.status === 404)) {
    return error;
  }

  if (!creation && !error) {
    return {
      status: 404,
      message: '作品不存在或暂无访问权限',
    };
  }

  return undefined;
}
