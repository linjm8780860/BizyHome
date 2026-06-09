import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { debounce } from '@/utils/utils';

export interface UseVirtualModelGridProps {
  models: any[];
  containerRef: React.RefObject<HTMLDivElement | null>;
  initialScrollTop?: number;
  onScrollPositionChange?: (scrollTop: number) => void;
}

export interface VirtualGridConfig {
  gridCols: number;
  itemWidth: number;
  itemHeight: number;
  gap: number;
}

export function useVirtualModelGrid({
  models,
  containerRef,
  // onScrollPositionChange,
}: UseVirtualModelGridProps) {
  // 简化状态：只保留必要的配置
  const [imageWidth, setImageWidth] = useState(300);
  const [gridCols, setGridCols] = useState(4);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [layoutReady, setLayoutReady] = useState(false); // 布局是否就绪状态
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  // 使用 ref 存储当前值，避免在 updateLayout 的依赖项中包含状态值
  const gridColsRef = useRef(gridCols);
  const imageWidthRef = useRef(imageWidth);

  useEffect(() => {
    gridColsRef.current = gridCols;
    imageWidthRef.current = imageWidth;
  }, [gridCols, imageWidth]);

  // 计算响应式布局
  const updateLayout = useCallback(() => {
    if (!containerRef.current) {
      return;
    }

    const containerWidth = containerRef.current.clientWidth;
    const padding = 32; // 左右16px padding
    const availableWidth = containerWidth - padding;

    // 如果容器宽度为0，跳过布局计算，等待后续的延迟计算
    if (containerWidth === 0) {
      return; // 直接返回，等待后续的延迟计算
    }

    // 计算列数
    let newCols: number;
    if (availableWidth < 480) {
      newCols = 1;
    } else if (availableWidth < 640) {
      newCols = 2;
    } else if (availableWidth < 900) {
      newCols = 3;
    } else if (availableWidth < 1180) {
      newCols = 4;
    } else if (availableWidth < 1560) {
      newCols = 5;
    } else {
      newCols = 6;
    }

    // 计算每列宽度
    const gapTotal = (newCols - 1) * 16;
    const newImageWidth = Math.floor((availableWidth - gapTotal) / newCols);

    // 只有真正变化时才更新状态
    if (containerWidth > 0) {
      const currentCols = gridColsRef.current;
      const currentImageWidth = imageWidthRef.current;

      if (newCols !== currentCols || Math.abs(newImageWidth - currentImageWidth) > 1) {
        setGridCols(newCols);
        setImageWidth(newImageWidth);
      }

      // 迟设置 layoutReady，给 DOM 计算 columns 留出一点缓冲时间,同时避开侧栏动画的剧烈变动期
      setTimeout(() => {
        setLayoutReady(true);
      }, 150);
    }

    setContainerSize({
      width: containerWidth,
      height: containerRef.current.clientHeight || 0,
    });
  }, [containerRef]);

  // 防抖更新
  const debouncedUpdateLayout = useMemo(() => debounce(updateLayout, 100), [updateLayout]);

  // ResizeObserver监听
  useEffect(() => {
    if (!containerRef.current) return;

    updateLayout();

    // 针对页面刚挂载时的多次抖动进行补丁计算
    const timers = [setTimeout(updateLayout, 100), setTimeout(updateLayout, 400)];

    // ResizeObserver
    resizeObserverRef.current = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.target === containerRef.current) {
          if (entry.contentRect.width > 0) {
            debouncedUpdateLayout();
          }
          break;
        }
      }
    });

    resizeObserverRef.current.observe(containerRef.current);

    const handleWindowResize = () => debouncedUpdateLayout();

    window.addEventListener('resize', handleWindowResize);
    return () => {
      timers.forEach(timer => clearTimeout(timer));
      if (resizeObserverRef.current) resizeObserverRef.current.disconnect();
      window.removeEventListener('resize', handleWindowResize);
    };
  }, [containerRef, updateLayout, debouncedUpdateLayout]);

  // 监听数据加载完成，不在这里直接设置 layoutReady，而是触发重新计算
  useEffect(() => {
    if (models.length > 0 && containerRef.current) {
      updateLayout();
    }
    // containerRef 是稳定的 ref，不需要作为依赖项
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [models.length, updateLayout]);

  // 只有在数据完全清空时才重置就绪状态
  useEffect(() => {
    if (models.length === 0) {
      setLayoutReady(false);
    }
  }, [models.length]);

  // 计算item高度（基于图片3:4比例）
  const itemHeight = useMemo(() => {
    const imageHeight = Math.floor(imageWidth * 1.3333); // 3:4比例 (4/3 = 1.3333)
    const textHeight = gridCols <= 2 ? 80 : gridCols <= 4 ? 70 : 65;
    return imageHeight + textHeight;
  }, [imageWidth, gridCols]);

  // 返回简化的配置，兼容原有接口
  const gridConfig = useMemo(
    () => ({
      gridCols,
      itemWidth: imageWidth,
      itemHeight,
      gap: 16,
    }),
    [gridCols, imageWidth, itemHeight]
  );

  // 虚拟配置（为了兼容）
  const virtualConfig = useMemo(() => {
    const totalRows = Math.ceil(models.length / gridCols);
    const totalHeight = totalRows * (itemHeight + 16) - 16;

    return {
      totalHeight,
      rowHeight: itemHeight + 16,
      itemsPerRow: gridCols,
      totalRows,
    };
  }, [models.length, gridCols, itemHeight]);

  return {
    gridConfig,
    virtualConfig,
    containerSize,
    layoutReady, // 布局是否就绪状态
    // 额外返回原始状态，以防需要
    imageWidth,
    gridCols,
  };
}
