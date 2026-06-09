'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ModelZooListItem } from '@/services/modelzooService';
import { useRouter } from 'next/navigation';
import { JapaneseYen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSimpleVirtualList } from '@/app/pc/community/hooks/useSimpleVirtualList';
import { ModelZooGridSkeleton } from './ModelZooSkeleton';
import { isVideoFile } from '@/utils/fileTypes';
import { getVideoSnapshotUrl } from '@/utils/utils';

const MODEL_BG_DEFAULT_BASE = 'https://storage.bizyair.cn/icons/model_bg';

/** category 与默认封面图（无 background / 视频快照失败时使用，不再用 icon_url） */
function getCategoryDefaultBackground(category: string | undefined | null): string {
  const c = (category ?? '').toLowerCase();
  if (c.includes('video')) return `${MODEL_BG_DEFAULT_BASE}/default-video.webp`;
  if (c.includes('audio') || c.includes('speech'))
    return `${MODEL_BG_DEFAULT_BASE}/default-audio.webp`;
  if (c.includes('image')) return `${MODEL_BG_DEFAULT_BASE}/default-image.webp`;
  if (c.includes('vision')) return `${MODEL_BG_DEFAULT_BASE}/default-vision.webp`;
  return `${MODEL_BG_DEFAULT_BASE}/image28.webp`;
}

/** 与 useVirtualModelGrid 相同的阶梯列数（按容器内容宽度） */
const GAP_PX = 19;
/** 卡片 p-1.5 左右内边距之和（px） */
const CARD_PAD_X = 12;
/** 卡片顶部 / 底部内边距（px），与 p-1.5、pb-2 一致 */
const CARD_PAD_TOP = 6;
const CARD_PAD_BOTTOM = 8;
/** 标题 + 分类 + 描述 + 标签区固定高度，保证各行卡片总高一致（虚拟列表） */
const CARD_BOTTOM_BLOCK_H = 132;

/** 单张卡片总高度：顶 padding + 16:9 图 + 底栏 + 底 padding */
function computeCardHeightPx(cellWidth: number): number {
  const innerW = Math.max(0, cellWidth - CARD_PAD_X);
  const imageH = (innerW * 9) / 16;
  return CARD_PAD_TOP + imageH + CARD_BOTTOM_BLOCK_H + CARD_PAD_BOTTOM;
}

function colsFromContainerWidth(containerWidth: number): number {
  if (containerWidth <= 0) return 4;
  const w = containerWidth;
  if (w < 480) return 1;
  if (w < 640) return 2;
  if (w < 900) return 3;
  if (w < 1180) return 4;
  if (w < 1560) return 5;
  return 6;
}

const GRID_COLS_CLASS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
};

function ModelZooGridCard({
  item,
  onShowPricing,
  onNavigate,
}: {
  item: ModelZooListItem;
  onShowPricing: (model: ModelZooListItem) => void;
  onNavigate: (item: ModelZooListItem) => void;
}) {
  const [isHovering, setIsHovering] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVideo = isVideoFile(item.background_url);

  useEffect(() => {
    if (!isVideo || !videoRef.current) return;

    if (isHovering) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.log('Autoplay prevented:', error);
        });
      }
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [isHovering, isVideo]);

  return (
    <div
      className="group flex min-h-0 w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border-[0.5px] border-solid border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,1)] p-1.5 pb-2 transition-colors hover:bg-[rgba(30,41,59,1)]"
      onClick={() => onNavigate(item)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <div className="relative w-full shrink-0 aspect-video overflow-hidden rounded-[12px]">
        <div
          className="absolute inset-0 bg-slate-800 bg-cover bg-center bg-no-repeat transition-transform duration-500"
          style={{
            backgroundImage: `url(${
              isVideo
                ? getVideoSnapshotUrl(item.background_url) ||
                  getCategoryDefaultBackground(item.category)
                : item.background_url || getCategoryDefaultBackground(item.category)
            })`,
          }}
        />
        {isVideo && (
          <video
            ref={videoRef}
            src={item.background_url}
            className={cn(
              'absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-500',
              isHovering ? 'opacity-100' : 'opacity-0'
            )}
            muted
            loop
            playsInline
            preload="none"
          />
        )}
        <div className="relative z-10 flex w-full items-start justify-between px-2 pt-2">
          {item.new_tag ? (
            <div className="flex h-3.5 w-[27px] shrink-0 items-center justify-center rounded-full bg-[rgba(2,246,247,1)]">
              <span className="font-['Inter'] text-[8px] font-normal text-[rgba(15,23,42,1)]">
                NEW
              </span>
            </div>
          ) : (
            <span />
          )}
          <div
            className="flex h-4 w-[18px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[rgba(37,37,37,0.4)] transition-all duration-300 hover:w-[76px] hover:bg-white group/price"
            onClick={e => {
              e.stopPropagation();
              onShowPricing(item);
            }}
          >
            <JapaneseYen
              size={10}
              className="shrink-0 text-white transition-colors group-hover/price:text-[rgba(15,23,42,1)]"
            />
            <span className="ml-1 hidden shrink-0 font-['Inter'] text-[8px] font-medium leading-[14px] text-[rgba(15,23,42,1)] group-hover/price:inline">
              查看API价格
            </span>
          </div>
        </div>
      </div>

      <div
        className="flex min-h-0 shrink-0 flex-col gap-1.5 overflow-hidden px-1 pt-2"
        style={{ height: CARD_BOTTOM_BLOCK_H }}
      >
        <div className="truncate font-['SF_Pro'] text-[18px] font-bold text-[rgba(242,242,242,1)]">
          {item.display_name}
        </div>
        <div className="flex max-w-full justify-center self-start rounded border border-[rgba(110,41,246,0.5)] bg-[rgba(110,41,246,0.2)] px-2 py-0.5">
          <span className="truncate font-['SF_Pro'] text-[10px] font-[590] text-[rgba(230,217,255,1)]">
            {item.category}
            {item.sub_category && (
              <>
                <span className="opacity-40"> | </span>
                {item.sub_category}
              </>
            )}
          </span>
        </div>
        <p className="line-clamp-2 w-full min-w-0 break-words font-['PingFang_SC'] text-[14px] font-medium leading-[20px] text-[rgba(100,116,139,1)]">
          {item.description}
        </p>
        <div className="mt-auto flex flex-wrap gap-1">
          {item.owner === 'Self' && (
            <span className="flex h-3.5 items-center rounded-full bg-[rgba(30,41,59,1)] px-2 font-['Inter'] text-[10px] text-[rgba(148,163,184,1)]">
              自部署
            </span>
          )}
          {item.owner === 'Third' && (
            <span className="flex h-3.5 items-center rounded-full bg-[rgba(30,41,59,1)] px-2 font-['Inter'] text-[10px] text-[rgba(148,163,184,1)]">
              第三方
            </span>
          )}
          {item.need_auth === 1 && (
            <span className="flex h-3.5 items-center rounded-full bg-[rgba(30,41,59,1)] px-2 font-['Inter'] text-[10px] text-[rgba(148,163,184,1)]">
              需要实名认证
            </span>
          )}
          {item.deprecated && (
            <span className="flex h-3.5 items-center rounded-full bg-[rgba(148,23,42,1)] px-2 font-['Inter'] text-[10px] text-[rgba(241,245,249,1)]">
              已废弃
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

type GridLayout = { cols: number; rowHeight: number; width: number };

function measureLayout(containerWidth: number): GridLayout {
  const cols = colsFromContainerWidth(containerWidth);
  const w = containerWidth > 0 ? containerWidth : 1180;
  const cellWidth = (w - (cols - 1) * GAP_PX) / Math.max(1, cols);
  const cardH = computeCardHeightPx(cellWidth);
  return {
    cols,
    rowHeight: cardH + GAP_PX,
    width: containerWidth,
  };
}

export default function ModelZooGrid({
  data,
  loading,
  loadingMore,
  hasMore,
  onShowPricing,
  containerRef,
}: {
  data: ModelZooListItem[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onShowPricing: (model: ModelZooListItem) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const router = useRouter();
  const [layout, setLayout] = useState<GridLayout>(() => measureLayout(0));

  /**
   * 独立的 ref 用于测量网格宽度，不要复用 containerRef。
   * containerRef 是父级滚动容器的 ref，Grid 不应该覆盖它。
   */
  const measureRef = useRef<HTMLDivElement>(null);

  const virtualListState = useSimpleVirtualList({
    items: data,
    containerRef,
    itemHeight: layout.rowHeight,
    cols: layout.cols,
    overscan: 4,
    scrollThrottleMs: 16,
  });

  const showGrid = data.length > 0;

  /**
   * 将滚动容器的 scroll 事件转发给虚拟列表 hook，
   * 使其能正确追踪 scrollTop 以计算可见区域。
   */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      // 构造一个最小化的合成事件对象，满足 handleScroll 的需求
      virtualListState.handleScroll({
        currentTarget: el,
      } as unknown as React.UIEvent<HTMLDivElement>);
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, virtualListState.handleScroll]);

  // 使用独立的 measureRef 来测量宽度，而非 containerRef
  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;

    const apply = (w: number) => {
      if (w <= 0) return;
      setLayout(prev => {
        const next = measureLayout(w);
        if (
          prev.cols === next.cols &&
          Math.abs(prev.width - next.width) < 0.5 &&
          Math.abs(prev.rowHeight - next.rowHeight) < 1
        ) {
          return prev;
        }
        return next;
      });
    };

    const update = () => {
      const w = el.clientWidth;
      if (w <= 0) {
        requestAnimationFrame(() => apply(el.clientWidth));
        return;
      }
      apply(w);
    };

    update();
    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading, showGrid]);

  const navigate = useCallback(
    (item: ModelZooListItem) => {
      router.push(`/pc/modelzoo/${item.endpoint || item.id}`);
    },
    [router]
  );

  const itemsToRender = showGrid
    ? virtualListState.isVirtualized
      ? virtualListState.visibleItems
      : data
    : [];

  const gridColsClass = GRID_COLS_CLASS[layout.cols] ?? 'grid-cols-4';

  return (
    <div ref={measureRef} className="flex w-full max-w-full flex-col pr-[24px]">
      {loading && !showGrid ? (
        <ModelZooGridSkeleton />
      ) : !loading && !showGrid ? (
        <div className="w-full py-10 text-center text-gray-400">暂无数据</div>
      ) : (
        <>
          <div
            className="relative w-full min-w-0 max-w-full"
            style={{
              height: virtualListState.isVirtualized ? virtualListState.totalHeight : 'auto',
            }}
          >
            <div
              className={cn(
                'grid w-full min-w-0 max-w-full gap-[19px]',
                gridColsClass,
                virtualListState.isVirtualized && 'will-change-transform'
              )}
              style={
                virtualListState.isVirtualized
                  ? { transform: `translateY(${virtualListState.offsetY}px)` }
                  : undefined
              }
            >
              {itemsToRender.map((item, index) => {
                if (!item) return null;
                const actualIndex = virtualListState.isVirtualized
                  ? virtualListState.startIndex + index
                  : index;
                return (
                  <ModelZooGridCard
                    key={`${item.id}-${actualIndex}`}
                    item={item}
                    onShowPricing={onShowPricing}
                    onNavigate={navigate}
                  />
                );
              })}
            </div>
          </div>
          {loadingMore && (
            <div className="flex shrink-0 items-center justify-center py-4">
              <span className="text-[14px] text-[rgba(148,163,184,1)]">加载更多...</span>
            </div>
          )}
          {!hasMore && showGrid && (
            <div className="flex shrink-0 items-center justify-center py-4 text-[14px] text-[rgba(148,163,184,1)]">
              已加载全部
            </div>
          )}
        </>
      )}
    </div>
  );
}
