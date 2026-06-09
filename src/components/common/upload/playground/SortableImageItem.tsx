'use client';

import { X } from 'lucide-react';
import SmartImage from '@/components/common/SmartImage';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableImageItemProps {
  id: string;
  image: string;
  index: number;
  isDragMode: boolean;
  isDragging: boolean;
  style: React.CSSProperties;
  hoveredIndex: number | null;
  uploadingIndexes: Set<number>;
  disabled: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onDelete: (e: React.MouseEvent) => void;
}

const SortableImageItem = ({
  id,
  image,
  index,
  isDragMode,
  isDragging: _isDraggingProp,
  style,
  hoveredIndex,
  uploadingIndexes,
  disabled,
  onMouseEnter,
  onMouseLeave,
  onDelete,
}: SortableImageItemProps) => {
  void _isDraggingProp;
  const { attributes, listeners, setNodeRef, transform } = useSortable({
    id,
    disabled: !image,
  });

  const dragTransform = CSS.Transform.toString(transform);
  const originalTransform = style.transform as string;
  const isCurrentlyDragging = _isDraggingProp;

  let finalTransform: string;
  if (dragTransform) {
    const rotationMatch = originalTransform?.match(/rotate\([^)]+\)/);
    const translateYMatch = originalTransform?.match(/translateY\([^)]+\)/);
    const rotation = rotationMatch ? rotationMatch[0] : '';
    const translateY = translateYMatch ? translateYMatch[0] : '';
    const parts = [dragTransform, translateY, rotation].filter(Boolean);
    finalTransform = parts.join(' ');
  } else {
    finalTransform = originalTransform || '';
  }

  const dragStyle = {
    ...style,
    transform: finalTransform,
    transition: isCurrentlyDragging ? 'none' : style.transition,
    cursor: isDragMode && image ? (isCurrentlyDragging ? 'grabbing' : 'grab') : 'default',
    zIndex: isCurrentlyDragging ? 2000 : style.zIndex,
  } as React.CSSProperties;

  return (
    <div
      ref={setNodeRef}
      className="absolute left-0 top-2 transition-all duration-300 ease-out"
      style={dragStyle}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      {...(image ? { ...attributes, ...listeners } : {})}
    >
      <div className="relative w-32 h-32 group">
        <div className="w-full h-full border-2 border-slate-300 rounded-lg overflow-hidden bg-slate-50 shadow-lg">
          {image ? (
            <div className="w-full h-full">
              <SmartImage
                key={image}
                src={image}
                alt={`上传图片`}
                className="w-full h-full object-cover"
                fill
              />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-50">
              <div className="text-slate-400 text-sm">
                {uploadingIndexes.has(index) ? '上传中...' : '上传中...'}
              </div>
            </div>
          )}
        </div>

        {/* 删除按钮 - 仅在该卡被悬停时显示，且不在拖拽模式下 */}
        {hoveredIndex === index && image && !disabled && !isDragMode && (
          <button
            onClick={onDelete}
            className="absolute -right-2 -top-2 w-6 h-6 bg-black/70 hover:bg-black rounded-full flex items-center justify-center text-white transition-all duration-200 z-10"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

export default SortableImageItem;
export type { SortableImageItemProps };
