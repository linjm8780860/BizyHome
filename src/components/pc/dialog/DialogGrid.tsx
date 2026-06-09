'use client';

import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import Image from 'next/image';
import type { ListItem } from './configs/BaseConfig';
import DialogCard from './DialogCard';
import { useVirtualModelGrid } from '@/app/pc/community/hooks/useVirtualModelGrid';
import { useSimpleVirtualList } from '@/app/pc/community/hooks/useSimpleVirtualList';
import { useDialogState } from '@/store/useDialogStore';
import { throttle } from '@/utils/utils';
import emptyStateIcon from '@/assets/images/dialog-empty-state.svg';
import NoMoreData from '@/components/common/NoMoreData';

interface DialogGridProps {
  items: ListItem[];
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onItemAction: (item: ListItem) => void;
  cacheKey: string;
  onDetailClick?: (item: ListItem) => void;
}

export default function DialogGrid({
  items,
  loading,
  hasMore,
  onLoadMore,
  onItemAction,
  cacheKey,
  onDetailClick,
}: DialogGridProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const maxTotalHeightRef = useRef<number>(0);
  const loadingRef = useRef<boolean>(false);
  const { updateScrollPosition, getTabCache } = useDialogState();
  const hasRestoredScroll = useRef(false);
  // 优先使用 props 传入的 cacheKey，确保与 key 保持一致
  const tabCache = cacheKey ? getTabCache(cacheKey) : null;
  const restoreScrollPosition = tabCache?.scrollPosition;

  const cachedPage = tabCache?.currentPage || 1;
  const [currentPage, setCurrentPage] = useState(cachedPage);
  const lastLoadedPageRef = useRef<number>(cachedPage);
  const { gridConfig: internalGridConfig, layoutReady } = useVirtualModelGrid({
    models: items,
    containerRef: scrollContainerRef,
  });
  const hasLayoutReadyOnceRef = useRef<boolean>(false);

  useEffect(() => {
    if (layoutReady && !hasLayoutReadyOnceRef.current) {
      hasLayoutReadyOnceRef.current = true;
    }
  }, [layoutReady]);
  const gridConfig = useMemo(() => {
    return {
      ...internalGridConfig,
    };
  }, [internalGridConfig]);
  const virtualListState = useSimpleVirtualList({
    items,
    containerRef: scrollContainerRef,
    itemHeight: gridConfig.itemHeight + gridConfig.gap,
    cols: gridConfig.gridCols,
    overscan: 2,
    scrollThrottleMs: 16,
  });
  useEffect(() => {
    maxTotalHeightRef.current = 0;
  }, [gridConfig.itemHeight]);
  const updateScrollPositionThrottled = useCallback(
    throttle((scrollTop: number) => {
      if (cacheKey) {
        updateScrollPosition(cacheKey, scrollTop);
      }
    }, 50),
    [cacheKey, updateScrollPosition]
  );

  /** 处理滚动事件 */
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    virtualListState.handleScroll(e);
    const target = e.currentTarget;
    const scrollTop = target.scrollTop;
    updateScrollPositionThrottled(scrollTop);

    const isNearBottom =
      target.scrollTop + target.clientHeight >=
      target.scrollHeight - (gridConfig.itemHeight + gridConfig.gap) * 2 - 100; // 提前检测两行

    if (
      isNearBottom &&
      !loadingRef.current &&
      !loading &&
      hasMore &&
      items.length > 0 &&
      lastLoadedPageRef.current === currentPage
    ) {
      const nextPage = currentPage + 1;
      // 防止重复请求
      if (lastLoadedPageRef.current === currentPage) {
        loadingRef.current = true;
        setCurrentPage(nextPage);
        lastLoadedPageRef.current = nextPage;
        onLoadMore();
        loadingRef.current = false;
      }
    }
  };

  /** 恢复滚动位置 */
  useEffect(() => {
    const restoreScroll = () => {
      if (
        restoreScrollPosition !== undefined &&
        restoreScrollPosition >= 0 &&
        !hasRestoredScroll.current &&
        scrollContainerRef.current
      ) {
        scrollContainerRef.current.scrollTop = restoreScrollPosition;
        hasRestoredScroll.current = true;
        virtualListState.handleScroll({
          currentTarget: {
            scrollTop: restoreScrollPosition,
          },
        } as any);
      }
    };
    restoreScroll();
    setTimeout(restoreScroll, 50);
    setTimeout(restoreScroll, 150);
    setTimeout(restoreScroll, 300);
    setTimeout(restoreScroll, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** cacheKey 变化时重置恢复标志、最大高度和加载状态 */
  useEffect(() => {
    hasRestoredScroll.current = false;
    maxTotalHeightRef.current = 0;
    loadingRef.current = false;
    hasLayoutReadyOnceRef.current = false; // 重置布局就绪标志
    // 从新的缓存中恢复 currentPage，如果没有则重置为 1
    const newTabCache = cacheKey ? getTabCache(cacheKey) : null;
    const newCachedPage = newTabCache?.currentPage || 1;
    setCurrentPage(newCachedPage);
    lastLoadedPageRef.current = newCachedPage;
  }, [cacheKey, getTabCache]);

  useEffect(() => {
    const currentTotalHeight = virtualListState.totalHeight;
    if (currentTotalHeight > maxTotalHeightRef.current) {
      maxTotalHeightRef.current = currentTotalHeight;
    }
  }, [virtualListState.totalHeight]);

  if (items.length === 0 && !loading) {
    return (
      <div className="m-auto">
        <Image
          src={emptyStateIcon}
          alt="empty"
          width={64}
          height={64}
          className="h-16 w-16 mb-4 opacity-40 mx-auto"
        />
        <div className="text-lg font-medium text-center">暂无数据</div>
        <div className="text-sm text-center">请尝试选择其他基础模型或调整筛选条件</div>
      </div>
    );
  }
  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      {((loading && items.length === 0) || (!layoutReady && !hasLayoutReadyOnceRef.current)) && (
        <div className="flex justify-center items-center h-full w-full">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        </div>
      )}
      <div
        ref={scrollContainerRef}
        className={`flex-1 overflow-y-auto scrollbar-custom`}
        onScroll={handleScroll}
      >
        <div
          className="relative"
          style={{
            height: virtualListState.isVirtualized
              ? maxTotalHeightRef.current || virtualListState.totalHeight
              : 'auto',
          }}
        >
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${gridConfig.gridCols}, 1fr)`,
              gap: `${gridConfig.gap}px`,
              width: '100%',
              transform: virtualListState.isVirtualized
                ? `translateY(${virtualListState.offsetY}px)`
                : 'none',
              padding: '0.5rem',
            }}
          >
            {(virtualListState.isVirtualized ? virtualListState.visibleItems : items).map(
              (item, index) => {
                if (!item) {
                  return null;
                }

                const actualIndex = virtualListState.isVirtualized
                  ? virtualListState.startIndex + index
                  : index;

                return (
                  <DialogCard
                    key={`${item.id}-${actualIndex}-${cacheKey}`}
                    item={item}
                    onAction={onItemAction}
                    onDetailClick={onDetailClick}
                    cacheKey={cacheKey}
                    gridConfig={gridConfig}
                    root={scrollContainerRef}
                  />
                );
              }
            )}
            {!hasMore && virtualListState.endIndex >= items.length - 1 && (
              <div className="col-span-full h-[130px] min-h-[70px] max-w-[400px] mx-auto overflow-hidden">
                <NoMoreData className="py-6" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
