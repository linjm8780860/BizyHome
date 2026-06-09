'use client';

import React, { memo, useState, useRef } from 'react';
import { Creation } from '@/types/creations';
import { cn } from '@/lib/utils';
import {
  MoreHorizontal,
  Download,
  Pencil,
  Trash2,
  Check,
  Play,
  Star,
  ThumbsUp,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { isVideoFile } from '@/utils/fileTypes';
import { getVideoSnapshotUrl } from '@/utils/utils';
import Image from 'next/image';
import multiImageIcon from '@/assets/images/work_square/mutiImageIcon.svg';
import videoIcon from '@/assets/images/work_square/videoIcon.svg';

interface CreationItemProps {
  item: Creation;
  selected?: boolean;
  onSelect?: (checked: boolean) => void;
  onClick?: () => void;
  onDelete?: (e: React.MouseEvent) => void;
  onEdit?: (e: React.MouseEvent) => void;
  onDownload?: (e: React.MouseEvent) => void;
  showBatch?: boolean;
  itemHeight?: number;
  isOwner?: boolean;
}

const CreationItem = memo(
  ({
    item,
    selected,
    onSelect,
    onClick,
    onDelete,
    onEdit,
    onDownload,
    showBatch,
    itemHeight = 320, // Default fallback
    isOwner = false,
  }: CreationItemProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const coverUrl = item.objects?.[0]?.key;
    const coverExt = item.objects?.[0]?.ext;
    const [isHovering, setIsHovering] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    // 判断是否是视频
    const isVideo = coverExt ? isVideoFile(coverExt) : false;
    const isMultiImage = (item.objects?.length || 0) > 1;

    //计算视频封面图的url
    const videoSnapshotUrl = isVideo ? getVideoSnapshotUrl(coverUrl) : '';

    // 处理视频 hover 播放
    React.useEffect(() => {
      if (!isVideo || !videoRef.current) return;

      if (isHovering) {
        videoRef.current.currentTime = 0;
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(error => {
            console.log('Autoplay prevented:', error);
          });
        }
      } else {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
    }, [isHovering, isVideo]);

    if (!coverUrl) return null;

    return (
      <div
        className={cn(
          'group relative bg-slate-900 rounded-lg overflow-hidden cursor-pointer transition-colors duration-200',
          showBatch && selected ? 'ring-2 ring-purple-500' : 'hover:bg-[#3A3A3A]'
        )}
        onClick={onClick}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        style={{ height: itemHeight ? `${itemHeight}px` : 'auto' }}
      >
        <div className="relative w-full h-full">
          {/* Video Element for Hover Play */}
          {isVideo && (
            <video
              ref={videoRef}
              src={coverUrl}
              className={cn(
                'absolute inset-0 w-full h-full object-cover transition-opacity duration-300',
                isHovering ? 'opacity-100' : 'opacity-0'
              )}
              muted
              loop
              playsInline
            />
          )}

          {isVideo ? (
            <img
              src={videoSnapshotUrl || coverUrl}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <img
              src={coverUrl}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}

          {/* Type Icon (Multi-image or Video) */}
          <div className="absolute top-2 left-2 z-20 pointer-events-none">
            {isVideo ? (
              <Image src={videoIcon} alt="Video" width={24} height={24} />
            ) : isMultiImage ? (
              <Image src={multiImageIcon} alt="Multiple Images" width={24} height={24} />
            ) : null}
          </div>

          {/* Private Tag */}
          {!item.public && (
            <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded flex items-center gap-1 text-[10px] text-gray-300 z-10">
              <span>仅自己可见</span>
            </div>
          )}

          {/* 批量选择模式下的勾选框 */}
          {showBatch && (
            <div
              className={cn(
                'absolute inset-0 z-20 flex justify-end p-2',
                selected ? 'bg-black/20' : 'bg-transparent group-hover:bg-black/10'
              )}
              onClick={e => {
                e.stopPropagation();
                onSelect?.(!selected);
              }}
            >
              <div
                className={cn(
                  'w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all',
                  selected
                    ? 'bg-purple-600 border-purple-600'
                    : 'border-white/70 bg-black/30 group-hover:border-white'
                )}
              >
                {selected && <Check className="w-4 h-4 text-white" />}
              </div>
            </div>
          )}

          {/* Hover Menu Button */}
          {!showBatch && isOwner && (
            <div
              className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={e => e.stopPropagation()}
            >
              <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <PopoverTrigger asChild>
                  <Button
                    size="icon"
                    className="w-8 h-8 rounded-lg bg-[#25252566] backdrop-blur-md text-white border-none hover:bg-[#25252599]"
                  >
                    <MoreHorizontal className="w-5 h-5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-30 p-1.5 bg-[#25252566] backdrop-blur-sm border-white/10 rounded-lg shadow-2xl z-[100]"
                  align="end"
                  sideOffset={5}
                >
                  <div className="flex flex-col gap-0.5">
                    <button
                      className="flex items-center gap-2.5 w-full px-2.5 py-2 text-sm text-gray-200 hover:bg-white/10 rounded transition-colors text-left"
                      onClick={e => {
                        e.stopPropagation();
                        onDownload?.(e);
                        setIsMenuOpen(false);
                      }}
                    >
                      <Download className="w-4 h-4" />
                      下载原图
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full px-2.5 py-2 text-sm text-gray-200 hover:bg-white/10 rounded transition-colors text-left"
                      onClick={e => {
                        e.stopPropagation();
                        onEdit?.(e);
                        setIsMenuOpen(false);
                      }}
                    >
                      <Pencil className="w-4 h-4" />
                      编辑
                    </button>
                    <button
                      className="flex items-center gap-2.5 w-full px-2.5 py-2 text-sm text-red-400 hover:bg-red-400/10 rounded transition-colors text-left"
                      onClick={e => {
                        e.stopPropagation();
                        onDelete?.(e);
                        setIsMenuOpen(false);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                      删除
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Hover Info (Stats) - Only show Title like in screenshot 0 at bottom */}
          <div className="absolute bottom-0 left-0 right-0 z-20 p-3 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="flex flex-col gap-1.5 text-white/90">
              <h3 className="text-xs font-medium line-clamp-1">{item.name}</h3>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-[10px]">
                  <span className="flex items-center gap-1">
                    <Play className="w-3 h-3" />
                    {item.counter?.used_count || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star
                      className={cn('w-3 h-3', item.forked && 'fill-current text-purple-500')}
                    />
                    {item.counter?.forked_count || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp
                      className={cn('w-3 h-3', item.liked && 'fill-current text-rose-500')}
                    />
                    {item.counter?.liked_count || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

CreationItem.displayName = 'CreationItem';

export default CreationItem;
