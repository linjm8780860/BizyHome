import { useState, useCallback, useMemo } from 'react';

interface UseVirtualizedListProps {
  items: any[];
  containerHeight: number;
  itemHeight: number;
  cols: number;
  overscan?: number; // 额外渲染的行数
}

interface VirtualizedListConfig {
  startIndex: number;
  endIndex: number;
  visibleItems: any[];
  totalHeight: number;
  offsetY: number;
  handleScroll: (e: React.UIEvent<HTMLDivElement>) => void;
}

export const useVirtualizedList = ({
  items,
  containerHeight,
  itemHeight,
  cols,
  overscan = 2,
}: UseVirtualizedListProps): VirtualizedListConfig => {
  const [scrollTop, setScrollTop] = useState(0);

  // 计算行数
  const totalRows = Math.ceil(items.length / cols);
  const totalHeight = totalRows * itemHeight;

  // 计算可见范围
  const visibleConfig = useMemo(() => {
    const startRow = Math.floor(scrollTop / itemHeight);
    const endRow = Math.min(totalRows - 1, Math.ceil((scrollTop + containerHeight) / itemHeight));

    // 添加overscan
    const startRowWithOverscan = Math.max(0, startRow - overscan);
    const endRowWithOverscan = Math.min(totalRows - 1, endRow + overscan);

    const startIndex = startRowWithOverscan * cols;
    const endIndex = Math.min(items.length - 1, (endRowWithOverscan + 1) * cols - 1);

    const visibleItems = items.slice(startIndex, endIndex + 1);
    const offsetY = startRowWithOverscan * itemHeight;

    return {
      startIndex,
      endIndex,
      visibleItems,
      totalHeight,
      offsetY,
    };
  }, [
    scrollTop,
    containerHeight,
    itemHeight,
    cols,
    totalRows,
    items.length,
    overscan,
    totalHeight,
  ]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    ...visibleConfig,
    handleScroll,
  };
};
