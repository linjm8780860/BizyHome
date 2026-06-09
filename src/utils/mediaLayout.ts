import { CSSProperties } from 'react';

export interface MediaLayoutStyle extends CSSProperties {
  maxWidth: string;
  maxHeight: string;
}

/**
 * 获取媒体展示布局样式（全屏详情页逻辑）
 * @param width 原始宽度
 * @param height 原始高度
 * @param options 配置项
 * @returns CSSProperties
 */
export function getMediaLayoutStyle(
  width?: number | string,
  height?: number | string,
  options: {
    baseMaxWidth?: string;
    baseMaxHeight?: string;
  } = {}
): MediaLayoutStyle {
  const nW = typeof width === 'string' ? parseInt(width, 10) : width;
  const nH = typeof height === 'string' ? parseInt(height, 10) : height;

  const hasDimensions = !!(nW && nH && !isNaN(nW) && !isNaN(nH));
  const ratio = hasDimensions ? nW / nH : 0;
  const isLandscape = ratio > 1;

  let maxWidth = options.baseMaxWidth || '96%';
  let maxHeight = options.baseMaxHeight || '96%';

  if (ratio > 0) {
    if (ratio < 0.8) {
      // 竖长图 (e.g. 9:16) - 充分利用垂直空间
      maxWidth = '100%';
      maxHeight = '99%';
    } else if (ratio < 1.2) {
      // 方形或接近方形 (e.g. 1:1, 4:5) - 保持适度留白
      maxWidth = '92%';
      maxHeight = '92%';
    } else if (ratio < 1.8) {
      // 普通横图 (e.g. 4:3, 16:9) - 较大展示
      maxWidth = '92%';
      maxHeight = '92%';
    } else if (ratio < 2.4) {
      // 宽图 - 限制宽度
      maxWidth = '85%';
      maxHeight = '90%';
    } else {
      // 极宽图 - 强限制
      maxWidth = '75%';
      maxHeight = '85%';
    }
  }

  return {
    aspectRatio: hasDimensions ? `${nW} / ${nH}` : undefined,
    width: hasDimensions ? (isLandscape ? '100%' : 'auto') : '100%',
    height: hasDimensions ? (isLandscape ? 'auto' : '100%') : '100%',
    maxWidth,
    maxHeight,
  } as MediaLayoutStyle;
}
