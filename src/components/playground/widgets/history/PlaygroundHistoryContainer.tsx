import React, { useEffect, useMemo } from 'react';
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import { usePlaygroundHistoryStore } from '../../store/usePlaygroundHistoryStore';
import { useTaskPolling } from '../../hooks/useTaskPolling';
import { useHistoryAccess } from '../../hooks/useHistoryAccess';
import { PlaygroundTaskDetail } from '../../types/api';
import { getOssThumbUrl } from '@/utils/ossCompress';

import { HistoryItem } from './HistoryItem';
import { preloadHistoryPreview } from './previewCache';
import { getTaskOriginalRatio } from '../../utils/mediaInfo';

const HISTORY_PRELOAD_TASK_PADDING = 10;
const HISTORY_INITIAL_PRELOAD_COUNT = 20;

/** 返回任务用于缩略图 OSS 的基准比例。
 *  对于 auto 任务，返回 '1:1' 作为默认占位 —— 实际每张输出的正确比例
 *  已由数据层预计算存入 ratioCache，渲染组件会从缓存直接读取。 */
const getTaskRatio = (task: PlaygroundTaskDetail): string => {
  const ratio = getTaskOriginalRatio(task);
  // auto 比例时每张输出各有不同尺寸，无法用单一值生成缩略图 URL，回退到 1:1
  return ratio === 'auto' ? '1:1' : ratio;
};

const getTaskPreviewUrls = (
  task: PlaygroundTaskDetail,
  ratioCache: Map<string, string>
): string[] => {
  if (!task.outputs?.length) return [];

  const baseRatio = getTaskRatio(task);
  const isAuto = getTaskOriginalRatio(task) === 'auto';

  return task.outputs
    .map(output => output.object_key)
    .filter((url): url is string => !!url)
    .map((url, idx) => {
      // auto 任务从 ratioCache 取每张输出的实际比例，缓存未命中则回退到 1:1
      const outputId = task.outputs?.[idx]?.id;
      const ratio =
        isAuto && outputId ? ratioCache.get(`${task.id}:${outputId}`) || '1:1' : baseRatio;
      return getOssThumbUrl(url, ratio);
    });
};

const preloadTaskWindow = (
  tasks: PlaygroundTaskDetail[],
  firstItemIndex: number,
  startIndex: number,
  endIndex: number,
  ratioCache: Map<string, string>
) => {
  if (tasks.length === 0) return;

  const start = Math.max(0, startIndex - firstItemIndex - HISTORY_PRELOAD_TASK_PADDING);
  const end = Math.min(tasks.length - 1, endIndex - firstItemIndex + HISTORY_PRELOAD_TASK_PADDING);

  for (let i = start; i <= end; i++) {
    getTaskPreviewUrls(tasks[i], ratioCache).forEach(preloadHistoryPreview);
  }
};

const VirtuosoFooter = React.forwardRef<
  HTMLDivElement,
  { context?: { isFetchingNextPage: boolean; hasMore: boolean; tasksLength: number } }
>((_, ref) => {
  // 底部留黑高度由原来的 h-44 改为 h-[360px]，为了彻底避开底部 Compact Shell 的高度（约 294px) 并保留余地，
  return <div ref={ref} className="h-[260px] w-full" />;
});
VirtuosoFooter.displayName = 'VirtuosoFooter';

const VirtuosoHeader = React.forwardRef<
  HTMLDivElement,
  { context?: { isFetchingNextPage: boolean; hasMore: boolean; tasksLength: number } }
>(({ context }, ref) => {
  if (!context) return <div ref={ref} className="h-[52px] w-full" />;
  const { isFetchingNextPage, hasMore, tasksLength } = context;

  // 固定高度以避免 Header 在显示/隐藏 loading 时引起 Virtuoso 滚动跳变闪烁
  if (isFetchingNextPage) {
    return (
      <div
        ref={ref}
        className="h-[52px] w-full flex justify-center items-center text-sm text-muted-foreground gap-2"
      >
        <span className="animate-spin w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full" />
        加载更早记录...
      </div>
    );
  }
  if (!hasMore && tasksLength > 0) {
    return (
      <div
        ref={ref}
        className="h-[52px] w-full flex justify-center items-center text-xs text-muted-foreground opacity-50"
      >
        --- 最早的记录 ---
      </div>
    );
  }
  // 兜底补齐一样的占位高度，确保 DOM 高度恒定
  return <div ref={ref} className="h-[52px] w-full" />;
});
VirtuosoHeader.displayName = 'VirtuosoHeader';

export const PlaygroundHistoryContainer = ({
  scrollParent,
}: {
  scrollParent?: HTMLElement | null;
}) => {
  // 隔离 Store 的调用，解耦获取
  const tasks = usePlaygroundHistoryStore(state => state.tasks);
  const isLoading = usePlaygroundHistoryStore(state => state.isLoading);
  const isFiltering = usePlaygroundHistoryStore(state => state.isFiltering);
  const hasMore = usePlaygroundHistoryStore(state => state.hasMore);
  const isFetchingNextPage = usePlaygroundHistoryStore(state => state.isFetchingNextPage);
  const firstItemIndex = usePlaygroundHistoryStore(state => state.firstItemIndex);
  const ratioCache = usePlaygroundHistoryStore(state => state.ratioCache);
  const ratioCacheVersion = usePlaygroundHistoryStore(state => state.ratioCacheVersion);

  const filterStartTime = usePlaygroundHistoryStore(state => state.filterStartTime);
  const filterEndTime = usePlaygroundHistoryStore(state => state.filterEndTime);
  const filterMediaType = usePlaygroundHistoryStore(state => state.filterMediaType);
  const hasActiveFilters =
    filterStartTime !== undefined || filterEndTime !== undefined || filterMediaType !== undefined;

  const fetchInitialHistory = usePlaygroundHistoryStore(state => state.fetchInitialHistory);
  const fetchNextPage = usePlaygroundHistoryStore(state => state.fetchNextPage);
  const resolveGuestState = usePlaygroundHistoryStore(state => state.resolveGuestState);
  const { authResolved, canRequestHistory } = useHistoryAccess();

  const initialTopMostItemIndex = useMemo(() => {
    return tasks.length > 0 ? firstItemIndex + tasks.length - 1 : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks.length === 0]);

  // 初始化钩子：游客直接进入空态，登录后再拉取历史
  useEffect(() => {
    if (!authResolved) return;

    if (!canRequestHistory) {
      resolveGuestState();
      return;
    }

    fetchInitialHistory({ source: 'bootstrap' });
  }, [authResolved, canRequestHistory, fetchInitialHistory, resolveGuestState]);

  useEffect(() => {
    if (tasks.length === 0) return;

    const start = Math.max(0, tasks.length - HISTORY_INITIAL_PRELOAD_COUNT);
    for (let i = start; i < tasks.length; i++) {
      getTaskPreviewUrls(tasks[i], ratioCache).forEach(preloadHistoryPreview);
    }
  }, [tasks, ratioCache, ratioCacheVersion]);

  const virtuosoRef = React.useRef<VirtuosoHandle>(null);
  const wasFilteringRef = React.useRef(false);
  const [isListScrolling, setIsListScrolling] = React.useState(false);

  const latestTaskId = tasks.length > 0 ? tasks[tasks.length - 1].id : null;
  const prevLatestTaskIdRef = React.useRef(latestTaskId);
  const prevTasksLengthRef = React.useRef(tasks.length);
  const latestTaskStatus = tasks.length > 0 ? tasks[tasks.length - 1].status : null;
  const prevLatestTaskStatusRef = React.useRef(latestTaskStatus);

  const scheduleScrollToLatest = React.useCallback(
    (mode: 'init' | 'update' = 'update') => {
      if (tasks.length === 0) return () => {};

      const run = () => {
        if (tasks.length === 0) return;

        virtuosoRef.current?.scrollToIndex({
          index: tasks.length - 1,
          align: 'end',
          behavior: 'auto',
        });

        if (scrollParent) {
          scrollParent.scrollTo({
            top: scrollParent.scrollHeight + 1000,
            behavior: 'auto',
          });
        }
      };

      const timeouts: number[] = [];
      const registerTimeout = (delay: number) => {
        timeouts.push(window.setTimeout(run, delay));
      };

      if (mode === 'init') {
        registerTimeout(160);
        registerTimeout(320);
      } else {
        // 更新模式下仅使用 rAF 和极短延迟，移除长延迟的连续触发以防止视觉闪烁
        requestAnimationFrame(run);
        registerTimeout(80);
      }

      return () => {
        timeouts.forEach(window.clearTimeout);
      };
    },
    [scrollParent, tasks.length]
  );

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    if (isFiltering) {
      wasFilteringRef.current = true;
      return;
    }

    if (wasFilteringRef.current) {
      if (tasks.length > 0) {
        cleanup = scheduleScrollToLatest('update');
      }

      wasFilteringRef.current = false;
      prevLatestTaskIdRef.current = latestTaskId;
      prevTasksLengthRef.current = tasks.length;
      prevLatestTaskStatusRef.current = latestTaskStatus;
      return cleanup;
    }

    // 触发到底部的条件：
    // 1. 本次列表加载完毕且有数据 (初次加载) -> 瞬间对齐
    // 2. 尾部任务 ID 发生变化（提交新任务） -> 若不在底部时平滑滚动到底部（若在底部由 Virtuoso followOutput 自行接管）
    const isInit = !isLoading && prevTasksLengthRef.current === 0 && tasks.length > 0;
    const isNewTaskAdded =
      latestTaskId &&
      latestTaskId !== prevLatestTaskIdRef.current &&
      tasks.length > prevTasksLengthRef.current;

    if (isInit) {
      cleanup = scheduleScrollToLatest('init');
    } else if (isNewTaskAdded) {
      // 无论是底部还是中间，新任务产生时都统一平滑滚动到底部（延迟一帧保证 DOM/Footer 高度已确立）
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('playground-scroll-to-bottom', { detail: { behavior: 'smooth' } })
        );
      });
    }

    prevLatestTaskIdRef.current = latestTaskId;
    prevTasksLengthRef.current = tasks.length;
    return cleanup;
  }, [isFiltering, isLoading, latestTaskId, scheduleScrollToLatest, tasks.length]);

  // 挂载轮询侦听器。它并不会阻塞页面渲染，仅仅在背后偷偷查状态
  useTaskPolling();

  // 我们渲染 Virtuoso 时完全依靠其 native 特性（initialTopMostItemIndex 和 alignToBottom）
  // 来实现底部对齐，移除所有手动的 JS 滚动力逻辑，彻底消除进入页面时的跳跃闪烁。

  // 首次加载且无记录时隐藏列表，由外部统一接管全局 Loading 屏，防止 Virtuoso 提前初始化在顶部错位
  if (isLoading && tasks.length === 0) {
    return null;
  }

  // 空状态判定：加载完毕且毫无数据，由外层 PlaygroundPage 根据此状态接管全局空状态 UI
  // 如果是因为过滤导致的无数据，这里显示无结果的提示
  if (!isLoading && tasks.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className="w-full flex-1 flex flex-col items-center justify-center pt-32 pb-40">
          <p className="text-slate-500 text-sm">无符合条件的生成记录</p>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* 虚拟滚动：使用 react-virtuoso 承受极长列表。
          此处的 "windowScroll" 将滚动权交给父组件容器或整个文档视口，
          如果是局部滚动结构，可以改用 useWindowScroll={false} 配合定高容器 
      */}
      <Virtuoso
        ref={virtuosoRef}
        key="history-list"
        customScrollParent={scrollParent || undefined}
        firstItemIndex={firstItemIndex}
        data={tasks}
        computeItemKey={(index, task) => task.id}
        followOutput={isAtBottom => (isAtBottom ? 'smooth' : false)}
        initialTopMostItemIndex={initialTopMostItemIndex}
        increaseViewportBy={{ top: 1200, bottom: 400 }}
        isScrolling={setIsListScrolling}
        rangeChanged={range => {
          preloadTaskWindow(tasks, firstItemIndex, range.startIndex, range.endIndex, ratioCache);
        }}
        startReached={() => {
          // 聊天框模式：向上滚动到顶部（更早的记录）时触发加载
          if (hasMore && !isFetchingNextPage && !isFiltering) {
            fetchNextPage();
          }
        }}
        overscan={300} // 多渲染视口上下 300px，防止快刷白屏
        itemContent={(index, task) => {
          // 这里将来使用 <HistoryItem key={task.id} task={task} />
          return (
            <div className="w-full flex justify-center pb-2">
              <div className="w-full max-w-[66rem]">
                <HistoryItem task={task} isListScrolling={isListScrolling} />
              </div>
            </div>
          );
        }}
        context={{ isFetchingNextPage, hasMore, tasksLength: tasks.length }}
        components={{
          Header: VirtuosoHeader,
          Footer: VirtuosoFooter,
        }}
      />
    </div>
  );
};
