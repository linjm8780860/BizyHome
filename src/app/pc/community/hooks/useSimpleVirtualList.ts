import { throttleTrailing } from '@/utils/utils';
import { useState, useEffect, useCallback, useMemo } from 'react';

interface UseSimpleVirtualListProps {
  items: any[];
  containerRef: React.RefObject<HTMLDivElement | null>;
  itemHeight: number;
  cols: number;
  overscan?: number;
  initialScrollTop?: number;
  /** 虚拟列表内部滚动节流（ms），默认 100；长列表可改小以更跟手 */
  scrollThrottleMs?: number;
}

interface VirtualListState {
  startIndex: number;
  endIndex: number;
  visibleItems: any[];
  totalHeight: number;
  offsetY: number;
  isVirtualized: boolean;
  handleScroll: (e: React.UIEvent<HTMLDivElement>) => void;
}

/**
 * 简单的虚拟列表Hook - 基于经验教训的简单可靠实现
 */
export const useSimpleVirtualList = ({
  items,
  containerRef,
  itemHeight,
  cols,
  overscan = 3,
  initialScrollTop = 0,
  scrollThrottleMs = 100,
}: UseSimpleVirtualListProps): VirtualListState => {
  const [scrollTop, setScrollTop] = useState(initialScrollTop);
  const [containerHeight, setContainerHeight] = useState(600);

  // 当外部初始滚动位置变化时（例如页面切换从缓存重新加载），同步内部状态
  useEffect(() => {
    if (initialScrollTop !== undefined && initialScrollTop !== scrollTop) {
      setScrollTop(initialScrollTop);
    }
  }, [initialScrollTop]);

  // 性能阈值 - 降低阈值以便测试虚拟化功能
  const VIRTUALIZATION_THRESHOLD = 20; // 从100降低到20以便测试
  const isVirtualized = items.length > VIRTUALIZATION_THRESHOLD;

  // 监听容器高度变化
  useEffect(() => {
    if (!containerRef.current) return;

    const updateHeight = () => {
      if (containerRef.current) {
        const newHeight = containerRef.current.clientHeight;
        setContainerHeight(newHeight);
      }
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(containerRef.current);

    return () => resizeObserver.disconnect();
  }, [containerRef]);

  // 计算虚拟化参数
  const virtualState = useMemo(() => {
    if (!isVirtualized) {
      // 不需要虚拟化，返回所有项目
      return {
        startIndex: 0,
        endIndex: items.length - 1,
        visibleItems: items,
        totalHeight: Math.ceil(items.length / cols) * itemHeight,
        offsetY: 0,
        isVirtualized: false,
      };
    }

    const rowHeight = itemHeight;
    const totalRows = Math.ceil(items.length / cols);
    const totalHeight = totalRows * rowHeight;

    const startRow = Math.floor(scrollTop / rowHeight);
    const endRow = Math.min(totalRows - 1, Math.ceil((scrollTop + containerHeight) / rowHeight));

    // 添加overscan
    const startRowWithOverscan = Math.max(0, startRow - overscan);
    const endRowWithOverscan = Math.min(totalRows - 1, endRow + overscan);

    const startIndex = startRowWithOverscan * cols;
    const endIndex = Math.min(items.length - 1, (endRowWithOverscan + 1) * cols - 1);

    const visibleItems = items.slice(startIndex, endIndex + 1);
    const offsetY = startRowWithOverscan * rowHeight;

    return {
      startIndex,
      endIndex,
      visibleItems,
      totalHeight,
      offsetY,
      isVirtualized: true,
    };
  }, [items, cols, itemHeight, scrollTop, containerHeight, isVirtualized, overscan]);

  // 处理滚动事件
  const handleScroll = useCallback(
    throttleTrailing((e: React.UIEvent<HTMLDivElement>) => {
      const newScrollTop = e.currentTarget.scrollTop;
      setScrollTop(newScrollTop);
    }, scrollThrottleMs),
    [scrollThrottleMs]
  );

  return {
    ...virtualState,
    handleScroll,
  };
};
