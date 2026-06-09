'use client';

import React from 'react';
import {
  Download,
  Share2,
  Star,
  ChevronLeft,
  ChevronRight,
  Eye,
  ThumbsUp,
  Repeat2,
  Box,
  Edit,
  Trash2,
} from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselApi,
} from '@/components/common/ui/carousel';
import { cn } from '@/lib/utils';
import OptimizedImage from './OptimizedImage';
import { Creation, CreationObject } from '@/types/creations';
import { isVideoFile } from '@/utils/fileTypes';
import VTooltip from '@/components/pc/models/vTooltip';
import { getMediaLayoutStyle } from '@/utils/mediaLayout';

//左侧预览模块
interface PreviewSectionProps {
  creation: Creation;
  images: Partial<CreationObject>[];
  current: number;
  api: CarouselApi | undefined;
  setApi: (api: CarouselApi) => void;
  onClose: () => void;
  onDownload: () => void;
  onShare: () => void;
  onFork: () => void;
  onLike: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  getImageUrl: (key: string) => string;
  formatCount: (num: number) => string | number;
}

export default function PreviewSection({
  creation,
  images,
  current,
  api,
  setApi,
  onClose,
  onDownload,
  onShare,
  onFork,
  onLike,
  onEdit,
  onDelete,
  getImageUrl,
  formatCount,
}: PreviewSectionProps) {
  return (
    <div className="flex-1 relative flex flex-col items-center justify-center bg-[#020617] overflow-hidden">
      {/* Close Button */}
      <VTooltip content="返回">
        <button
          onClick={onClose}
          className="absolute top-6 left-6 z-50 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      </VTooltip>

      {/* Top Right Actions */}
      <div className="absolute top-6 right-6 z-50 flex gap-3">
        {[
          { icon: Download, title: '下载原图', action: onDownload, active: false },
          { icon: Share2, title: '分享', action: onShare, active: false },
          {
            icon: Star,
            title: creation.forked ? '取消收藏' : '收藏',
            action: onFork,
            active: creation.forked,
          },
        ].map((btn, i) => (
          <VTooltip key={i} content={btn.title}>
            <button
              onClick={btn.action}
              className={cn(
                'w-10 h-10 flex items-center justify-center rounded-full transition-all border shadow-xl backdrop-blur-md',
                btn.active
                  ? 'bg-purple-600 hover:bg-purple-500 text-white border-purple-400'
                  : 'bg-black/40 hover:bg-black/60 text-white/80 hover:text-white border-white/10 hover:border-white/20'
              )}
            >
              <btn.icon className={cn('w-5 h-5', btn.active ? 'fill-current' : '')} />
            </button>
          </VTooltip>
        ))}
        {onEdit && (
          <VTooltip content="编辑">
            <button
              onClick={e => {
                e.stopPropagation();
                onEdit();
              }}
              className="w-10 h-10 flex items-center justify-center rounded-full transition-all border shadow-xl backdrop-blur-md bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 hover:text-blue-200 border-blue-500/30 hover:border-blue-500/50"
            >
              <Edit className="w-5 h-5" />
            </button>
          </VTooltip>
        )}
        {onDelete && (
          <VTooltip content="删除">
            <button
              onClick={e => {
                e.stopPropagation();
                onDelete();
              }}
              className="w-10 h-10 flex items-center justify-center rounded-full transition-all border shadow-xl backdrop-blur-md bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-red-200 border-red-500/30 hover:border-red-500/50"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </VTooltip>
        )}
      </div>

      {/* Main Media Container */}
      <div className="relative w-full h-full flex items-center justify-center p-6">
        {images.length > 0 ? (
          <Carousel setApi={setApi} className="w-full h-full group" opts={{ loop: true }}>
            <CarouselContent className="h-full" viewportClassName="h-full">
              {images.map((img, index) => {
                const isVideo = img.ext ? isVideoFile(img.ext) : false;
                const url = getImageUrl(img.key || '');
                const layoutStyle = getMediaLayoutStyle(img.width, img.height);

                return (
                  <CarouselItem key={index} className="h-full flex items-center justify-center">
                    <div
                      className="relative flex items-center justify-center rounded-xl shadow-2xl overflow-hidden bg-black/20"
                      style={layoutStyle}
                    >
                      {isVideo ? (
                        <video
                          src={url}
                          className="w-full h-full object-contain"
                          controls
                          playsInline
                          preload="metadata"
                        />
                      ) : (
                        <OptimizedImage
                          src={url}
                          alt={creation.name || 'Creation'}
                          priority={index === 0}
                        />
                      )}
                    </div>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
          </Carousel>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-white/5 rounded-2xl text-slate-500">
            <Box className="w-16 h-16 mb-4 opacity-20" />
            <p>暂无图片</p>
          </div>
        )}
      </div>

      {/* Carousel Navigation Buttons - Fixed Position */}
      {images.length > 1 && (
        <>
          <VTooltip content="上一张">
            <button
              onClick={() => api?.scrollPrev()}
              className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/20 hover:bg-black/40 text-white/50 hover:text-white flex items-center justify-center transition-all backdrop-blur-sm z-50 border border-white/5 hover:border-white/10"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
          </VTooltip>
          <VTooltip content="下一张">
            <button
              onClick={() => api?.scrollNext()}
              className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/20 hover:bg-black/40 text-white/50 hover:text-white flex items-center justify-center transition-all backdrop-blur-sm z-50 border border-white/5 hover:border-white/10"
            >
              <ChevronRight className="w-7 h-7" />
            </button>
          </VTooltip>
        </>
      )}

      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 z-40">
        <div className="flex items-center gap-2 px-4 py-1.5 bg-black/40 backdrop-blur-md rounded-full border border-white/5 shadow-2xl">
          <VTooltip content="浏览量">
            <div className="flex items-center gap-1.5 px-2 text-white/70 text-sm">
              <Eye className="w-4 h-4" />
              <span>{formatCount(creation.counter?.viewed_count || 0)}</span>
            </div>
          </VTooltip>
          <div className="h-3 w-[1px] bg-white/10" />
          <VTooltip content={creation.liked ? '取消点赞' : '点赞'}>
            <button
              onClick={onLike}
              className={cn(
                'flex items-center gap-1.5 px-2 text-sm transition-colors hover:text-white',
                creation.liked ? 'text-rose-500 hover:text-rose-400' : 'text-white/70'
              )}
            >
              <ThumbsUp className={cn('w-4 h-4', creation.liked ? 'fill-current' : '')} />
              <span>{formatCount(creation.counter?.liked_count || 0)}</span>
            </button>
          </VTooltip>
          <div className="h-3 w-[1px] bg-white/10" />
          <VTooltip content={creation.forked ? '取消收藏' : '收藏'}>
            <button
              onClick={onFork}
              className={cn(
                'flex items-center gap-1.5 px-2 text-sm transition-colors hover:text-white',
                creation.forked ? 'text-purple-500 hover:text-purple-400' : 'text-white/70'
              )}
            >
              <Star className={cn('w-4 h-4', creation.forked ? 'fill-current' : '')} />
              <span>{formatCount(creation.counter?.forked_count || 0)}</span>
            </button>
          </VTooltip>
          <div className="h-3 w-[1px] bg-white/10" />
          <VTooltip content="被使用">
            <div className="flex items-center gap-1.5 px-2 text-white/70 text-sm">
              <Repeat2 className="w-4 h-4" />
              <span>{formatCount(creation.counter?.used_count || 0)}</span>
            </div>
          </VTooltip>
        </div>

        {/* Dots */}
        {images.length > 1 && (
          <div className="flex gap-1.5 p-2 rounded-full bg-black/20 backdrop-blur-sm border border-white/5">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => api?.scrollTo(i)}
                className={cn(
                  'h-1.5 transition-all rounded-full hover:bg-purple-400',
                  current === i ? 'w-6 bg-purple-500' : 'w-1.5 bg-white/30'
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
