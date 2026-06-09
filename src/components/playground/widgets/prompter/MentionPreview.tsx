'use client';

import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { UploadedAsset } from '../../types';
import { PlayIcon, Volume2Icon, VolumeXIcon, Music } from 'lucide-react';
import dynamic from 'next/dynamic';

const VUploadAudio = dynamic(() => import('@/components/common/upload/vUploadAudio'), {
  ssr: false,
});

const MAX_WIDTH = 320;
const MAX_HEIGHT = 240;
const VIEWPORT_PADDING = 8;
const PREVIEW_GAP = 8;

export interface MentionPreviewProps {
  asset: UploadedAsset;
  anchorElement: HTMLElement;
  isVisible: boolean;
  onHoverPreview: (isHovering: boolean) => void;
}

export const MentionPreview: React.FC<MentionPreviewProps> = ({
  asset,
  anchorElement,
  isVisible,
  onHoverPreview,
}) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [isPositionReady, setIsPositionReady] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [isMediaReady, setIsMediaReady] = useState(asset.type === 'audio');

  // 计算等比例缩放后的尺寸
  const calculateDimensions = useCallback((naturalWidth: number, naturalHeight: number) => {
    let width = naturalWidth;
    let height = naturalHeight;

    // 等比例缩放到最大范围内
    if (width > MAX_WIDTH || height > MAX_HEIGHT) {
      const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
      width = width * ratio;
      height = height * ratio;
    }

    setDimensions({ width, height });
  }, []);

  // 视频加载完成
  const handleVideoLoaded = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const video = e.currentTarget;
      calculateDimensions(video.videoWidth, video.videoHeight);
      setVideoLoaded(true);
      setIsMediaReady(true);
    },
    [calculateDimensions]
  );

  // 图片加载完成
  const handleImageLoaded = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      calculateDimensions(img.naturalWidth, img.naturalHeight);
      setIsMediaReady(true);
    },
    [calculateDimensions]
  );

  // 切换静音
  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    setDimensions({ width: 0, height: 0 });
    setVideoLoaded(false);
    setIsMediaReady(asset.type === 'audio');
  }, [asset.id, asset.type, asset.url]);

  useEffect(() => {
    // 自动播放视频
    if (asset.type === 'video' && videoRef.current && videoLoaded) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  }, [asset.type, videoLoaded]);

  const getFallbackSize = useCallback(() => {
    if (asset.type === 'audio') {
      return { width: MAX_WIDTH, height: MAX_HEIGHT };
    }

    return {
      width: dimensions.width || MAX_WIDTH,
      height: dimensions.height || MAX_HEIGHT,
    };
  }, [asset.type, dimensions.height, dimensions.width]);

  const updatePosition = useCallback(() => {
    const anchorRect = anchorElement.getBoundingClientRect();
    const previewRect = previewRef.current?.getBoundingClientRect();
    const fallbackSize = getFallbackSize();

    const previewWidth = previewRect?.width || fallbackSize.width;
    const previewHeight = previewRect?.height || fallbackSize.height;

    let top = anchorRect.top - previewHeight - PREVIEW_GAP;
    const bottomTop = anchorRect.bottom + PREVIEW_GAP;

    // 优先展示在上方，空间不够时切到底部，并始终限制在视口内。
    if (top < VIEWPORT_PADDING) {
      top = bottomTop;
    }
    top = Math.min(
      Math.max(VIEWPORT_PADDING, top),
      Math.max(VIEWPORT_PADDING, window.innerHeight - previewHeight - VIEWPORT_PADDING)
    );

    let left = anchorRect.left + anchorRect.width / 2 - previewWidth / 2;
    left = Math.min(
      Math.max(VIEWPORT_PADDING, left),
      Math.max(VIEWPORT_PADDING, window.innerWidth - previewWidth - VIEWPORT_PADDING)
    );

    setPosition(prev => (prev.top === top && prev.left === left ? prev : { top, left }));
    setIsPositionReady(true);
  }, [anchorElement, getFallbackSize]);

  useLayoutEffect(() => {
    setIsPositionReady(false);
    updatePosition();

    const rafId = window.requestAnimationFrame(updatePosition);
    const handleScroll = () => updatePosition();
    const handleResize = () => updatePosition();

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [updatePosition]);

  const shouldShowPreview = isVisible && isPositionReady && isMediaReady;

  // 渲染媒体内容
  const renderMedia = () => {
    if (!asset.url) return null;

    if (asset.type === 'video') {
      return (
        <div
          className="relative rounded-t-2xl overflow-hidden bg-black"
          style={{
            width: dimensions.width || MAX_WIDTH,
            height: dimensions.height || MAX_HEIGHT,
          }}
        >
          {/* 播放图标 */}
          {!videoLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <PlayIcon className="w-10 h-10 text-white opacity-80" />
            </div>
          )}

          <video
            ref={videoRef}
            src={asset.url}
            className="w-full h-full object-contain"
            muted={isMuted}
            loop
            playsInline
            onLoadedMetadata={handleVideoLoaded}
          />

          {/* 渐变遮罩 */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent pointer-events-none" />

          {/* 标题 */}
          <div className="absolute top-3 left-3 text-white font-medium text-sm drop-shadow-lg">
            {asset.refId}
          </div>

          {/* 静音按钮 */}
          <button
            onClick={toggleMute}
            className="absolute top-3 right-3 p-1.5 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
          >
            {isMuted ? (
              <VolumeXIcon className="w-4 h-4 text-white" />
            ) : (
              <Volume2Icon className="w-4 h-4 text-white" />
            )}
          </button>
        </div>
      );
    }

    if (asset.type === 'image') {
      return (
        <div
          className="relative rounded-t-2xl overflow-hidden bg-slate-100"
          style={{
            width: dimensions.width || MAX_WIDTH,
            height: dimensions.height || MAX_HEIGHT,
          }}
        >
          <img
            src={asset.url}
            alt={asset.refId}
            className="w-full h-full object-contain"
            onLoad={handleImageLoaded}
          />

          {/* 渐变遮罩 */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent pointer-events-none" />

          {/* 标题 */}
          <div className="absolute top-3 left-3 text-white font-medium text-sm drop-shadow-lg">
            {asset.refId}
          </div>
        </div>
      );
    }

    // 音频或其他类型
    return (
      <div
        className="relative rounded-t-2xl overflow-hidden bg-slate-900 flex flex-col items-center justify-center p-4 shadow-inner"
        style={{
          width: MAX_WIDTH,
          height: 180,
        }}
      >
        <div className="text-center mb-6 z-10 relative">
          <div className="mx-auto mb-2 w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <Music className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-white font-medium text-sm drop-shadow-sm">{asset.refId}</div>
          <div className="text-slate-400 text-xs mt-1 tracking-wide">AUDIO PREVIEW</div>
        </div>

        <div className="w-full px-2 z-10 pb-2">
          {/* 这里复用系统的播放组件，禁止修改，只纯净播放 */}
          <VUploadAudio
            previewPrc={asset.url}
            disabled={true}
            className="w-full bg-slate-800/80 border-slate-700 h-[40px]"
          />
        </div>

        {/* 背景渐变光晕 */}
        <div className="absolute inset-0 bg-gradient-to-b from-blue-900/20 to-slate-900 pointer-events-none" />
      </div>
    );
  };

  return (
    <div
      ref={previewRef}
      className="fixed z-[100] preview-container"
      style={{
        top: position.top,
        left: position.left,
        visibility: isPositionReady ? 'visible' : 'hidden',
        opacity: shouldShowPreview ? 1 : 0,
        pointerEvents: shouldShowPreview ? 'auto' : 'none',
        transition: 'opacity 140ms ease-out',
      }}
      onMouseEnter={() => {
        onHoverPreview(true);
      }}
      onMouseLeave={e => {
        // 检查鼠标是否移动到预览框外部（而不是内部子元素）
        const relatedTarget = e.relatedTarget as HTMLElement | null;
        const isMovingToInternal = previewRef.current?.contains(relatedTarget);

        if (!isMovingToInternal) {
          onHoverPreview(false);
        }
      }}
    >
      <div className="rounded-2xl overflow-hidden">
        {/* 媒体内容区域 */}
        {renderMedia()}
      </div>
    </div>
  );
};
