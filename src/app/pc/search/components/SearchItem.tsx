'use client';

import React, { memo, useEffect, useRef, useState, useMemo } from 'react';
import CustomImage, { isVideoFile } from '@/components/pc/models/customImage';
import { formatCoinAmount } from '@/lib/utils';
import Image from 'next/image';
import iconUsedCount from '@/assets/images/icon-used-count.svg';
import iconForkedCount from '@/assets/images/icon-forked-count.svg';
import iconLikedCount from '@/assets/images/icon-liked-count.svg';
import { Video } from 'lucide-react';

interface SearchItemProps {
  item: any;
  onModelClick: (id: string) => void;
  gridConfig: {
    itemWidth: number;
    itemHeight: number;
  };
  root?: React.RefObject<HTMLDivElement | null> | null;
}

const SearchItem = memo(function SearchItem({
  item,
  onModelClick,
  gridConfig,
  root,
}: SearchItemProps) {
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const itemRef = useRef<HTMLDivElement>(null);
  const isInitialMount = useRef(true);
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

  // 获取图片 URL，用于判断是否是视频
  const coverUrl = item.versions?.[0]?.cover_urls?.[0];
  const fullUrl = useMemo(() => {
    if (!coverUrl) return '';
    return typeof coverUrl === 'string' && coverUrl.startsWith('https')
      ? coverUrl
      : `https://bizyair-prod.oss-cn-shanghai.aliyuncs.com${coverUrl}`;
  }, [coverUrl]);

  const isVideo = fullUrl ? isVideoFile(fullUrl) : false;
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
        <div className="w-full aspect-[3/4] bg-slate-800 animate-pulse" />
      </div>
    );
  }
  return (
    <div
      ref={itemRef}
      className="bg-slate-900 rounded-lg overflow-hidden cursor-pointer hover:bg-[#3A3A3A] transition-colors relative"
      onClick={() => onModelClick(item.id)}
    >
      <div
        className="relative"
        style={{
          height: `${gridConfig.itemHeight}px`,
        }}
      >
        <CustomImage
          picUrl={coverUrl ? [coverUrl] : []}
          alt={item.name}
          width={gridConfig.itemWidth}
          height={gridConfig.itemHeight}
          className="object-cover w-full h-full"
        />
        {false && isVideo && (
          <div className="absolute bottom-[14px] right-4 z-20 pointer-events-none">
            <Video className="w-6 h-6 text-white/60" />
          </div>
        )}

        <div className="absolute left-2 top-3 flex items-center justify-start z-10 text-white font-inter text-sm font-normal bg-[#25252566] backdrop-blur-sm px-[10px] py-1 rounded-[20px]">
          <span>{item.type}</span>
          {item.versions?.[0]?.base_model &&
            item.type !== 'Application' &&
            item.type !== 'Workflow' &&
            item.type !== 'MCP' &&
            item.versions[0].base_model !== 'Other' && (
              <>
                <span
                  className="w-[1px] h-[22px] opacity-25 bg-white mx-[6px]"
                  style={{ boxShadow: 'inset -0.6px 0 0 0 #000' }}
                />
                <span className="text-xs">{item.versions[0].base_model}</span>
              </>
            )}
        </div>

        <div className="p-4 absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent">
          <h3 className="text-white mb-2 w-full flex items-center">
            <span className="truncate text-ellipsis overflow-hidden min-w-0 flex-1">
              {item.name}
            </span>
          </h3>

          <div className="flex gap-3 text-sm text-gray-400">
            <span className="flex items-center gap-2">
              <Image src={iconUsedCount} alt="used" width={16} height={16} />
              {formatCoinAmount(item.counter?.used_count || 0)}
            </span>
            <span className="flex items-center gap-2">
              <Image src={iconForkedCount} alt="forked" width={16} height={16} />
              {formatCoinAmount(item.counter?.forked_count || 0)}
            </span>
            <span className="flex items-center gap-2">
              <Image src={iconLikedCount} alt="liked" width={16} height={16} />
              {formatCoinAmount(item.counter?.liked_count || 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

export default SearchItem;
