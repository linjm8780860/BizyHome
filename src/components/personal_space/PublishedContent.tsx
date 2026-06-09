'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useVirtualModelGrid } from '@/app/pc/community/hooks/useVirtualModelGrid';
import { communityService } from '@/services/communityService';
import {
  SubTabType,
  CREATION_SORT_OPTIONS,
  MODEL_SORT_OPTIONS,
  MCP_SORT_OPTIONS,
  getModelTypesForTab,
} from './published-content/utils';
import { usePublishedFetch } from './published-content/usePublishedFetch';
import { useBatchOperations } from './published-content/useBatchOperations';
import { usePublishedActions } from './published-content/usePublishedActions';
import { PublishedContentToolbar } from './published-content/PublishedContentToolbar';
import { PublishedContentList } from './published-content/PublishedContentList';
import PublishWorkModal from './PublishWorkModal';

interface PublishedContentProps {
  userId: string;
  isOwner: boolean;
  type: 'published' | 'favorites';
}

export default function PublishedContent({ userId, isOwner, type }: PublishedContentProps) {
  // 1. 组合状态
  const [activeSubTab, setActiveSubTab] = useState<SubTabType>('creation');
  const [keyword, setKeyword] = useState('');
  const [sort, setSort] = useState('Recently');
  const [selectedModelTypes, setSelectedModelTypes] = useState<string[]>([]);
  const [selectedBaseModels, setSelectedBaseModels] = useState<string[]>([]);
  const [baseModelOptions, setBaseModelOptions] = useState<{ label: string; value: string }[]>([]);
  const [publicStatus, setPublicStatus] = useState<string>('all');
  const [hasDraft, setHasDraft] = useState<boolean | ''>('');
  const containerRef = useRef<HTMLDivElement>(null);
  // 编辑状态
  const [editCreationId, setEditCreationId] = useState<number>();
  const [showEditModal, setShowEditModal] = useState(false);

  // 2. 逻辑 Hook 封装
  const {
    creations,
    models,
    mcpServers,
    loading,
    hasMore,
    currentPage,
    isFirstLoad,
    fetchData,
    refreshCreation,
    setCurrentPage,
    setHasMore,
    setCreations,
  } = usePublishedFetch({
    userId,
    type,
    activeSubTab,
    keyword,
    sort,
    selectedModelTypes,
    selectedBaseModels,
    publicStatus,
    hasDraft,
  });

  const {
    selectedIds,
    isSelectAll,
    showBatch,
    batchOperationLoading,
    handleSelect,
    handleSelectAll,
    setShowBatch,
    deleteInBatches,
    batchUpdatePublic,
    downloadInBatches,
    isDownloading,
  } = useBatchOperations({
    activeSubTab,
    models,
    mcpServers,
    creations,
    refreshData: (silent?: boolean) => fetchData(1, true, silent),
    setCreations,
  });

  const {
    handleModelClick,
    handleMcpClick,
    handleCreationClick,
    handleCreationDelete,
    handleCreationDownload,
  } = usePublishedActions({
    models,
    refreshCreations: (silent?: boolean) => fetchData(1, true, silent),
    setCreations,
    type,
  });

  const { gridConfig, layoutReady } = useVirtualModelGrid({
    models: activeSubTab === 'creation' ? (creations as any) : models,
    containerRef,
  });

  // 3. 数据初始化
  useEffect(() => {
    communityService.getBaseModelTypes().then(res => res?.data && setBaseModelOptions(res.data));
  }, []);

  // 统一处理数据抓取（Tab 切换、筛选、分页）
  const prevParamsRef = useRef({
    type,
    activeSubTab,
    keyword,
    sort,
    selectedModelTypes,
    selectedBaseModels,
    publicStatus,
    hasDraft,
  });

  useEffect(() => {
    // 检查当前排序值是否在当前 Tab 的允许范围内
    const isCreation = activeSubTab === 'creation';
    const isMcp = activeSubTab === 'mcp';
    // 获取当前 Tab 支持的排序选项
    const allowedSortOptions = isCreation
      ? CREATION_SORT_OPTIONS.map(o => o.value)
      : isMcp
        ? MCP_SORT_OPTIONS.map(o => o.value)
        : MODEL_SORT_OPTIONS.map(o => o.value);
    // 如果当前 sort 值不在允许范围内，则需要重置
    const isForbiddenSort = !allowedSortOptions.includes(sort);

    const prev = prevParamsRef.current;
    const isTabChanged = prev.type !== type || prev.activeSubTab !== activeSubTab;
    const isFilterChanged =
      prev.keyword !== keyword ||
      prev.sort !== sort ||
      prev.selectedModelTypes !== selectedModelTypes ||
      prev.publicStatus !== publicStatus ||
      prev.hasDraft !== hasDraft ||
      prev.selectedBaseModels !== selectedBaseModels;

    let pageToFetch = currentPage;
    let isReset = currentPage === 1;

    if (isTabChanged || isForbiddenSort || isFilterChanged) {
      pageToFetch = 1;
      isReset = true;
      // 更新 Ref
      prevParamsRef.current = {
        type,
        activeSubTab,
        keyword,
        sort,
        selectedModelTypes,
        selectedBaseModels,
        publicStatus,
        hasDraft,
      };

      // 重置状态
      setCurrentPage(1);
      setHasMore(true);
      setShowBatch(false);
      // 如果排序值非法，重置为默认值
      if (isForbiddenSort) {
        setSort('Recently');
        return;
      }
    }
    fetchData(pageToFetch, isReset);
  }, [
    keyword,
    sort,
    selectedModelTypes,
    selectedBaseModels,
    publicStatus,
    hasDraft,
    activeSubTab,
    type,
    fetchData,
    currentPage,
    setCurrentPage,
    setHasMore,
    setShowBatch,
  ]);

  // 6. 滚动加载
  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement;
      if (
        hasMore &&
        !loading &&
        target.scrollHeight - target.scrollTop - target.clientHeight < 400
      ) {
        setCurrentPage(prev => prev + 1);
      }
    };
    const scrollContainer = document.querySelector('.pc-layout .scrollbar-custom') as HTMLElement;
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll);
      return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }
  }, [hasMore, loading]);

  const sortOptions =
    activeSubTab === 'creation'
      ? CREATION_SORT_OPTIONS
      : activeSubTab === 'mcp'
        ? MCP_SORT_OPTIONS
        : MODEL_SORT_OPTIONS;

  return (
    <div className="space-y-4">
      {batchOperationLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] animate-in fade-in duration-200">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white" />
            <p className="text-white mt-4 font-medium">批量操作中...</p>
          </div>
        </div>
      )}

      <PublishedContentToolbar
        {...{
          type,
          isOwner,
          activeSubTab,
          setActiveSubTab,
          keyword,
          setKeyword,
          sort,
          setSort,
          publicStatus,
          setPublicStatus,
          selectedModelTypes,
          modelTypeOptions: getModelTypesForTab(activeSubTab).map(type => ({
            label: type,
            value: type,
          })),
          selectedBaseModels,
          baseModelOptions,
          hasDraft,
          setShowBatch,
          isSelectAll,
          handleSelectAll,
        }}
        sortOptions={sortOptions}
        handleBaseModelClick={val =>
          setSelectedBaseModels(prev =>
            prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]
          )
        }
        handleModelTypeClick={val =>
          setSelectedModelTypes(prev =>
            prev.includes(val) ? prev.filter(v => v !== val) : [...prev, val]
          )
        }
        handleHasDraftChange={val => setHasDraft(hasDraft === val ? '' : val)}
        setSelectedModelTypes={setSelectedModelTypes}
        setSelectedBaseModels={setSelectedBaseModels}
        setHasDraft={setHasDraft}
        showBatch={showBatch}
        selectedCount={selectedIds.size}
        deleteInBatches={deleteInBatches}
        batchUpdatePublic={batchUpdatePublic}
        downloadInBatches={downloadInBatches}
        isDownloading={isDownloading}
      />

      <div ref={containerRef} className="mt-4 relative min-h-[400px]">
        <PublishedContentList
          {...{
            activeSubTab,
            creations,
            models,
            mcpServers,
            loading,
            isFirstLoad,
            gridConfig,
            selectedIds,
            showBatch,
            handleSelect,
            handleModelClick,
            handleMcpClick,
            handleCreationClick,
            handleCreationDelete,
            handleCreationDownload,
            handleCreationEdit: id => {
              setEditCreationId(id);
              setShowEditModal(true);
            },
            containerRef,
            layoutReady,
            isOwner: isOwner && type === 'published',
          }}
        />
      </div>
      <PublishWorkModal
        open={showEditModal}
        onOpenChange={setShowEditModal}
        userId={userId}
        mode="edit"
        creationId={editCreationId}
        onSuccess={() => {
          if (editCreationId) {
            refreshCreation(editCreationId);
          } else {
            fetchData(1, true, true);
          }
        }}
      />
    </div>
  );
}
