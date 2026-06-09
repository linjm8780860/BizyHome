import { useCallback, useMemo } from 'react';
import { debounce } from '@/utils/utils';

interface UseInfiniteScrollProps {
  currentPage: number;
  hasMore: boolean;
  loading: boolean;
  pageLoading: boolean;
  modelsLength: number;
  isComponentMounted: React.MutableRefObject<boolean>;
  loadingRef: React.MutableRefObject<boolean>;
  lastLoadedPageRef: React.MutableRefObject<number>;
  onLoadMore: (nextPage: number) => void;
  onSaveState: () => void;
}

export function useInfiniteScroll({
  currentPage,
  hasMore,
  loading,
  pageLoading,
  modelsLength,
  isComponentMounted,
  loadingRef,
  lastLoadedPageRef,
  onLoadMore,
  onSaveState,
}: UseInfiniteScrollProps) {
  // 防抖处理的保存状态函数
  const debouncedSaveState = useMemo(() => debounce(onSaveState, 200), [onSaveState]);

  // 处理滚动事件
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      // 无限滚动检测
      const target = e.currentTarget;
      const isNearBottom = target.scrollTop + target.clientHeight >= target.scrollHeight - 100;

      if (
        isNearBottom &&
        !loadingRef.current &&
        !loading &&
        !pageLoading &&
        hasMore &&
        isComponentMounted.current &&
        modelsLength > 0 &&
        // 确保不会重复加载同一页
        lastLoadedPageRef.current === currentPage
      ) {
        const nextPage = currentPage + 1;

        // 防止重复请求
        if (lastLoadedPageRef.current === currentPage) {
          loadingRef.current = true;
          onLoadMore(nextPage);
        } else {
        }
      }

      // 保存滚动位置
      debouncedSaveState();
    },
    [
      currentPage,
      hasMore,
      loading,
      pageLoading,
      modelsLength,
      isComponentMounted,
      loadingRef,
      lastLoadedPageRef,
      onLoadMore,
      debouncedSaveState,
    ]
  );

  return {
    handleScroll,
  };
}
