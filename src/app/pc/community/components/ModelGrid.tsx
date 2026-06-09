'use client';

import React from 'react';
import { Model } from '../types';
import { useVirtualModelGrid } from '../hooks/useVirtualModelGrid';
import { useSimpleVirtualList } from '../hooks/useSimpleVirtualList';
import ModelItem from './ModelItem';

interface ModelGridProps {
  models: Model[];
  containerRef: React.RefObject<HTMLDivElement | null>;
  selectedModels?: Set<string>;
  showBatch?: boolean;
  onModelSelect?: (model: any, checked: boolean) => void;
  onModelClick?: (modelId: string) => void;
  tagname?: (tagId: string) => string;
  onScrollPositionChange?: () => void;
  initialScrollTop?: number;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void; // 添加滚动事件处理
}

export default function ModelGrid({
  models,
  containerRef,
  selectedModels,
  showBatch,
  onModelSelect,
  onModelClick,
  tagname,
  onScrollPositionChange,
  initialScrollTop = 0,
  // onScroll, // 接收外部滚动处理函数
}: ModelGridProps) {
  // 初始化虚拟网格Hook
  const { gridConfig } = useVirtualModelGrid({
    models,
    containerRef,
    initialScrollTop,
    onScrollPositionChange,
  });

  // 使用简单虚拟列表Hook
  const virtualListState = useSimpleVirtualList({
    items: models,
    containerRef,
    itemHeight: gridConfig.itemHeight + 16, // 包含gap
    cols: gridConfig.gridCols,
    overscan: 2,
  });

  // 合并滚动事件处理
  // const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
  //   // 先处理虚拟化的滚动
  //   virtualListState.handleScroll(e);
  //   // 再处理外部的滚动（翻页检测）
  //   onScroll?.(e);
  // };

  if (models.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-gray-400 mb-4">没有找到相关内容</p>
      </div>
    );
  }

  return (
    <div
      className="relative"
      style={{
        height: virtualListState.isVirtualized ? virtualListState.totalHeight : 'auto',
      }}
    >
      <div
        className="grid gap-4 p-4"
        style={{
          gridTemplateColumns: `repeat(${gridConfig.gridCols}, 1fr)`,
          width: '100%',
          transform: virtualListState.isVirtualized
            ? `translateY(${virtualListState.offsetY}px)`
            : 'none',
        }}
      >
        {(virtualListState.isVirtualized ? virtualListState.visibleItems : models).map(
          (model, index) => {
            if (!model) {
              return null;
            }

            // 如果是虚拟化，需要调整index
            const actualIndex = virtualListState.isVirtualized
              ? virtualListState.startIndex + index
              : index;

            return (
              <ModelItem
                key={`${model.id}-${actualIndex}`}
                model={model}
                gridConfig={gridConfig}
                selectedModels={selectedModels}
                showBatch={showBatch}
                onModelSelect={onModelSelect}
                onModelClick={onModelClick}
                tagname={tagname}
              />
            );
          }
        )}
      </div>
    </div>
  );
}
