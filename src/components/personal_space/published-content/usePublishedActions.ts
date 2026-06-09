import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Model } from '@/app/pc/community/types';
import { Creation } from '@/types/creations';
import { creationsService } from '@/services/creationsService';
import { vConfirm } from '@/components/vConfirm';
import { showSuccessToast } from '@/utils/toast';
// import { downloadUrlAsFile } from '@/utils/batchDownload';

interface UsePublishedActionsProps {
  models: Model[];
  refreshCreations: (silent?: boolean) => void;
  setCreations?: React.Dispatch<React.SetStateAction<Creation[]>>;
  type?: 'published' | 'favorites';
}

export function usePublishedActions({
  models,
  refreshCreations,
  setCreations,
  type = 'published',
}: UsePublishedActionsProps) {
  const router = useRouter();

  const handleModelClick = useCallback(
    (modelId: string) => {
      const model = models.find(m => m.id === modelId);
      if (model?.type === 'Application') {
        window.open(`/community/app/${modelId}`, '_blank');
      } else {
        window.open(`/community/models/detail/${modelId}`, '_blank');
      }
    },
    [models]
  );

  const handleMcpClick = useCallback((mcpId: string) => {
    window.open(`/community/mcp/${mcpId}`, '_blank');
  }, []);

  const handleCreationClick = useCallback(
    (creationId: number) => {
      const searchParams = new URLSearchParams(window.location.search);
      searchParams.set('creationId', creationId.toString());
      router.push(`?${searchParams.toString()}`, { scroll: false });
    },
    [router]
  );

  const handleCreationDelete = useCallback(
    async (id: number) => {
      const isFavorite = type === 'favorites';
      const confirmMsg = isFavorite
        ? '确认取消收藏该作品吗？'
        : '确认删除该作品吗？作品删除后无法恢复。';
      const successMsg = isFavorite ? '取消收藏成功' : '删除作品成功';

      const res = await vConfirm(confirmMsg);
      if (res) {
        try {
          const response = isFavorite
            ? await creationsService.unforkCreation(id)
            : await creationsService.deleteCreation(id);

          if (response.success || response.code === 20000) {
            showSuccessToast(successMsg);
            // 乐观更新：立即移除，不再调用接口重新请求，避免抖动和重复调用
            setCreations?.(prev => prev.filter(c => c.id !== id));
          }
        } catch (error) {
          console.error(`Failed to ${isFavorite ? 'unfork' : 'delete'} creation:`, error);
        }
      }
    },
    [refreshCreations, setCreations, type]
  );

  const handleCreationDownload = useCallback(async (item: Creation) => {
    const url = item.objects?.[0]?.key;
    if (url) {
      // try {
      //   const ext = item.objects?.[0]?.ext || '.png';
      //   const filename = `${item.name || 'creation'}${ext.startsWith('.') ? ext : `.${ext}`}`;
      //   await downloadUrlAsFile(url, filename);
      //   showSuccessToast('下载成功');
      // } catch (error) {
      //   console.error('Failed to download creation:', error);
      window.open(url.split('?')[0], '_blank');
      // }
    }
  }, []);

  return {
    handleModelClick,
    handleMcpClick,
    handleCreationClick,
    handleCreationDelete,
    handleCreationDownload,
  };
}
