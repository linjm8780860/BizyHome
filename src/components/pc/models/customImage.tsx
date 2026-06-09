'use client';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import defaultPic from '@/assets/images/default-pic.png';
import SmartImage from '@/components/common/SmartImage';
import { getProcessedImageUrl } from '@/utils/utils';

interface ImageProps {
  picUrl?: any;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
}

// 默认图片占位组件（用于视频组件）
const DefaultImage = ({ width, height }: { width: number; height?: number }) => {
  const calculatedHeight = height || width * 1.3333; // 使用传入的height或计算3:4比例
  return (
    <div
      style={{ height: `${calculatedHeight}px` }}
      className="w-full flex flex-col box-border bg-gray-900/30 justify-center items-center"
    >
      <Image src={defaultPic} alt="暂无图片" width={width / 2} height={calculatedHeight / 2} />
      <p className="text-gray-400 pb-8">暂无图片</p>
    </div>
  );
};

// 预探测图片是否可加载，成功才显示真实图，避免 onError 抖动（用于视频缩略图）
const useImageCanLoad = (src?: string) => {
  const [canLoad, setCanLoad] = useState(false);
  const [tried, setTried] = useState(false);

  const probeSrc = useMemo(() => src || '', [src]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setCanLoad(false);
      setTried(true);
      return;
    }

    if (!probeSrc) {
      setCanLoad(false);
      setTried(true);
      return;
    }

    let cancelled = false;
    setCanLoad(false);
    setTried(false);

    const img = new window.Image();
    img.onload = () => {
      if (!cancelled) {
        setCanLoad(true);
        setTried(true);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setCanLoad(false);
        setTried(true);
      }
    };
    img.src = probeSrc;

    return () => {
      cancelled = true;
    };
  }, [probeSrc]);

  return { canLoad, tried };
};

// 判断是否为视频文件
export const isVideoFile = (url: string): boolean => {
  const videoExtensions = ['.mp4', '.webm', '.avi', '.mov', '.wmv', '.flv', '.mkv', '.m4v'];
  const lowerUrl = url.toLowerCase();
  return videoExtensions.some(ext => lowerUrl.includes(ext));
};

// 视频组件
const VideoComponent = ({
  videoUrl,
  thumbnailUrl,
  alt,
  width,
  height,
  className,
}: {
  videoUrl: string;
  thumbnailUrl: string;
  alt: string;
  width: number;
  height?: number;
  className?: string;
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { canLoad: thumbCanLoad } = useImageCanLoad(thumbnailUrl);
  const calculatedHeight = height || width * 1.3333; // 使用传入的height或计算3:4比例

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isHovered) {
      // 鼠标移入时开始播放
      video.play().catch(() => {
        // 忽略可能的自动播放限制错误
      });
    } else {
      // 鼠标移出时暂停并重置到开头
      video.pause();
      try {
        video.currentTime = 0;
      } catch {}
    }
  }, [isHovered]);

  return (
    <div
      className={`relative overflow-hidden w-full group ${className}`}
      style={{ height: calculatedHeight }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isHovered && <DefaultImage width={width} height={height} />}
      <img
        src={thumbnailUrl}
        alt={alt}
        className={`absolute left-0 top-0 object-cover object-center w-full h-full bg-[#101728] transition-opacity ${thumbCanLoad ? 'opacity-100' : 'opacity-0'} ${isHovered ? 'opacity-0' : 'opacity-100'}`}
        loading="eager"
        decoding="async"
        crossOrigin="anonymous"
      />
      <video
        src={videoUrl}
        className={`absolute left-0 top-0 object-cover object-center w-full h-full bg-[#101728] ${isHovered ? 'opacity-100' : 'opacity-0'}`}
        ref={videoRef}
        preload="metadata"
        muted
        loop
        playsInline
      />
    </div>
  );
};

const CustomImage: React.FC<ImageProps> = ({
  picUrl,
  alt = '图片',
  width = 200,
  height,
  className,
}) => {
  // 统一处理 URL 转换（在 hooks 中）
  const fullUrl = useMemo(() => {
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
  }, [picUrl]);
  const processedImageUrl = useMemo(() => getProcessedImageUrl(fullUrl, 'common'), [fullUrl]);

  // 条件渲染
  if (!picUrl || !fullUrl) {
    return <SmartImage src="" alt={alt} width={width} height={height} className={className} />;
  }

  // 检查是否为视频
  if (isVideoFile(fullUrl)) {
    const thumbnailUrl = `${fullUrl}?x-oss-process=video/snapshot,t_000,w_720,f_jpg`;
    return (
      <VideoComponent
        videoUrl={fullUrl}
        thumbnailUrl={thumbnailUrl}
        alt={alt}
        width={width}
        height={height}
        className={className}
      />
    );
  }

  // 非视频情况，使用 SmartImage 组件
  return (
    <SmartImage
      src={processedImageUrl}
      alt={alt}
      width={width}
      height={height}
      className={className}
      fill
    />
  );
};

export default CustomImage;
