'use client';

import React, { useState } from 'react';
import { Tag } from './Tag';

interface TagListProps {
  tagIds: string[];
  onTagClick?: (tagId: string) => void;
  maxVisible?: number; // 最多显示多少个标签，超出部分显示"更多"
  className?: string;
}

export const TagList = ({ tagIds, onTagClick, maxVisible = 6, className }: TagListProps) => {
  const [showAllTags, setShowAllTags] = useState(false);

  if (!tagIds || tagIds.length === 0) {
    return null;
  }

  const visibleTags = showAllTags ? tagIds : tagIds.slice(0, maxVisible);
  const remainingCount = tagIds.length - maxVisible;

  return (
    <div className={`flex-1 flex flex-wrap gap-2 mb-2 ${className || ''}`}>
      {visibleTags.map((tagId: string) => (
        <Tag key={tagId} tagId={tagId} onClick={() => onTagClick?.(tagId)} />
      ))}

      {!showAllTags && remainingCount > 0 && (
        <div
          className="px-2 py-0.5 text-xs bg-[rgb(105,109,118)]/80 text-white rounded cursor-pointer hover:bg-[#5B21B6] hover:scale-105 transition-colors"
          onClick={() => setShowAllTags(true)}
        >
          +{remainingCount}
        </div>
      )}

      {showAllTags &&
        tagIds
          .slice(maxVisible)
          .map((tagId: string) => (
            <Tag key={tagId} tagId={tagId} onClick={() => onTagClick?.(tagId)} />
          ))}
    </div>
  );
};
