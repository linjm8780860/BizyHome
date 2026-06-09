import React from 'react';
//专门用于存放返回 React 组件的工具函数

/**
 * 高亮文本中的数字
 * @param text - 需要处理的文本
 * @param color - 数字的颜色（默认为 #08f6f7）
 * @returns JSX 元素数组
 */
export function highlightNumbers(text: string, color: string = '#08f6f7'): React.ReactNode {
  const parts = text.split(/(\d+)/);
  return parts.map((part, index) => {
    if (/^\d+$/.test(part)) {
      return (
        <span key={index} style={{ color }}>
          {part}
        </span>
      );
    }
    return part;
  });
}
