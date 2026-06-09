'use client';

import Image from 'next/image';
import React, { useMemo, useState, useEffect, useLayoutEffect, useRef } from 'react';
import defaultPic from '@/assets/images/default-pic.png';
import { Image as ImageIcon } from 'lucide-react';

// 从 URL 中提取 image_size 参数的工具函数
export const getImageSizeFromUrl = (src: string): null | { width: number; height: number } => {
  if (!src) return null;

  const match = src.match(/[?&]image_size=(\d+)\*(\d+)/);
  if (match) {
    const w = parseInt(match[1], 10);
    const h = parseInt(match[2], 10);
    if (!isNaN(w) && !isNaN(h) && w > 0 && h > 0) {
      return { width: w, height: h };
    }
  }
  return null;
};

// 根据 image_size 计算图片显示样式（供外部组件使用）
export const getImageDisplayStyles = (
  imageSize: { width: number; height: number } | null,
  contain: boolean
) => {
  if (contain) {
    return {
      imageClassName: 'object-contain object-center',
      containerStyle: {} as React.CSSProperties,
    };
  }
  if (!imageSize) {
    return {
      imageClassName: 'object-cover object-center',
      containerStyle: {} as React.CSSProperties,
    };
  }

  const aspectRatio = imageSize.width / imageSize.height;

  let imageClassName = 'object-cover object-center';
  let containerStyle: React.CSSProperties = {};

  if (aspectRatio > 2) {
    // 宽高比 > 2：宽100%，垂直居中
    imageClassName = 'object-contain object-center';
    containerStyle = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    };
  } else if (1 / aspectRatio > 2) {
    // 高宽比 > 2：高100%，水平居中
    imageClassName = 'object-contain object-center';
    containerStyle = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    };
  } else {
    imageClassName = 'object-cover object-top';
  }

  return { imageClassName, containerStyle };
};

interface SmartImageProps {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  contain?: boolean;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
}

// 占位组件（内部使用）
const DefaultImage = ({ width, height }: { width: number; height?: number }) => {
  const calculatedHeight = height || width * 1.3333; // 使用传入的height或计算3:4比例
  return (
    <div
      style={{ height: `${calculatedHeight}px` }}
      className="w-full flex flex-col box-border bg-gray-900/30 justify-center items-center"
    >
      <Image src={defaultPic} alt="" width={width / 2} height={calculatedHeight / 2} />
      <p className="text-gray-400 pb-8">暂无图片</p>
    </div>
  );
};
/**
 * 智能图片组件，统一处理图片展示
 * - 检查 URL 是否有 image_size 参数
 * - 如果有：显示占位图 + 根据宽高比调整显示策略
 *   - 宽高比 > 2：宽100%，垂直居中
 *   - 高宽比 > 2：高100%，水平居中
 *   - 否则使用原逻辑（object-cover）
 * - 如果没有：使用原逻辑（object-cover），不显示占位图
 */
const SmartImage = ({
  src,
  alt = '图片',
  width,
  height,
  className = '',
  fill = false,
  contain = false,
  priority = false,
  unoptimized = false,
}: SmartImageProps) => {
  // 使用 useRef 来缓存已加载的图片，避免重新加载时闪烁
  const loadedImagesRef = React.useRef<Set<string>>(new Set());
  const imgRef = useRef<HTMLImageElement>(null);
  const [imageLoaded, setImageLoaded] = useState(() => {
    // 如果图片已经在缓存中，直接返回 true
    return loadedImagesRef.current.has(src);
  });
  const [isError, setIsError] = useState(false);

  // 当 src 变化时，检查是否已加载过
  useEffect(() => {
    setIsError(false);
    if (loadedImagesRef.current.has(src)) {
      setImageLoaded(true);
    } else {
      setImageLoaded(false);
    }
  }, [src]);

  // 图片挂载后，检查是否已解码完成，如果是则主动结束 loading
  useLayoutEffect(() => {
    const el = imgRef.current;
    if (el?.complete && el.naturalHeight > 0) {
      handleLoad();
    }
  }, [src]);

  // 图片加载完成时，添加到缓存
  const handleLoad = () => {
    loadedImagesRef.current.add(src);
    setImageLoaded(true);
  };

  // 从 URL 字符串中直接提取 image_size 参数（使用正则匹配）
  const imageSize = useMemo(() => getImageSizeFromUrl(src), [src]);

  // 根据宽高比决定显示方式
  const { imageClassName, containerStyle: baseContainerStyle } = useMemo(
    () => getImageDisplayStyles(imageSize, contain),
    [imageSize, contain]
  );

  // 判断是否应该使用 fill 模式：
  // 注意：如果没有 width/height 且没有 imageSize，不使用 fill 模式，让图片自然显示
  const shouldUseFill = fill || imageSize != null;

  // 计算最终的宽高
  const finalWidth = width || imageSize?.width || 600;
  const finalHeight = height || imageSize?.height || 800;

  // 容器样式
  const finalContainerStyle = useMemo(() => {
    const baseStyle = baseContainerStyle || {};
    if (width && height && !fill) {
      return {
        ...baseStyle,
        width: `${width}px`,
        height: `${height}px`,
        overflow: 'hidden',
      };
    }
    // 如果没有设置宽高，但有 imageSize，使用 aspect-ratio 来撑起容器
    if (!width && !height && imageSize) {
      const aspectRatio = imageSize.width / imageSize.height;
      return {
        ...baseStyle,
        aspectRatio: `${aspectRatio}`,
        width: '100%',
        overflow: 'hidden',
      };
    }
    // 如果既没有 width/height 也没有 imageSize，让容器宽度占满父容器，高度由图片撑起
    if (!width && !height && !imageSize) {
      return {
        ...baseStyle,
        width: '100%',
      };
    }
    return baseStyle;
  }, [baseContainerStyle, width, height, fill, imageSize]);

  // 统一的错误处理
  const handleError = () => {
    setIsError(true);
    setImageLoaded(true);
  };

  // 统一的 Image 组件基础属性
  const baseImageProps = {
    src,
    alt,
    priority,
    unoptimized,
    onLoad: handleLoad,
    onError: handleError,
    className: `${imageClassName} transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`,
  };

  // 渲染 Image 组件
  const renderImage = () => {
    if (shouldUseFill) {
      return (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className={`absolute inset-0 w-full h-full ${baseImageProps.className}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          crossOrigin="anonymous"
          onLoad={handleLoad}
          onError={handleError}
        />
      );
    }

    // 如果没有 width/height 也没有 imageSize，让图片宽度占满父容器，高度等比放大
    if (!width && !height && !imageSize) {
      if (contain) {
        // contain 模式下，使用 fill 模式，让图片填充容器但不超出
        return (
          <div className={`relative ${className}`} style={finalContainerStyle}>
            <img
              ref={imgRef}
              src={src}
              alt={alt}
              className={`${imageClassName} absolute inset-0 w-full h-full object-contain transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              crossOrigin="anonymous"
              onLoad={handleLoad}
              onError={handleError}
            />
          </div>
        );
      }
      // 非 contain 模式，使用 w-full h-auto 让图片宽度占满，高度等比
      return (
        <div className={`relative ${className}`} style={finalContainerStyle}>
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            className={`${imageClassName} transition-opacity w-full h-auto ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            crossOrigin="anonymous"
            onLoad={handleLoad}
            onError={handleError}
          />
        </div>
      );
    }
  };
  return (
    <div className={`relative ${className}`} style={finalContainerStyle}>
      <style>{`
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
      {isError ? (
        <DefaultImage width={finalWidth} height={finalHeight} />
      ) : (
        <>
          {/* Placeholder: 更具质感的占位 & 闪烁 */}
          {!imageLoaded && (
            <div className="w-full h-full inset-0 bg-[#1A1A24] flex items-center justify-center z-10">
              {/* 细腻的闪烁效果 */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.03] to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
              <ImageIcon className="w-8 h-8 text-white/[0.03]" />
            </div>
          )}
          {renderImage()}
        </>
      )}
    </div>
  );
};
export default React.memo(SmartImage);
