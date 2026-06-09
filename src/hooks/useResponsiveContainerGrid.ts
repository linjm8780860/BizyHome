import { useCallback, useEffect, useRef, useState } from 'react';

/** 与 mbvlis / 首页开源区块一致的容器内边距扣减（左右留白） */
export const RESPONSIVE_GRID_CONTENT_PADDING = 32;

export interface GetResponsiveGridColumnCountOptions {
  /** 与 mbvlis `type === 'mcps'` 一致：≥1280 档位列数封顶为 4 */
  capWideColumnsAtFour?: boolean;
}

/**
 * 根据可用宽度计算响应式列数（与 mbvlis、OpenSourceEcosystem 原逻辑一致）
 */
export function getResponsiveGridColumnCount(
  availableWidth: number,
  options?: GetResponsiveGridColumnCountOptions
): number {
  const w = availableWidth;
  let newCols: number;
  if (w < 480) {
    newCols = 1;
  } else if (w < 640) {
    newCols = 1;
  } else if (w < 768) {
    newCols = 2;
  } else if (w < 1024) {
    newCols = 3;
  } else if (w < 1280) {
    newCols = 4;
  } else if (w < 1600) {
    newCols = 5;
    if (options?.capWideColumnsAtFour) newCols = 4;
  } else {
    newCols = 6;
    if (options?.capWideColumnsAtFour) newCols = 4;
  }
  return newCols;
}

/**
 * 网格单项宽度（与 mbvlis 中图片宽度计算一致）
 */
export function getResponsiveGridItemWidth(
  availableWidth: number,
  columnCount: number,
  gapPx: number
): number {
  if (columnCount <= 0) return 0;
  const gapTotal = (columnCount - 1) * gapPx;
  return Math.floor((availableWidth - gapTotal) / columnCount);
}

export interface UseResponsiveContainerGridOptions {
  padding?: number;
  capWideColumnsAtFour?: boolean;
  /** 传入时同步计算每项宽度（如 mbvlis 的 gap-4 → 16） */
  gapPx?: number;
}

/**
 * 监听容器宽度，计算响应式列数；可选按 gap 计算子项宽度（ResizeObserver）
 */
export function useResponsiveContainerGrid(options: UseResponsiveContainerGridOptions = {}) {
  const {
    padding = RESPONSIVE_GRID_CONTENT_PADDING,
    capWideColumnsAtFour = false,
    gapPx,
  } = options;

  const containerRef = useRef<HTMLDivElement>(null);
  const [gridCols, setGridCols] = useState(4);
  const [itemWidth, setItemWidth] = useState(300);
  const [layoutReady, setLayoutReady] = useState(false);

  const gridColsRef = useRef(gridCols);
  const itemWidthRef = useRef(itemWidth);

  useEffect(() => {
    gridColsRef.current = gridCols;
    itemWidthRef.current = itemWidth;
  }, [gridCols, itemWidth]);

  const updateLayout = useCallback(() => {
    const el = containerRef.current;
    if (!el || el.clientWidth === 0) return;

    const availableWidth = el.clientWidth - padding;
    const newCols = getResponsiveGridColumnCount(availableWidth, { capWideColumnsAtFour });

    if (gapPx !== undefined) {
      const newItemWidth = getResponsiveGridItemWidth(availableWidth, newCols, gapPx);
      if (newCols !== gridColsRef.current || Math.abs(newItemWidth - itemWidthRef.current) > 0) {
        setGridCols(newCols);
        setItemWidth(newItemWidth);
      }
    } else if (newCols !== gridColsRef.current) {
      setGridCols(newCols);
    }
    setLayoutReady(true);
  }, [padding, capWideColumnsAtFour, gapPx]);

  useEffect(() => {
    updateLayout();
    const resizeObserver = new ResizeObserver(() => {
      updateLayout();
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    return () => {
      resizeObserver.disconnect();
    };
  }, [updateLayout]);

  return {
    containerRef,
    gridCols,
    /** 仅当传入 `gapPx` 时会在布局计算中更新，否则保持初始值且可忽略 */
    itemWidth,
    layoutReady,
  };
}
