'use client';

import React, { useMemo } from 'react';
import { Image as NextImage } from 'next/dist/client/image-component';
import { isGifImage, stripWebpConversionForGif } from '@/utils/utils';

/**
 * 全局替代 `next/image`：
 * - `.gif`：强制使用原生 `<img>`，避免动画/帧被转码丢失
 */
export type StaticImageData = {
  src: string;
  height: number;
  width: number;
  blurDataURL?: string;
};

// 为兼容项目里可能存在的 value import（极少数情况），提供一个运行时占位。
// 该值在代码中通常只用于类型。
export const StaticImageData = {} as StaticImageData;

type Props = {
  src: any;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  unoptimized?: boolean;
  loading?: 'eager' | 'lazy';
  sizes?: string;
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  onError?: React.ReactEventHandler<HTMLImageElement>;
};

export default function SmartNextImage(props: Props) {
  const {
    src,
    alt,
    width,
    height,
    fill,
    className,
    style,
    priority,
    unoptimized,
    loading,
    sizes,
    onLoad,
    onError,
  } = props;

  const nativeSrc =
    typeof src === 'string'
      ? src
      : // Next 的 StaticImageData/StaticImport 也可以视作对象，内部有 src 字段
        typeof src === 'object' && src && typeof (src as any).src === 'string'
        ? (src as any).src
        : '';

  const { shouldUseNativeImg, displaySrc } = useMemo(() => {
    if (!nativeSrc) return { shouldUseNativeImg: false, displaySrc: '' };
    const isGif = isGifImage(nativeSrc);
    return {
      shouldUseNativeImg: isGif,
      displaySrc: isGif ? stripWebpConversionForGif(nativeSrc) : nativeSrc,
    };
  }, [nativeSrc]);

  if (!shouldUseNativeImg) {
    // 非 gif 继续走 next/image（包含 webp）
    return (
      <NextImage
        // next/image 支持 StaticImport/StaticImageData/字符串 URL，这里直接透传
        src={src}
        alt={alt}
        width={width}
        height={height}
        fill={fill}
        className={className}
        style={style}
        priority={priority}
        unoptimized={unoptimized}
        loading={loading}
        sizes={sizes}
        onLoad={onLoad as any}
        onError={onError as any}
      />
    );
  }

  // gif 强制原生 <img>
  const imgStyle: React.CSSProperties = fill
    ? {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        ...(style || {}),
      }
    : style || {};

  return (
    <img
      src={displaySrc}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      className={className}
      style={imgStyle}
      loading={loading || (priority ? 'eager' : 'lazy')}
      decoding="async"
      crossOrigin="anonymous"
      onLoad={onLoad}
      onError={onError}
    />
  );
}
