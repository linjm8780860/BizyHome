import { useMemo, useRef } from 'react';
import { createIntervalTree } from './interval-tree';

interface MasonryConfig {
  containerWidth: number;
  columns: number;
  gap: number;
}

interface ItemBase {
  id: string | number;
  width: number;
  height: number;
}

interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function useMasonry<T extends ItemBase>(
  items: T[],
  config: MasonryConfig,
  resetKey?: string
) {
  const { containerWidth, columns, gap } = config;

  // 使用 Ref 存储布局状态，以便支持增量更新
  const layoutState = useRef({
    positions: new Map<string | number, LayoutRect>(),
    columnHeights: new Array(columns).fill(0),
    intervalTree: createIntervalTree(),
    lastItemCount: 0,
    configKey: '',
    firstItemId: undefined as string | number | undefined,
  });

  // 当容器宽度、列数、间距改变，或者 items 长度变小，或者第一个 item 变化（说明是新搜索）时，重置所有布局
  const currentConfigKey = `${containerWidth}-${columns}-${gap}-${resetKey ?? ''}`;
  const firstItemId = items[0]?.id;

  if (
    layoutState.current.configKey !== currentConfigKey ||
    items.length < layoutState.current.lastItemCount ||
    (items.length > 0 &&
      layoutState.current.lastItemCount > 0 &&
      layoutState.current.firstItemId !== firstItemId)
  ) {
    layoutState.current = {
      positions: new Map<string | number, LayoutRect>(),
      columnHeights: new Array(columns).fill(0),
      intervalTree: createIntervalTree(),
      lastItemCount: 0,
      configKey: currentConfigKey,
      firstItemId: firstItemId,
    };
  }

  // 计算布局结果
  const layout = useMemo(() => {
    if (containerWidth <= 0) {
      return {
        positions: layoutState.current.positions,
        totalHeight: 0,
        intervalTree: layoutState.current.intervalTree,
      };
    }

    const { positions, columnHeights, intervalTree, lastItemCount } = layoutState.current;
    const columnWidth = (containerWidth - (columns - 1) * gap) / columns;

    // 增量计算：仅计算新加入的 items
    for (let i = lastItemCount; i < items.length; i++) {
      const item = items[i];

      // 如果已经计算过（比如由于某些原因重复进入），跳过
      if (positions.has(item.id)) continue;

      // 找到当前高度最低的列
      let shortestColumnIndex = 0;
      let minHeight = columnHeights[0];

      for (let j = 1; j < columns; j++) {
        if (columnHeights[j] < minHeight) {
          minHeight = columnHeights[j];
          shortestColumnIndex = j;
        }
      }

      // 计算 Item 高度，保持原比例
      const itemHeight = (item.height / item.width) * columnWidth;

      const x = shortestColumnIndex * (columnWidth + gap);
      const y = columnHeights[shortestColumnIndex];

      const rect = {
        x,
        y,
        width: columnWidth,
        height: itemHeight,
      };

      positions.set(item.id, rect);
      intervalTree.insert(y, y + itemHeight, i); // 这里 insert 索引，方便后续 search

      // 更新该列高度
      columnHeights[shortestColumnIndex] += itemHeight + gap;
    }

    layoutState.current.lastItemCount = items.length;

    return {
      positions,
      totalHeight: Math.max(...columnHeights),
      intervalTree,
      lastItemCount: layoutState.current.lastItemCount,
      columnWidth,
    };
  }, [items, containerWidth, columns, gap]);

  return layout;
}
