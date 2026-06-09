'use client';

import { useState, useEffect, useCallback } from 'react';

interface UsePerformanceOptimizationProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  itemsCount: number;
  itemHeight: number;
  enableVirtualization?: boolean;
}

interface PerformanceConfig {
  enableLazyLoading: boolean;
  maxVisibleItems: number;
  shouldOptimize: boolean;
}

/**
 * 性能优化Hook - 提供渐进式性能优化
 */
export const usePerformanceOptimization = ({
  containerRef,
  itemsCount,
  itemHeight,
  enableVirtualization = false,
}: UsePerformanceOptimizationProps): PerformanceConfig => {
  const [config, setConfig] = useState<PerformanceConfig>({
    enableLazyLoading: false,
    maxVisibleItems: itemsCount,
    shouldOptimize: false,
  });

  // 性能阈值配置 - 调整为更温和的阈值
  const PERFORMANCE_THRESHOLDS = {
    ENABLE_LAZY_LOADING: 100, // 超过100个项目启用懒加载
    ENABLE_VIRTUALIZATION: 300, // 超过300个项目启用虚拟化
    MAX_DOM_NODES: 500, // 最大DOM节点数
  };

  // 检查是否需要性能优化
  const checkPerformanceNeed = useCallback(() => {
    const shouldOptimize = itemsCount > PERFORMANCE_THRESHOLDS.ENABLE_LAZY_LOADING;
    const enableLazyLoading = itemsCount > PERFORMANCE_THRESHOLDS.ENABLE_LAZY_LOADING;

    let maxVisibleItems = itemsCount;

    // 如果启用虚拟化，计算最大可见项目数
    if (enableVirtualization && itemsCount > PERFORMANCE_THRESHOLDS.ENABLE_VIRTUALIZATION) {
      const containerHeight = containerRef.current?.clientHeight || 600;
      const visibleRows = Math.ceil(containerHeight / itemHeight);
      const overscanRows = 2; // 额外渲染2行
      maxVisibleItems = Math.min(
        (visibleRows + overscanRows) * 4, // 假设4列布局
        PERFORMANCE_THRESHOLDS.MAX_DOM_NODES
      );
    }

    setConfig({
      enableLazyLoading,
      maxVisibleItems,
      shouldOptimize,
    });

    // 输出性能优化信息
    if (shouldOptimize) {
    }
  }, [itemsCount, itemHeight, enableVirtualization, containerRef]);

  // 监听项目数量变化
  useEffect(() => {
    checkPerformanceNeed();
  }, [checkPerformanceNeed]);

  // 监听容器尺寸变化
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver(() => {
      checkPerformanceNeed();
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [containerRef, checkPerformanceNeed]);

  return config;
};
