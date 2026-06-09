'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import type { ListItem } from './configs/BaseConfig';
import { cn } from '@/utils/utils';
import CustomImage, { isVideoFile } from '@/components/pc/models/customImage';
import morethreads from '@/assets/images/morethreads.png';
import VTooltip from '../models/vTooltip';
import { useUserStore } from '@/store/userStore';
import playButtonIcon from '@/assets/images/dialog-play-button.svg';
import downloadIcon from '@/assets/images/dialog-download-icon.svg';
import playIcon from '@/assets/images/dialog-play-icon.svg';
import starIcon from '@/assets/images/dialog-star-icon.svg';
import likeIcon from '@/assets/images/dialog-like-icon.svg';
import { Video } from 'lucide-react';

interface ModelCardProps {
  item: ListItem;
  onAction: (item: ListItem) => void;
  onDetailClick?: (item: ListItem) => void;
  gridConfig?: {
    itemWidth: number;
    itemHeight: number;
    gridCols: number;
    gap: number;
  };
  cacheKey: string;
  root?: React.RefObject<HTMLDivElement | null> | null;
}

export default function ModelCard({
  item,
  cacheKey,
  onAction,
  onDetailClick,
  gridConfig,
  root = null,
}: ModelCardProps) {
  const itemRef = useRef<HTMLDivElement>(null);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const isInitialMount = useRef(true);
  const model = item.metadata?.model;
  const version = item.metadata?.version;
  const { dictData } = useUserStore();
  /** 使用 IntersectionObserver 延迟加载图片 */
  useEffect(() => {
    if (hasBeenVisible) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          // 只在进入视窗时设置为可见，避免频繁切换
          if (entry.isIntersecting && !hasBeenVisible) {
            setHasBeenVisible(true);
          }
        });
      },
      {
        root: root?.current,
        rootMargin: `${((gridConfig?.itemHeight || 400) + (gridConfig?.gap || 16)) * 2}px 0px`,
        threshold: 0.1,
      }
    );

    if (itemRef.current) {
      observer.observe(itemRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [hasBeenVisible, root, gridConfig]);
  // 检查模型标签是否包含position为item_right_top的标签
  const hasRightTopTag = () => {
    if (!model.tags || !dictData?.tags) return false;

    // 找到position为item_right_top的标签
    const rightTopTag = dictData.tags.find(tag => tag.position === 'item_right_top');
    if (!rightTopTag) return false;

    // 检查model.tags是否包含该标签的id
    return (model.tags as string[]).includes(rightTopTag.id);
  };

  /** 检查初始挂载时是否在视窗内 */
  useEffect(() => {
    if (isInitialMount.current && itemRef.current) {
      const rect = itemRef.current.getBoundingClientRect();
      const isInViewport = rect.top < window.innerHeight && rect.bottom > 0;

      if (isInViewport) {
        setHasBeenVisible(true);
      }

      isInitialMount.current = false;
    }
  }, []);

  const formatNumber = (num?: number) => {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const sliceString = (str: string, length: number) => {
    if (str.length <= length) return str;
    return str.slice(0, length) + '...';
  };

  // 获取图片 URL，用于判断是否是视频
  const fullUrl = useMemo(() => {
    const picUrl = version?.cover_urls;
    if (!picUrl) return '';
    if (Array.isArray(picUrl) && picUrl.length > 0 && picUrl[0] !== '') {
      const finalPicUrl = picUrl[0];
      return typeof finalPicUrl === 'string' && finalPicUrl.startsWith('https')
        ? finalPicUrl
        : `https://bizyair-prod.oss-cn-shanghai.aliyuncs.com${finalPicUrl}`;
    } else if (typeof picUrl === 'string' && picUrl !== '') {
      return picUrl.startsWith('https')
        ? picUrl
        : `https://bizyair-prod.oss-cn-shanghai.aliyuncs.com${picUrl}`;
    }
    return '';
  }, [version?.cover_urls]);

  const isVideo = fullUrl ? isVideoFile(fullUrl) : false;
  if (!hasBeenVisible) {
    return (
      <div
        ref={itemRef}
        className="group flex flex-col min-w-0 rounded-lg overflow-hidden bg-[#1a1a1a]"
        style={{
          height: 'auto',
          minHeight: gridConfig ? `${gridConfig.itemHeight}px` : undefined,
        }}
      >
        <div
          className="w-full bg-[#2a2a2a] animate-pulse"
          style={{
            height: gridConfig ? `${gridConfig.itemHeight}px` : '400px',
          }}
        />
      </div>
    );
  }
  return (
    <div
      ref={itemRef}
      className="group flex flex-col min-w-0 rounded-lg overflow-hidden"
      style={{
        height: gridConfig ? `${gridConfig.itemHeight}px` : 'auto',
        minHeight: gridConfig ? `${gridConfig.itemHeight}px` : undefined,
      }}
    >
      <div
        className="relative flex flex-col flex-1 rounded-lg cursor-pointer overflow-hidden bg-[#1a1a1a]"
        style={{
          height: gridConfig ? `${gridConfig.itemHeight}px` : 'auto',
        }}
      >
        {model && (
          <>
            {hasRightTopTag() && (
              <Image
                src={morethreads}
                className="absolute -top-1 right-0 z-10"
                width={48}
                height={48}
                unoptimized
                alt="morethreads"
              />
            )}
            <div className="absolute left-2 top-3 h-[28px] flex items-center justify-start z-20 text-white bg-[#25252566] backdrop-blur-sm px-[10px] py-[2px] rounded-full font-inter font-light text-sm leading-[14px] tracking-[0]">
              {model.type}
              {model.versions?.[0]?.base_model &&
                model.type !== 'Application' &&
                model.type !== 'Workflow' &&
                model.type !== 'Other' &&
                model.versions[0].base_model !== 'Other' && (
                  <>
                    <span
                      className="w-[1px] h-[28px] opacity-25 bg-white mx-[6px]"
                      style={{ boxShadow: 'inset -0.6px 0 0 0 #000' }}
                    />
                    <span className="text-xs">{model.versions[0].base_model}</span>
                  </>
                )}
            </div>
            {(model.type !== 'Other' ? true : cacheKey.startsWith('model-select')) && (
              <div
                className="absolute right-2 top-3 z-20 text-black hover:text-[#6E29F6]"
                onClick={() => {
                  onAction(item);
                }}
              >
                <Image
                  src={playButtonIcon}
                  alt="play"
                  width={28}
                  height={28}
                  className="hover:opacity-100 opacity-40"
                />
              </div>
            )}

            <div
              className="relative overflow-hidden cursor-pointer z-0"
              style={{
                width: '100%',
                height: gridConfig ? `${gridConfig.itemHeight}px` : undefined,
              }}
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                if (onDetailClick) {
                  onDetailClick(item);
                } else {
                  onAction(item);
                }
              }}
            >
              <CustomImage
                picUrl={version?.cover_urls}
                alt={version?.version || model.name}
                width={gridConfig?.itemWidth || 300}
                height={gridConfig?.itemHeight}
                className="w-full h-full transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            {false && isVideo && (
              <div className="absolute bottom-[14px] right-4 z-20 pointer-events-none">
                <Video className="w-6 h-6 text-white/60" />
              </div>
            )}
            <div
              className="absolute bottom-0 left-0 right-0 p-3 z-10"
              style={{
                background: 'linear-gradient(to top, rgba(0, 0, 0, 0.9), transparent)',
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <h3
                  className={cn(
                    'truncate',
                    'text-[14px]',
                    'leading-[22px]',
                    'font-roboto',
                    'font-[400]',
                    'not-italic',
                    'tracking-[0%]',
                    'text-white',
                    'flex items-center gap-2'
                  )}
                >
                  {item.metadata?.type === 'Workflow' && item.metadata?.version?.draft_id && (
                    <VTooltip content="可在线运行">
                      <span className="text-sm text-white bg-[#7C3AED] px-1 inline-block h-[18px] rounded cursor-pointer">
                        ☁️
                      </span>
                    </VTooltip>
                  )}
                  {sliceString(model.name, 20)}
                </h3>
              </div>
              <div className="flex items-center space-x-3 text-white/90 text-xs">
                {model.type === 'Workflow' ? (
                  <span className="flex items-center space-x-1">
                    <Image src={downloadIcon} alt="download" width={16} height={16} />
                    <span className="opacity-80">
                      {formatNumber(model.counter.downloaded_count)}
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center space-x-1">
                    <Image src={playIcon} alt="play" width={14} height={14} />
                    <span className="opacity-80">{formatNumber(model.counter?.used_count)}</span>
                  </span>
                )}
                <span className="flex items-center space-x-1">
                  <Image src={starIcon} alt="star" width={16} height={16} />
                  <span className="opacity-80">{formatNumber(model.counter?.forked_count)}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Image src={likeIcon} alt="like" width={15} height={14} />
                  <span className="opacity-80">{formatNumber(model.counter?.liked_count)}</span>
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
