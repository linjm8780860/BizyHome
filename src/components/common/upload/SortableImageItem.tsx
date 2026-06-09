'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import SmartImage from '@/components/common/SmartImage';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableImageItemProps {
  id: string;
  image: string;
  index: number;
  fileType: 'image' | 'video';
  isDragging: boolean;
  uploadingIndexes: Set<number>;
  disabled: boolean;
  uploadProgress?: number;
  onDelete: (e: React.MouseEvent) => void;
}

const SortableImageItem = ({
  id,
  image,
  index,
  fileType,
  isDragging,
  uploadingIndexes,
  disabled,
  uploadProgress,
  onDelete,
}: SortableImageItemProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id,
    disabled: !image,
  });

  const dragTransform = CSS.Transform.toString(transform);

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const dragStyle = {
    transform: dragTransform,
    transition,
    cursor: image ? (isDragging ? 'grabbing' : 'grab') : 'default',
    zIndex: isDragging ? 2000 : 1,
  } as React.CSSProperties;

  return (
    <div
      ref={setNodeRef}
      className="relative"
      style={dragStyle}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...(image ? { ...attributes, ...listeners } : {})}
    >
      <div className="relative w-32 h-32 group">
        <div className="w-full h-full border-2 border-slate-300 rounded-lg overflow-hidden bg-slate-50 shadow-lg relative">
          {/* Loading 覆盖层  */}
          {uploadingIndexes.has(index) && uploadProgress !== undefined && (
            <div className="absolute left-0 top-0 w-full h-full bg-black/40 z-20 flex flex-col items-center justify-center">
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 relative">
                  {/* 简化的圆形进度条 */}
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* 背景圆 */}
                    <circle cx="50" cy="50" r="40" stroke="#374151" strokeWidth="8" fill="none" />
                    {/* 进度圆 */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#3b82f6"
                      strokeWidth="8"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 40}`}
                      strokeDashoffset={`${2 * Math.PI * 40 * (1 - uploadProgress / 100)}`}
                    />
                    {/* 中心文字 */}
                    <text
                      x="50"
                      y="50"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#ffffff"
                      fontSize="12"
                      fontWeight="bold"
                      transform="rotate(90 50 50)"
                    >
                      {Math.round(uploadProgress)}%
                    </text>
                  </svg>
                </div>
              </div>
            </div>
          )}
          {/* 图片/视频 - 与单文件上传结构一致，使用 absolute 定位 */}
          {image &&
            (fileType === 'video' ? (
              <video
                src={image}
                className="block object-cover w-full h-full rounded-lg absolute left-0 top-0 z-10 bg-black"
                controls={false}
                muted
                playsInline
              />
            ) : (
              <SmartImage
                key={image}
                src={image}
                alt={`上传图片`}
                fill
                className="block object-cover w-full h-full rounded-lg absolute left-0 top-0 z-10 bg-black"
              />
            ))}
        </div>

        {/* 删除按钮 - 仅在该卡被悬停时显示 */}
        {isHovered && image && !disabled && (
          <Trash2
            className="absolute right-1 top-1 z-30 cursor-pointer text-white bg-black/50 rounded p-1"
            size={20}
            onClick={onDelete}
          />
        )}
      </div>
    </div>
  );
};

export default SortableImageItem;
export type { SortableImageItemProps };
