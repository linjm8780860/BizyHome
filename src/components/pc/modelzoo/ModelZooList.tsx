'use client';

import React, { useCallback, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { JapaneseYen } from 'lucide-react';
import { ModelZooListItem } from '@/services/modelzooService';
import { useRouter } from 'next/navigation';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useSimpleVirtualList } from '@/app/pc/community/hooks/useSimpleVirtualList';
import { ModelZooListSkeleton } from './ModelZooSkeleton';

/** 列表行内容约 147px + gap-y-6(24px) */
const LIST_ROW_HEIGHT_PX = 171;

export default function ModelZooList({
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

  const virtualListState = useSimpleVirtualList({
    items: data,
    containerRef,
    itemHeight: LIST_ROW_HEIGHT_PX,
    cols: 1,
    overscan: 4,
    scrollThrottleMs: 16,
  });

  /**
   * 将滚动容器的 scroll 事件转发给虚拟列表 hook，
   * 使其能正确追踪 scrollTop 以计算可见区域。
   */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      virtualListState.handleScroll({
        currentTarget: el,
      } as unknown as React.UIEvent<HTMLDivElement>);
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, virtualListState.handleScroll]);

  const navigate = useCallback(
    (item: ModelZooListItem) => {
      router.push(`/pc/modelzoo/${item.endpoint || item.id}`);
    },
    [router]
  );

  if (loading && data.length === 0) {
    return (
      <TooltipProvider>
        <div className="w-full flex flex-col pr-[24px]">
          <ModelZooListSkeleton />
        </div>
      </TooltipProvider>
    );
  }

  if (!loading && data.length === 0) {
    return (
      <TooltipProvider>
        <div className="w-full flex flex-col pr-[24px]">
          <div className="text-gray-400 text-center py-10">暂无数据</div>
        </div>
      </TooltipProvider>
    );
  }

  const itemsToRender = virtualListState.isVirtualized ? virtualListState.visibleItems : data;

  return (
    <TooltipProvider>
      <div className="w-full flex flex-col pr-[24px]">
        <div
          className="relative w-full flex flex-col"
          style={{
            minHeight: virtualListState.isVirtualized ? virtualListState.totalHeight : undefined,
            height: virtualListState.isVirtualized ? virtualListState.totalHeight : 'auto',
          }}
        >
          <div
            className={cn('flex flex-col w-full', !virtualListState.isVirtualized && 'gap-y-6')}
            style={{
              transform: virtualListState.isVirtualized
                ? `translateY(${virtualListState.offsetY}px)`
                : 'none',
            }}
          >
            {itemsToRender.map((item, index) => {
              if (!item) return null;
              const actualIndex = virtualListState.isVirtualized
                ? virtualListState.startIndex + index
                : index;
              const rowWrapClass = virtualListState.isVirtualized
                ? 'h-[171px] shrink-0 flex items-start w-full'
                : 'w-full';
              return (
                <div key={`${item.id}-${actualIndex}`} className={rowWrapClass}>
                  <div
                    className="w-full rounded-[16px] border-[rgba(30,41,59,1)] border-solid border box-border bg-[rgba(2,_6,_23,_1)] hover:bg-[rgba(15,23,42,1)] cursor-pointer transition-colors flex flex-row flex-nowrap justify-start items-start pt-[16px] pr-[12px] pb-[16px] pl-[12px] relative group"
                    onClick={() => navigate(item)}
                  >
                    <div className="w-[54px] h-[54px] rounded-[16px] box-border shadow-md bg-[rgba(15,23,42,1)] flex justify-center items-center flex-shrink-0">
                      {item.icon_url ? (
                        <img
                          src={item.icon_url}
                          alt={item.display_name}
                          className="w-[32px] h-[32px] object-contain"
                        />
                      ) : (
                        <div className="w-[32px] h-[32px] bg-gray-600 rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 flex flex-col justify-start items-start pr-[8px] pl-[8px] ml-[2.38px]">
                      <div className="font-['SF_Pro'] text-[18px] whitespace-nowrap text-[rgba(242,242,242,1)] leading-[normal] font-bold flex-shrink-0">
                        {item.display_name}
                      </div>
                      <div className="flex flex-row flex-nowrap justify-start items-center mt-[8px] gap-x-2">
                        <div className="h-[18px] px-2 rounded-[2px] border-[rgba(110,41,246,0.5)] border-solid border-[0.50px] box-border bg-[rgba(110,_41,_246,_0.2)] flex justify-center items-center">
                          <div className="font-['SF_Pro'] text-[10px] whitespace-nowrap text-[rgba(230,217,255,1)] leading-[normal] font-[590]">
                            {item.category}
                            {item.sub_category && (
                              <>
                                <span className="opacity-40"> | </span>
                                {item.sub_category}
                              </>
                            )}
                          </div>
                        </div>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div
                              className="w-[18px] h-[18px] rounded-[2px] border-[rgba(51,65,85,1)] border-solid border-[0.50px] box-border bg-[rgba(30,_41,_59,_1)] flex flex-row flex-nowrap justify-center items-center cursor-pointer hover:bg-[rgba(51,65,85,1)]"
                              onClick={e => {
                                e.stopPropagation();
                                onShowPricing(item);
                              }}
                            >
                              <JapaneseYen size={10} color="rgba(241,245,249,1)" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent className="bg-[rgba(15,23,42,1)] border-[rgba(30,41,59,1)] text-white text-[12px]">
                            查看API价格
                          </TooltipContent>
                        </Tooltip>
                      </div>

                      <div className="mt-[8px] w-full overflow-hidden text-ellipsis font-['PingFang_SC'] text-[14px] text-[rgba(100,116,139,1)] leading-[20px] font-medium flex-shrink-0 line-clamp-2">
                        {item.description}
                      </div>

                      <div className="flex flex-row flex-nowrap justify-start items-start mt-[8px] gap-x-1">
                        {item.new_tag && (
                          <div className="h-[14px] px-2 rounded-[99px] box-border bg-[rgba(2,_246,_247,_1)] flex justify-center items-center">
                            <div className="font-['Inter'] text-[10px] whitespace-nowrap text-[rgba(15,23,42,1)] leading-[normal] font-normal">
                              NEW
                            </div>
                          </div>
                        )}
                        {item.owner === 'Self' && (
                          <div className="h-[14px] px-2 rounded-[99px] box-border bg-[rgba(30,_41,_59,_1)] flex justify-center items-center">
                            <div className="font-['Inter'] text-[10px] whitespace-nowrap text-[rgba(148,163,184,1)] leading-[normal] font-normal">
                              自部署
                            </div>
                          </div>
                        )}
                        {item.owner === 'Third' && (
                          <div className="h-[14px] px-2 rounded-[99px] box-border bg-[rgba(30,_41,_59,_1)] flex justify-center items-center">
                            <div className="font-['Inter'] text-[10px] whitespace-nowrap text-[rgba(148,163,184,1)] leading-[normal] font-normal">
                              第三方
                            </div>
                          </div>
                        )}
                        {item.need_auth === 1 && (
                          <div className="h-[14px] px-2 rounded-[99px] box-border bg-[rgba(30,_41,_59,_1)] flex justify-center items-center">
                            <div className="font-['Inter'] text-[10px] whitespace-nowrap text-[rgba(148,163,184,1)] leading-[normal] font-normal">
                              需要实名认证
                            </div>
                          </div>
                        )}
                        {item.deprecated && (
                          <div className="h-[14px] px-2 rounded-[99px] box-border bg-[rgba(148,23,42,1)] flex justify-center items-center">
                            <div className="font-['Inter'] text-[10px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[normal] font-normal">
                              已废弃
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {loadingMore && (
          <div className="flex items-center justify-center py-4 shrink-0">
            <span className="text-[14px] text-[rgba(148,163,184,1)]">加载更多...</span>
          </div>
        )}
        {!hasMore && data.length > 0 && (
          <div className="flex items-center justify-center py-4 text-[14px] text-[rgba(148,163,184,1)] shrink-0">
            已加载全部
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
