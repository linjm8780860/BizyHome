'use client';

import React from 'react';
import { cn } from '@/utils/utils';
import { useTag } from './hook/useTag';

interface TagProps {
  onClick: () => void;
  children?: React.ReactNode;
  className?: string;
  tagId?: string; // 如果提供了 tagId，会自动从 dictData 获取标签名称和样式
}

export const Tag = ({ onClick, children, className, tagId }: TagProps) => {
  const { getTagName, getTagClassName } = useTag();

  // 如果提供了 tagId，使用它来获取标签名称和样式
  const displayText = tagId ? getTagName(tagId) : children;
  const tagClassName = tagId ? getTagClassName(tagId) : undefined;

  return (
    <div
      className={cn(
        'px-2 py-0.5 text-xs rounded cursor-pointer hover:scale-105 transition-colors text-[#F9FAFB] bg-[#c60003] hover:bg-[#c60003]',
        tagClassName,
        className
      )}
      onClick={onClick}
    >
      {displayText}
    </div>
  );
};
