'use client';

import React, { memo, useState, useEffect, useRef, useCallback } from 'react';
import { WorkItem } from '@/services/workSquareService';
import { cn } from '@/lib/utils';
import { Image as ImageIcon, Play, Star, ThumbsUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { isVideoFile } from '@/utils/fileTypes';
import {
  formatCompactNumber,
  getProcessedImageUrl,
  getVideoSnapshotUrl,
  isGifImage,
  isLoginPermit,
} from '@/utils/utils';
import Image from 'next/image';
import multiImageIcon from '@/assets/images/work_square/mutiImageIcon.svg';
import videoIcon from '@/assets/images/work_square/videoIcon.svg';
import { creationsService } from '@/services/creationsService';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { eventManager } from '@/lib/eventManager';
import { useUserStore } from '@/store/userStore';
const loadedImageUrls = new Set<string>();

interface MasonryItemProps {
  item: WorkItem;
  style: React.CSSProperties;
  isVisible: boolean; // 是否在虚拟滚动可视范围内
  priority?: boolean;
}

const MasonryItem = memo(({ item, style, isVisible, priority }: MasonryItemProps) => {
  const router = useRouter();
  const imgData = item.objects?.[0];
  const imgSrc = imgData?.key || '';
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const metadata = useUserStore(state => state.metadata);
  const currentUserId = metadata?.id;

  // 状态同步
  const [liked, setLiked] = useState(item.liked);
  const [forked, setForked] = useState(item.forked);
  const [likedCount, setLikedCount] = useState(item.counter?.liked_count || 0);
  const [forkedCount, setForkedCount] = useState(item.counter?.forked_count || 0);

  // 当 item 更新时同步状态
  useEffect(() => {
    setLiked(item.liked);
    setForked(item.forked);
    setLikedCount(item.counter?.liked_count || 0);
    setForkedCount(item.counter?.forked_count || 0);
  }, [item]);

  // 监听全局更新事件
  useEffect(() => {
    const handleUpdate = (data: any) => {
      if (data.id === item.id) {
        if (data.liked !== undefined) {
          setLiked(data.liked);
          setLikedCount(data.liked_count);
        }
        if (data.forked !== undefined) {
          setForked(data.forked);
          setForkedCount(data.forked_count);
        }
      }
    };

    eventManager.on('creation:update', handleUpdate);
    return () => {
      eventManager.off('creation:update', handleUpdate);
    };
  }, [item.id]);

  const handleLike = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      const isLikedBefore = liked;
      const newCount = likedCount + (isLikedBefore ? -1 : 1);

      // 乐观更新
      setLiked(!isLikedBefore);
      setLikedCount(newCount);

      try {
        await creationsService.likeCreation(item.id);
        showSuccessToast(isLikedBefore ? '已取消点赞' : '点赞成功');
        eventManager.emit('creation:update', {
          id: item.id,
          liked: !isLikedBefore,
          liked_count: newCount,
        });
      } catch (error) {
        console.error('Like failed:', error);
        // 回滚
        setLiked(isLikedBefore);
        setLikedCount(likedCount);
      }
    },
    [item.id, liked, likedCount]
  );

  const handleFork = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();

      // 不能收藏自己的作品
      if (currentUserId && item.owner?.owner_id === currentUserId) {
        showErrorToast('不能收藏自己的作品');
        return;
      }

      const isForkedBefore = forked;
      const newCount = forkedCount + (isForkedBefore ? -1 : 1);

      // 乐观更新
      setForked(!isForkedBefore);
      setForkedCount(newCount);

      try {
        if (isForkedBefore) {
          await creationsService.unforkCreation(item.id);
          showSuccessToast('已取消收藏');
        } else {
          await creationsService.forkCreation(item.id);
          showSuccessToast('收藏成功');
        }
        eventManager.emit('creation:update', {
          id: item.id,
          forked: !isForkedBefore,
          forked_count: newCount,
        });
      } catch (error) {
        console.error('Fork failed:', error);
        // 回滚
        setForked(isForkedBefore);
        setForkedCount(forkedCount);
      }
    },
    [item.id, forked, forkedCount, currentUserId, item.owner?.owner_id]
  );

  // 判断是否是视频
  const isVideo = imgData?.ext ? isVideoFile(imgData.ext) : false;
  const videoSnapshotSrc = isVideo ? getVideoSnapshotUrl(imgData?.key || '') : '';
  const processedImageSrc = getProcessedImageUrl(imgData?.key || '', 'common');
  const shouldUseGifNative = isGifImage(processedImageSrc);
  const isMultiImage = (item.objects?.length || 0) > 1;
  const previewSrc = isVideo ? videoSnapshotSrc || imgSrc : processedImageSrc;
  const wasLoadedBefore = loadedImageUrls.has(previewSrc);
  const shouldLoadMedia = priority || isVisible || hasEntered;
  const shouldLoadAvatar = isHovering;

  // 记录是否进入过可视区域
  useEffect(() => {
    if (shouldLoadMedia && !hasEntered) {
      setHasEntered(true);
    }
  }, [shouldLoadMedia, hasEntered]);

  // 处理视频 hover 播放
  useEffect(() => {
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

  if (!imgData) return null;

  // 渲染策略：在 Range 范围内的项均保持渲染，但视口外的项利用 contentVisibility 减少绘制
  // const shouldRender = true; // 既然已经由父组件 filter 过了，这里一定是 true

  const handleClick = () => {
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set('creationId', item.id.toString());
    router.push(`?${searchParams.toString()}`, { scroll: false });
  };

  return (
    <div
      style={{
        ...style,
        contain: 'layout paint style',
      }}
      className="absolute rounded-xl bg-[#1E1E2E] group hover:shadow-2xl hover:shadow-purple-500/10 cursor-pointer overflow-hidden"
      onClick={handleClick}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Image Container */}
      <div className="relative w-full h-full">
        {/* Placeholder: 更具质感的占位 & 闪烁 */}
        <div
          className={cn(
            'absolute inset-0 bg-[#1A1A24] flex items-center justify-center transition-opacity duration-300',
            isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
          )}
        >
          {/* 只对未加载过的新图片播放 shimmer 动画，已加载过的图片只显示纯色背景（proxy cache 快速加载，几乎不可感知） */}
          {!wasLoadedBefore && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
          )}
          <ImageIcon className="w-8 h-8 text-white/[0.03]" />
        </div>

        {isVideo ? (
          <>
            {shouldLoadMedia && (
              <img
                src={previewSrc}
                alt={item.name}
                className={cn(
                  'w-full h-full object-cover group-hover:scale-105 transition-[opacity,transform] duration-300 ease-out',
                  isLoaded ? 'opacity-100' : 'opacity-0'
                )}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                crossOrigin="anonymous"
                fetchPriority={priority ? 'high' : 'auto'}
                onLoad={() => {
                  loadedImageUrls.add(previewSrc);
                  setIsLoaded(true);
                }}
              />
            )}
            <video
              ref={videoRef}
              src={imgData.key}
              className={cn(
                'absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-[opacity,transform] duration-300 ease-out',
                isHovering ? 'opacity-100' : 'opacity-0'
              )}
              preload="none"
              muted
              loop
              playsInline
            />
          </>
        ) : shouldLoadMedia && shouldUseGifNative ? (
          <img
            src={previewSrc}
            alt={item.name}
            className={cn(
              'w-full h-full object-cover group-hover:scale-105 transition-[opacity,transform] duration-300 ease-out',
              isLoaded ? 'opacity-100' : 'opacity-0'
            )}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            crossOrigin="anonymous"
            fetchPriority={priority ? 'high' : 'auto'}
            onLoad={() => {
              loadedImageUrls.add(previewSrc);
              setIsLoaded(true);
            }}
          />
        ) : shouldLoadMedia ? (
          <img
            src={previewSrc}
            alt={item.name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            crossOrigin="anonymous"
            fetchPriority={priority ? 'high' : 'auto'}
            className={cn(
              'w-full h-full object-cover group-hover:scale-105 transition-[opacity,transform] duration-300 ease-out',
              isLoaded ? 'opacity-100' : 'opacity-0'
            )}
            onLoad={() => {
              loadedImageUrls.add(previewSrc);
              setIsLoaded(true);
            }}
          />
        ) : null}

        {/* Type Icon (Multi-image or Video) */}
        <div className="absolute top-3 right-3 z-20 pointer-events-none">
          {isVideo ? (
            <Image src={videoIcon} alt="Video" width={24} height={24} />
          ) : isMultiImage ? (
            <Image src={multiImageIcon} alt="Multiple Images" width={24} height={24} />
          ) : null}
        </div>

        {/* Overlay Info */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 z-20">
          <p className="text-white text-sm font-medium line-clamp-2 mb-3 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300 leading-relaxed">
            {item.name}
          </p>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full overflow-hidden border border-white/20">
                {shouldLoadAvatar ? (
                  <img
                    src={
                      item.owner?.owner_avatar ||
                      'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'
                    }
                    alt={item.owner?.owner_name || 'User'}
                    className="w-full h-full object-cover"
                    decoding="async"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="w-full h-full bg-white/10" />
                )}
              </div>
              <span className="text-xs text-gray-200 truncate max-w-[80px]">
                {item.owner?.owner_name || 'User'}
              </span>
            </div>

            <div className="flex items-center gap-3 text-white/90">
              <div className="flex items-center gap-1 group/stat">
                <Play className="w-3.5 h-3.5" />
                <span className="text-[10px]">{formatCompactNumber(item.counter?.used_count)}</span>
              </div>
              <div
                className="flex items-center gap-1 group/stat hover:text-purple-500 transition-colors"
                onClick={e => {
                  e.stopPropagation();
                  isLoginPermit(() => handleFork(e));
                }}
              >
                <Star className={cn('w-3.5 h-3.5', forked && 'fill-current text-purple-500')} />
                <span className="text-[10px]">{formatCompactNumber(forkedCount)}</span>
              </div>
              <div
                className="flex items-center gap-1 group/stat hover:text-rose-500 transition-colors"
                onClick={e => {
                  e.stopPropagation();
                  isLoginPermit(() => handleLike(e));
                }}
              >
                <ThumbsUp className={cn('w-3.5 h-3.5', liked && 'fill-current text-rose-500')} />
                <span className="text-[10px]">{formatCompactNumber(likedCount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

MasonryItem.displayName = 'MasonryItem';

export default MasonryItem;
