'use client';

import React, { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { WorkItem, workSquareService } from '@/services/workSquareService';
import { useContainerSize, useColumns } from './useResponsive';
import { useMasonry } from './useMasonry';
import MasonryItem from './MasonryItem';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePageStore } from '@/store/usePageStore';
import { eventManager } from '@/lib/eventManager';
import NoMoreData from '@/components/common/NoMoreData';
import { isVideoFile } from '@/utils/fileTypes';
import { getProcessedImageUrl, getVideoSnapshotUrl } from '@/utils/utils';

interface MasonryGridProps {
  keyword: string;
  sort: string;
  pageName?: string;
}

const getPreviewSrc = (item: WorkItem) => {
  const object = item.objects?.[0];
  const key = object?.key || '';

  if (!key) return '';
  if (object?.ext && isVideoFile(object.ext)) {
    return getVideoSnapshotUrl(key) || key;
  }

  return getProcessedImageUrl(key, 'common');
};

export default function MasonryGrid({ keyword, sort, pageName: propPageName }: MasonryGridProps) {
  const { getCachedData, updatePageCache } = usePageStore();
  const PAGE_NAME = propPageName || 'creation';
  const containerRef = useRef<HTMLDivElement>(null);

  // 1. 初始化状态：优先尝试从缓存恢复
  const cachedData = useMemo(() => getCachedData(PAGE_NAME), []);

  const [items, setItems] = useState<WorkItem[]>(() => {
    return (cachedData?.items as WorkItem[]) || [];
  });
  const [scrollTop, setScrollTop] = useState(() => cachedData?.scrollPosition || 0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(() => cachedData?.hasMore ?? true);

  const loadingRef = useRef(false);
  const pageRef = useRef(cachedData?.currentPage || 1);
  const hasMoreRef = useRef(cachedData?.hasMore ?? true);
  const requestIdRef = useRef(0);
  const activeSortRef = useRef(cachedData?.sort || '');
  const activeKeywordRef = useRef(cachedData?.keyword || '');
  useEffect(() => {
    const handleCreationUpdate = (data: any) => {
      setItems(prev =>
        prev.map(item => {
          if (item.id === data.id) {
            return {
              ...item,
              liked: data.liked !== undefined ? data.liked : item.liked,
              forked: data.forked !== undefined ? data.forked : item.forked,
              counter: {
                ...item.counter,
                liked_count:
                  data.liked_count !== undefined
                    ? data.liked_count
                    : item.counter?.liked_count || 0,
                forked_count:
                  data.forked_count !== undefined
                    ? data.forked_count
                    : item.counter?.forked_count || 0,
              },
            };
          }
          return item;
        })
      );
    };

    const handleCreationDelete = (data: { id: number }) => {
      setItems(prev => {
        const newItems = prev.filter(item => item.id !== data.id);
        updatePageCache(PAGE_NAME, { items: newItems });
        return newItems;
      });
    };

    eventManager.on('creation:update', handleCreationUpdate);
    eventManager.on('creation:delete', handleCreationDelete);
    return () => {
      eventManager.off('creation:update', handleCreationUpdate);
      eventManager.off('creation:delete', handleCreationDelete);
    };
  }, []);

  // 1. 获取容器宽度 (利用缓存避免第一次渲染宽度为0)
  const { width: containerWidth, height: containerHeight } = useContainerSize(
    containerRef,
    cachedData?.containerWidth ? { width: cachedData.containerWidth, height: 0 } : undefined
  );

  // 更新容器宽度缓存
  useEffect(() => {
    if (containerWidth > 0) {
      updatePageCache(PAGE_NAME, { containerWidth });
    }
  }, [containerWidth, updatePageCache]);

  const columns = useColumns(containerWidth);
  const gap = 16;

  // 2. 数据获取逻辑
  const fetchData = useCallback(
    async (pageNum: number, isNew = false) => {
      // 如果是翻页加载且正在加载中，则跳过；如果是重新搜索 (isNew=true)，则不跳过，会发起新请求并废弃旧请求
      if (!isNew && loadingRef.current) return;

      const currentRequestId = ++requestIdRef.current;
      loadingRef.current = true;
      setLoading(true);

      try {
        const PAGE_SIZE = 24;
        const res = await workSquareService.getWorkList({
          current: pageNum,
          page_size: PAGE_SIZE,
          keyword,
          sort,
        });

        // 如果请求ID不匹配，说明有更新的请求发起了，当前结果作废
        if (currentRequestId !== requestIdRef.current) return;

        const list = res.list || [];
        const newItems = list.map(item => ({
          ...item,
          width: item.objects?.[0]?.width || 1024,
          height: item.objects?.[0]?.height || 1024,
        }));

        const total = res.total || 0;

        setItems(prev => {
          const combined = isNew ? newItems : [...prev, ...newItems];
          const uniqueItems = Array.from(new Map(combined.map(item => [item.id, item])).values());

          // 更加严格的触底判定：
          // 1. 返回列表为空
          // 2. 返回长度小于页面大小 (说明没有更多了)
          // 3. 累计数据已达到总数
          const more = list.length > 0 && list.length === PAGE_SIZE && uniqueItems.length < total;

          hasMoreRef.current = more;
          setHasMore(more);

          // 更新缓存 (虽然是 Overlay 模式，但为了支持页面刷新/跳转后回来，保留基础数据缓存)
          updatePageCache(PAGE_NAME, {
            items: uniqueItems,
            hasMore: more,
            currentPage: pageNum,
            keyword,
            sort,
          });

          return uniqueItems;
        });

        pageRef.current = pageNum;
      } catch (error) {
        if (currentRequestId !== requestIdRef.current) return;
        console.error('Fetch error:', error);
      } finally {
        if (currentRequestId === requestIdRef.current) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [keyword, sort, updatePageCache]
  );

  useEffect(() => {
    if (
      items.length > 0 &&
      activeKeywordRef.current === keyword &&
      activeSortRef.current === sort
    ) {
      return;
    }

    activeKeywordRef.current = keyword;
    activeSortRef.current = sort;
    pageRef.current = 1;
    hasMoreRef.current = true;
    fetchData(1, true);
  }, [keyword, sort, fetchData]);

  // 3. 计算布局
  // 注意：useMasonry 需要 item 有 width 和 height 属性
  const { positions, totalHeight, intervalTree } = useMasonry(
    items as any,
    {
      containerWidth: containerWidth - gap, // 留出滚动条空间或 padding
      columns,
      gap,
    },
    `${keyword}-${sort}`
  ); // 传入 resetKey

  // 4. 虚拟滚动计算 (确保同步计算，防止闪黑)
  const visibleItems = useMemo(() => {
    // 增加预留量，防止滚动时出现空白（Issue 1）
    // 同时通过兜底值解决初始 containerHeight 为 0 导致的偶尔搜索范围过小问题（Issue 2）
    const bufferHeight = containerHeight || 1000;
    const overscanUp = bufferHeight * 1;
    const overscanDown = bufferHeight * 2.5;

    const start = Math.max(0, scrollTop - overscanUp);
    const end = scrollTop + containerHeight + overscanDown;

    const visibleIndices: number[] = [];
    intervalTree.search(start, end, index => {
      visibleIndices.push(index);
    });

    // 关键：按索引排序确保 DOM 顺序稳定，并返回包含索引的对象以便判断优先级
    return visibleIndices
      .sort((a, b) => a - b)
      .map(index => ({ item: items[index], index }))
      .filter(x => !!x.item);
  }, [items, intervalTree, scrollTop, containerHeight]);

  // 预测性预加载下一批图片 (参考 virtual 的扫描逻辑)
  useEffect(() => {
    if (loading || !hasMore || items.length === 0) return;

    // 当滚动接近当前数据的末尾时，预先实例化下一批图片的下载
    const preloadThreshold = totalHeight - containerHeight - 2000;
    if (scrollTop > preloadThreshold) {
      // 找到接下来的 12 个项，先行触发浏览器层面的图片下载
      const lastVisibleItem = visibleItems[visibleItems.length - 1];
      const nextBatchIndex = lastVisibleItem ? lastVisibleItem.index + 1 : 0;
      const nextBatch = items.slice(nextBatchIndex, nextBatchIndex + 12);

      nextBatch.forEach(item => {
        const previewSrc = getPreviewSrc(item);
        if (previewSrc) {
          const img = new Image();
          img.decoding = 'async';
          img.src = previewSrc;
        }
      });
    }
  }, [scrollTop, containerHeight, totalHeight, items, loading, hasMore, visibleItems]);

  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isRestoredRef = useRef(false);
  const isSafariRef = useRef(false);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    isSafariRef.current = ua.includes('safari') && !ua.includes('chrome');
  }, []);

  // 5. 滚动位置恢复逻辑
  useEffect(() => {
    const cachedPos = cachedData?.scrollPosition;
    if (!containerRef.current || !cachedPos || totalHeight <= 0) {
      if (!cachedPos) isRestoredRef.current = true;
      return;
    }

    if (isRestoredRef.current) return;

    // 确保列表高度足够覆盖缓存位置，否则设置 scrollTop 会无效
    // 如果已经到底了（!hasMore），即使高度不足也尝试设置（可能由于数据变动高度缩水）
    if (totalHeight > cachedPos || !hasMore) {
      containerRef.current.scrollTop = cachedPos;
      setScrollTop(cachedPos);
      isRestoredRef.current = true;
    }
  }, [totalHeight, cachedData, hasMore]);

  // 6. 滚动处理
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const currentScrollTop = target.scrollTop;

    // 【关键修复】如果正在恢复过程中且触发了 0 位置滚动（浏览器初始化行为），则忽略
    // 否则会把缓存的滚动位置刷新为 0，导致回来时永远在顶部或空白
    if (!isRestoredRef.current && cachedData?.scrollPosition && currentScrollTop === 0) {
      return;
    }

    // 同步更新状态，确保虚拟列表不掉帧
    setScrollTop(currentScrollTop);

    // 滚动时禁用指针事件，提升 FPS
    if (!isSafariRef.current) {
      if (!isScrolling) setIsScrolling(true);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        setIsScrolling(false);
      }, 150);
    }

    // 缓存当前滚动位置
    updatePageCache(PAGE_NAME, {
      scrollPosition: currentScrollTop,
    });

    // 触底检测 (阈值 1000)
    if (
      hasMoreRef.current &&
      !loadingRef.current &&
      target.scrollHeight - currentScrollTop - target.clientHeight < 1000
    ) {
      fetchData(pageRef.current + 1);
    }
  };

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className={cn(
        'w-full h-full overflow-y-auto overflow-x-hidden relative transition-opacity duration-200 custom-gallery-scrollbar',
        containerWidth > 0 || !!cachedData ? 'opacity-100' : 'opacity-0'
      )}
      style={{
        scrollbarGutter: 'stable',
        pointerEvents: isScrolling ? 'none' : 'auto',
        willChange: isScrolling ? 'transform' : 'auto',
      }}
    >
      <style>{`
        .custom-gallery-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-gallery-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-gallery-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.08);
          border-radius: 20px;
        }
        .custom-gallery-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.15);
        }
        /* Firefox */
        .custom-gallery-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
        }
      `}</style>
      <div className="relative w-full" style={{ height: totalHeight + 100 }}>
        <style>{`
          @keyframes shimmer {
            100% {
              transform: translateX(100%);
            }
          }
        `}</style>
        {/* 关键优化：只渲染可视及 Buffer 区内的 DOM */}
        {visibleItems.map(({ item }, visibleIndex) => {
          const pos = positions.get(item.id);
          if (!pos) return null;

          // 判断是否在扩展的视口内（用于控制 content-visibility 和 zIndex）
          // 稍微比实际视口大点，防止边缘闪烁
          const isInViewport =
            pos.y + pos.height > scrollTop - 200 && pos.y < scrollTop + containerHeight + 200;
          const shouldPrioritize = isInViewport && visibleIndex < Math.max(columns * 2, 6);

          return (
            <MasonryItem
              key={item.id}
              item={item}
              isVisible={isInViewport}
              priority={shouldPrioritize}
              style={{
                width: pos.width,
                height: pos.height,
                transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
                zIndex: isInViewport ? 1 : 0,
              }}
            />
          );
        })}
      </div>

      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        </div>
      )}

      {!hasMore && items.length > 0 && <NoMoreData />}
    </div>
  );
}
