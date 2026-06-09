import React, { useState, useCallback } from 'react';
import { vConfirm } from '@/components/vConfirm';
import { communityService } from '@/services/communityService';
import { creationsService } from '@/services/creationsService';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { downloadFilesAsZip } from '@/utils/batchDownload';
import { format } from 'date-fns';
import { safeAwait, SubTabType } from './utils';

interface UseBatchOperationsProps {
  activeSubTab: SubTabType;
  models: any[];
  mcpServers: any[];
  creations: any[];
  refreshData: (silent?: boolean) => void;
  setCreations?: React.Dispatch<React.SetStateAction<any[]>>;
}

export function useBatchOperations({
  activeSubTab,
  models,
  mcpServers,
  creations,
  refreshData,
  setCreations,
}: UseBatchOperationsProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectAll, setIsSelectAll] = useState(false);
  const [showBatch, setShowBatch] = useState(false);
  const [batchOperationLoading, setBatchOperationLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleSelect = useCallback((id: string, checked: boolean) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (checked) newSet.add(id);
      else newSet.delete(id);
      return newSet;
    });
  }, []);

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      setIsSelectAll(checked);
      if (!checked) {
        setSelectedIds(new Set());
      } else {
        let checkableIds: string[] = [];
        if (activeSubTab === 'creation') {
          checkableIds = creations.map(c => c.id.toString());
        } else if (activeSubTab === 'mcp') {
          checkableIds = mcpServers.map(m => m.id);
        } else {
          checkableIds = models.map(m => m.id);
        }
        setSelectedIds(new Set(checkableIds));
      }
    },
    [activeSubTab, models, mcpServers, creations]
  );

  const executeBatch = useCallback(
    async (
      confirmMessage: React.ReactNode,
      confirmText: string,
      operation: () => Promise<any>,
      successMessage?: string,
      isDeleteCreation: boolean = false
    ) => {
      if (selectedIds.size === 0) return;

      const res = await vConfirm(confirmMessage, {
        confirmText,
        cancelText: '取消',
        className: 'max-w-lg',
      });
      if (res === undefined) return;

      if (!res) return;

      setBatchOperationLoading(true);
      try {
        const [error, result] = await safeAwait(operation());
        if (error) {
          console.error('Batch operation failed:', error);
          setBatchOperationLoading(false);
          return;
        }

        setTimeout(() => {
          setBatchOperationLoading(false);

          if (result && result.data?.err_cn_msg) {
            showErrorToast(result.data.err_cn_msg);
          } else {
            if (successMessage) showSuccessToast(successMessage);
            // 如果是删除作品，使用乐观更新，不调用接口刷新
            if (isDeleteCreation && setCreations) {
              const idsToRemove = new Set(selectedIds);
              setCreations(prev => prev.filter(c => !idsToRemove.has(c.id.toString())));
            } else {
              refreshData(true);
            }

            setShowBatch(false);
            setSelectedIds(new Set());
            setIsSelectAll(false);
          }
        }, 500);
      } catch (error) {
        console.error('Batch operation error:', error);
        setBatchOperationLoading(false);
      }
    },
    [selectedIds, refreshData, setCreations]
  );

  const deleteInBatches = useCallback(async () => {
    const ids = Array.from(selectedIds).map(id => parseInt(id));

    let operation;
    if (activeSubTab === 'mcp') {
      operation = () => communityService.batchDeleteMcpServers(ids);
    } else if (activeSubTab === 'creation') {
      operation = () => creationsService.batchDeleteCreations(ids);
    } else {
      operation = () => communityService.batchDeleteModels(ids);
    }

    await executeBatch(
      <>
        确认删除选中的 {selectedIds.size} 个项目吗？
        <br />
        <br />
        ⚠️ 所选项目删除后无法恢复
        <br />
        {activeSubTab !== 'mcp' && activeSubTab !== 'creation' && (
          <>⚠️ 删除模型后引用该模型的工作流和AI应用将无法正常运行。</>
        )}
      </>,
      '确认删除',
      operation,
      '删除成功',
      activeSubTab === 'creation'
    );
  }, [selectedIds, activeSubTab, executeBatch]);

  const batchUpdatePublic = useCallback(
    async (isPublic: boolean) => {
      let operation;
      if (activeSubTab === 'creation') {
        const ids = Array.from(selectedIds).map(id => parseInt(id));
        operation = () => creationsService.batchUpdateCreationsPublic(ids, isPublic);
      } else {
        const versionIds = Array.from(selectedIds).flatMap(modelId => {
          const model = models.find(m => m.id === modelId);
          return model ? model.versions.map((v: any) => parseInt(v.id)) : [parseInt(modelId)];
        });
        operation = () => communityService.batchUpdateModelVersionsPublic(versionIds, isPublic);
      }

      await executeBatch(
        `确认将选中的 ${selectedIds.size} 个项目设为${isPublic ? '公开' : '私有'}吗？`,
        `确认${isPublic ? '公开' : '设为私有'}`,
        operation,
        isPublic ? '已设为公开' : '已设为私有'
      );
    },
    [selectedIds, models, activeSubTab, executeBatch]
  );

  const downloadInBatches = useCallback(async () => {
    if (selectedIds.size === 0 || isDownloading) return;

    setIsDownloading(true);
    try {
      const items = creations.filter(item => selectedIds.has(item.id.toString()));
      const files = items
        .map(item => {
          const obj = item.objects?.[0];
          return {
            url: obj?.key,
            filename: `creation_${item.id}${obj?.ext || '.png'}`,
          };
        })
        .filter(f => f.url);

      if (files.length === 0) {
        showErrorToast('没有可下载的文件');
        setIsDownloading(false);
        return;
      }

      await downloadFilesAsZip(
        files,
        `my_creations_${format(new Date(), 'yyyyMMdd_HHmmss')}.zip`,
        progress => {
          console.log(`Downloading: ${progress.completed}/${progress.total}`);
        }
      );
      showSuccessToast('下载完成');

      setShowBatch(false);
      setSelectedIds(new Set());
      setIsSelectAll(false);
    } catch (error) {
      console.error('Download failed:', error);
      showErrorToast('下载失败');
    } finally {
      setIsDownloading(false);
    }
  }, [selectedIds, creations, isDownloading, setShowBatch, setIsSelectAll]);

  return {
    selectedIds,
    isSelectAll,
    showBatch,
    batchOperationLoading,
    isDownloading,
    handleSelect,
    handleSelectAll,
    setShowBatch,
    deleteInBatches,
    batchUpdatePublic,
    downloadInBatches,
    setSelectedIds,
    setIsSelectAll,
  };
}
