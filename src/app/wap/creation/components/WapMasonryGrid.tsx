'use client';

import React, { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { WorkItem, workSquareService } from '@/services/workSquareService';
import multiImageIcon from '@/assets/images/work_square/mutiImageIcon.svg';
import videoIcon from '@/assets/images/work_square/videoIcon.svg';
import { usePageStore } from '@/store/usePageStore';
import { eventManager } from '@/lib/eventManager';
import { isVideoFile } from '@/utils/fileTypes';
import { getProcessedImageUrl, getVideoSnapshotUrl, formatCompactNumber } from '@/utils/utils';
import NoMoreData from '@/components/common/NoMoreData';
import { Loader2, Play } from 'lucide-react';

interface WapMasonryGridProps {
  keyword: string;
  sort: string;
  pageName: string;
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

export default function WapMasonryGrid({ keyword, sort, pageName }: WapMasonryGridProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const { getCachedData, updatePageCache } = usePageStore();

  const cachedData = useMemo(() => getCachedData(pageName), [pageName, getCachedData]);

  const [items, setItems] = useState<WorkItem[]>(() => (cachedData?.items as WorkItem[]) || []);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(() => cachedData?.hasMore ?? true);

  const pageRef = useRef(cachedData?.currentPage || 1);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(cachedData?.hasMore ?? true);
  const activeSortRef = useRef(cachedData?.sort || '');
  const activeKeywordRef = useRef(cachedData?.keyword || '');
  const isRestoredRef = useRef(false);

  // 监听喜欢、收藏、删除等全局同步事件
  useEffect(() => {
    const handleCreationUpdate = (data: any) => {
      setItems(prev => {
        const next = prev.map(item => {
          if (item.id === data.id) {
            const nextCounter = {
              ...item.counter,
              liked_count:
                data.liked_count !== undefined ? data.liked_count : item.counter?.liked_count || 0,
              forked_count:
                data.forked_count !== undefined
                  ? data.forked_count
                  : item.counter?.forked_count || 0,
            };
            return {
              ...item,
              liked: data.liked !== undefined ? data.liked : item.liked,
              forked: data.forked !== undefined ? data.forked : item.forked,
              counter: nextCounter,
            };
          }
          return item;
        });
        updatePageCache(pageName, { items: next });
        return next;
      });
    };

    const handleCreationDelete = (data: { id: number }) => {
      setItems(prev => {
        const next = prev.filter(item => item.id !== data.id);
        updatePageCache(pageName, { items: next });
        return next;
      });
    };

    eventManager.on('creation:update', handleCreationUpdate);
    eventManager.on('creation:delete', handleCreationDelete);
    return () => {
      eventManager.off('creation:update', handleCreationUpdate);
      eventManager.off('creation:delete', handleCreationDelete);
    };
  }, [pageName, updatePageCache]);

  // 拉取数据
  const fetchData = useCallback(
    async (pageNum: number, isNew = false) => {
      if (!isNew && loadingRef.current) return;

      loadingRef.current = true;
      setLoading(true);

      try {
        const PAGE_SIZE = 20;
        const res = await workSquareService.getWorkList({
          current: pageNum,
          page_size: PAGE_SIZE,
          keyword,
          sort,
        });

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
          const more = list.length > 0 && list.length === PAGE_SIZE && uniqueItems.length < total;

          hasMoreRef.current = more;
          setHasMore(more);

          updatePageCache(pageName, {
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
        console.error('Fetch WAP creations error:', error);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [keyword, sort, pageName, updatePageCache]
  );

  // 依赖项变化时触发重置搜索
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

  // 恢复滚动位置
  useEffect(() => {
    const cachedPos = cachedData?.scrollPosition;
    if (!containerRef.current || !cachedPos || isRestoredRef.current) {
      return;
    }

    // 延迟少许确保 DOM 已妥善加载
    const timer = setTimeout(() => {
      if (containerRef.current) {
        containerRef.current.scrollTop = cachedPos;
        isRestoredRef.current = true;
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [cachedData, items.length]);

  // 滚动时记录位置及触底判定
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const currentScrollTop = target.scrollTop;

    updatePageCache(pageName, {
      scrollPosition: currentScrollTop,
    });

    if (
      hasMoreRef.current &&
      !loadingRef.current &&
      target.scrollHeight - currentScrollTop - target.clientHeight < 400
    ) {
      fetchData(pageRef.current + 1);
    }
  };

  // 两列自适应高度平衡分配
  const splitColumns = useMemo(() => {
    const left: WorkItem[] = [];
    const right: WorkItem[] = [];
    let leftHeight = 0;
    let rightHeight = 0;

    items.forEach(item => {
      const imgWidth =
        item.objects?.[0]?.width && item.objects[0].width > 0 ? item.objects[0].width : 1024;
      const imgHeight =
        item.objects?.[0]?.height && item.objects[0].height > 0 ? item.objects[0].height : 1024;
      let ratioHeight = imgHeight / imgWidth;
      if (isNaN(ratioHeight) || ratioHeight <= 0) {
        ratioHeight = 1;
      }
      // 将图片高宽比收窄到极其舒适的范围，保证排版整齐并防止极长极扁图
      ratioHeight = Math.max(0.65, Math.min(ratioHeight, 1.35));
      const cardHeight = ratioHeight + 0.35; // 额外加上文本与底栏比例

      if (leftHeight <= rightHeight) {
        left.push(item);
        leftHeight += cardHeight;
      } else {
        right.push(item);
        rightHeight += cardHeight;
      }
    });

    const result = { left, right };
    return result;
  }, [items]);

  const handleClickItem = (id: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set('creationId', String(id));
    router.push(url.pathname + url.search, { scroll: false });
  };

  const renderCard = (item: WorkItem) => {
    const previewSrc = getPreviewSrc(item);
    const avatar =
      item.owner?.owner_avatar ||
      'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp';
    const nickname = item.owner?.owner_name || '创作人';
    const playCount = formatCompactNumber(item.counter?.used_count || 0);

    const imgWidth =
      item.objects?.[0]?.width && item.objects[0].width > 0 ? item.objects[0].width : 1024;
    const imgHeight =
      item.objects?.[0]?.height && item.objects[0].height > 0 ? item.objects[0].height : 1024;
    let ratioHeight = imgHeight / imgWidth;
    if (isNaN(ratioHeight) || ratioHeight <= 0) {
      ratioHeight = 1;
    }
    ratioHeight = Math.max(0.65, Math.min(ratioHeight, 1.35));

    const isVideo = item.objects?.[0]?.ext ? isVideoFile(item.objects[0].ext) : false;
    const isMultiImage = (item.objects?.length || 0) > 1;

    const card = (
      <div
        key={item.id}
        onClick={() => handleClickItem(item.id)}
        className="w-full bg-[#111827] rounded-xl overflow-hidden mb-3 border border-slate-800 hover:border-slate-700 active:scale-[0.98] transition-all flex flex-col justify-start"
      >
        {/* 封面图片 - 锁定高宽比防止异步加载时塌陷和闪烁 */}
        <div
          className="relative w-full overflow-hidden bg-slate-900"
          style={{ aspectRatio: `1 / ${ratioHeight}` }}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={item.name}
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
              loading="lazy"
            />
          ) : (
            <div className="absolute inset-0 bg-slate-800 flex items-center justify-center text-slate-500 text-xs">
              无预览图
            </div>
          )}

          {/* 右上角多图或视频图标 */}
          <div className="absolute top-2 right-2 z-20 pointer-events-none opacity-90">
            {isVideo ? (
              <Image src={videoIcon} alt="Video" width={18} height={18} />
            ) : isMultiImage ? (
              <Image src={multiImageIcon} alt="Multiple Images" width={18} height={18} />
            ) : null}
          </div>
        </div>

        {/* 卡片底部描述与作者 */}
        <div className="p-2.5 flex flex-col gap-2 bg-slate-900/60">
          {item.name && (
            <div className="text-xs font-semibold text-slate-200 line-clamp-1">{item.name}</div>
          )}

          <div className="flex items-center justify-between gap-1">
            {/* 作者信息 */}
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <img
                src={avatar}
                alt={nickname}
                className="w-4 h-4 rounded-full border border-slate-700 object-cover flex-shrink-0"
              />
              <span className="text-[10px] text-slate-400 truncate flex-1 leading-none">
                {nickname}
              </span>
            </div>

            {/* 播放量 */}
            <div className="flex items-center gap-0.5 text-slate-400 flex-shrink-0">
              <Play className="w-3 h-3 text-slate-400" />
              <span className="text-[10px] leading-none">{playCount}</span>
            </div>
          </div>
        </div>
      </div>
    );
    return card;
  };

  const finalView = (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="w-full h-full overflow-y-auto px-3.5 py-3 custom-gallery-scrollbar"
    >
      <div className="grid grid-cols-2 gap-3 items-start w-full">
        {/* 左侧列 */}
        <div className="flex flex-col">{splitColumns.left.map(item => renderCard(item))}</div>

        {/* 右侧列 */}
        <div className="flex flex-col">{splitColumns.right.map(item => renderCard(item))}</div>
      </div>

      {loading && (
        <div className="flex justify-center py-6">
          <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
        </div>
      )}

      {!hasMore && items.length > 0 && <NoMoreData />}
    </div>
  );

  return finalView;
}
