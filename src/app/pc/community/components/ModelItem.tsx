'use client';

import React, { memo, useCallback, useRef, useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { isVideoFile } from '@/components/pc/models/customImage';
import CustomImage from '@/components/pc/models/customImage';
import { formatCoinAmount, cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import VTooltip from '@/components/pc/models/vTooltip';
import iconUsedCount from '@/assets/images/icon-used-count.svg';
import iconForkedCount from '@/assets/images/icon-forked-count.svg';
import iconLikedCount from '@/assets/images/icon-liked-count.svg';
import downloadIcon from '@/assets/images/icon-model-download.svg';
import morethreads from '@/assets/images/morethreads.png';
import { Model } from '../types';
import { useUserStore } from '@/store/userStore';
import { Video } from 'lucide-react';

interface ModelItemProps {
  model: Model;
  gridConfig: {
    itemWidth: number;
    itemHeight: number;
  };
  selectedModels?: Set<string>;
  showBatch?: boolean;
  onModelSelect?: (model: any, checked: boolean) => void;
  onModelClick?: (modelId: string) => void;
  tagname?: (tagId: string) => string;
  root?: React.RefObject<HTMLDivElement | null> | null;
}

const ModelItem = memo(function ModelItem({
  model,
  gridConfig,
  selectedModels,
  showBatch,
  onModelSelect,
  onModelClick,
  tagname,
  root = null,
}: ModelItemProps) {
  const itemRef = useRef<HTMLDivElement>(null);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const isInitialMount = useRef(true);
  const { dictData } = useUserStore();

  // 检查模型标签是否包含position为item_right_top的标签
  const hasRightTopTag = () => {
    if (!model.tags || !dictData?.tags) return false;

    // 找到position为item_right_top的标签
    const rightTopTag = dictData.tags.find(tag => tag.position === 'item_right_top');
    if (!rightTopTag) return false;

    // 检查model.tags是否包含该标签的id
    return (model.tags as string[]).includes(rightTopTag.id);
  };

  // 优化的IntersectionObserver - 减少状态变化，避免闪烁
  useEffect(() => {
    // 如果已经可见过，就不再使用观察器
    if (hasBeenVisible) return;

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          // // test
          // console.log('元素:', entry.target ,
          //   model.name,'\n相交:',
          //    entry.isIntersecting,'\n相交比例:',
          //     entry.intersectionRatio,'\n元素边界:',
          //      entry.boundingClientRect,'\n根边界:',
          //       entry.rootBounds);
          // 只在进入视窗时设置为可见，避免频繁切换
          if (entry.isIntersecting && !hasBeenVisible) {
            // console.log('start' ,entry.target,'1') // test
            setHasBeenVisible(true);
          }
        });
      },
      {
        root: root?.current,
        rootMargin: `${((gridConfig.itemHeight || 400) + 16) * 2}px 0px`, // 提前 2 行开始加载
        threshold: 0.1, // 10%可见即触发
      }
    );

    if (itemRef.current) {
      observer.observe(itemRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [hasBeenVisible]);

  // 处理初始挂载时就在视窗内的情况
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

  const handleModelSelect = useCallback(
    (checked: boolean) => {
      onModelSelect?.(model, checked);
    },
    [model, onModelSelect]
  );

  const handleModelClick = useCallback(() => {
    onModelClick?.(model.id);
  }, [model.id, onModelClick]);

  const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  // 获取图片 URL，用于判断是否是视频
  const fullUrl = useMemo(() => {
    const picUrl = model.versions[0]?.cover_urls;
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
  }, [model.versions]);

  const isVideo = fullUrl ? isVideoFile(fullUrl) : false;

  // 如果从未可见过，渲染占位符
  if (!hasBeenVisible) {
    return (
      <div
        ref={itemRef}
        className="bg-slate-900 rounded-lg overflow-hidden"
        style={{
          height: 'auto',
          minHeight: `${gridConfig.itemHeight}px`,
        }}
      >
        <div className="w-full aspect-[4/3] bg-slate-800 animate-pulse" />
      </div>
    );
  }
  return (
    <div
      ref={itemRef}
      className="bg-slate-900 rounded-lg overflow-hidden cursor-pointer hover:bg-[#3A3A3A] transition-colors relative"
      style={{
        height: 'auto',
        minHeight: `${gridConfig.itemHeight}px`,
      }}
    >
      <label
        className={cn(
          'absolute top-0 right-0 z-20 cursor-pointer w-full h-full flex box-border justify-end pr-4 pt-4',
          selectedModels?.has(model.id) && 'border-4 border-purple-500 rounded-lg',
          !showBatch && 'hidden'
        )}
      >
        <Checkbox
          className="rounded-full bg-purple-500/30 w-5 h-5 data-[state=checked]:border-purple-600 data-[state=checked]:bg-purple-600 data-[state=checked]:text-white dark:data-[state=checked]:border-purple-700 dark:data-[state=checked]:bg-purple-700"
          checked={selectedModels?.has(model.id)}
          onCheckedChange={handleModelSelect}
          onClick={handleCheckboxClick}
        />
      </label>
      <div
        className="relative"
        onClick={handleModelClick}
        style={{
          height: `${gridConfig.itemHeight}px`,
        }}
      >
        {/* 一旦可见过就始终显示图片，避免闪烁 */}
        <CustomImage
          picUrl={model.versions[0]?.cover_urls}
          alt={model.name}
          width={gridConfig.itemWidth}
          height={gridConfig.itemHeight}
          className="object-cover w-full h-full"
        />
        {false && isVideo && (
          <div className="absolute bottom-[14px] right-4 z-20 pointer-events-none">
            <Video className="w-6 h-6 text-white/60" />
          </div>
        )}
        {hasRightTopTag() && (
          <Image
            src={morethreads}
            className="absolute -top-1 right-0"
            width={48}
            height={48}
            unoptimized
            alt="morethreads"
          />
        )}

        <div className="absolute left-2 top-3 flex items-center justify-start z-10 text-white font-inter text-sm font-normal bg-[#25252566] backdrop-blur-sm px-[10px] py-1 rounded-[20px]">
          <span>{model.type}</span>
          {model.versions?.[0]?.base_model &&
            model.type !== 'Application' &&
            model.type !== 'Workflow' &&
            model.type !== 'Other' &&
            model.versions[0].base_model !== 'Other' && (
              <>
                <span
                  className="w-[1px] h-[22px] opacity-25 bg-white mx-[6px]"
                  style={{ boxShadow: 'inset -0.6px 0 0 0 #000' }}
                />
                <span className="text-xs">{model.versions[0].base_model}</span>
              </>
            )}
        </div>
        <div className="p-4 absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent z-10">
          <h3 className="text-white mb-2 w-full flex items-center">
            {model.tags && tagname?.(model.tags[0]) ? (
              <span className="text-xs text-white bg-[#c60003] px-1 inline-block h-[18px] rounded mr-2 flex-shrink-0">
                {tagname?.(model.tags[0])}
              </span>
            ) : (
              model.type === 'Workflow' &&
              model.versions.filter((version: any) => version.draft_id).length > 0 && (
                <VTooltip content="可在线运行">
                  <span className="text-xs text-white bg-[#7C3AED] px-1 inline-block h-[18px] rounded mr-2 flex-shrink-0">
                    ☁️
                  </span>
                </VTooltip>
              )
            )}
            <VTooltip content={model.name}>
              <span className="truncate text-ellipsis overflow-hidden min-w-0 flex-1">
                {model.name}
              </span>
            </VTooltip>
          </h3>

          <div className="flex gap-3 text-sm text-gray-400">
            {model.type === 'Workflow' ? (
              <span className="flex items-center gap-2">
                <Image src={downloadIcon} alt="used" width={16} height={16} />
                {formatCoinAmount(model.counter?.downloaded_count || 0)}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Image src={iconUsedCount} alt="used" width={16} height={16} />
                {formatCoinAmount(model.counter?.used_count || 0)}
              </span>
            )}
            <span className="flex items-center gap-2">
              <Image src={iconForkedCount} alt="forked" width={16} height={16} />
              {formatCoinAmount(model.counter?.forked_count || 0)}
            </span>
            <span className="flex items-center gap-2">
              <Image src={iconLikedCount} alt="liked" width={16} height={16} />
              {formatCoinAmount(model.counter?.liked_count || 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

export default ModelItem;
