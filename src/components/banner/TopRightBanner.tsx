'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Banner } from '@/types/banner';
import { BannerService } from '@/services/bannerService';
import { getProcessedImageUrl } from '@/utils/utils';

interface TopRightBannerProps {
  banners: Banner[];
  className?: string;
}

export default function TopRightBanner({ banners, className = '' }: TopRightBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const shouldCarousel = banners.length > 1;
  const interval = BannerService.getCarouselInterval(banners);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    if (!shouldCarousel || !interval) return;
    clearTimer();
    timerRef.current = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % banners.length);
    }, interval);
  }, [shouldCarousel, interval, banners.length, clearTimer]);

  // 根据 isPaused 控制定时器
  useEffect(() => {
    if (isPaused) {
      clearTimer();
    } else {
      startTimer();
    }
    return clearTimer;
  }, [isPaused, startTimer, clearTimer]);

  const handleMouseEnter = useCallback(() => setIsPaused(true), []);
  const handleMouseLeave = useCallback(() => setIsPaused(false), []);

  // 手动切换
  const switchTo = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex(prev => (prev - 1 + banners.length) % banners.length);
  }, [banners.length]);

  const goNext = useCallback(() => {
    setActiveIndex(prev => (prev + 1) % banners.length);
  }, [banners.length]);

  const handleBannerClick = () => {
    const banner = banners[activeIndex];
    if (banner) BannerService.handleBannerClick(banner);
  };

  if (!banners[activeIndex] || !isVisible) return null;

  return (
    <div
      className={`hidden lg:block ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="relative rounded-lg shadow-lg overflow-hidden w-auto h-auto group">
        {/* 图片容器：所有图叠放，通过 opacity 控制可见性实现交叉淡入淡出 */}
        <div className="cursor-pointer relative" onClick={handleBannerClick}>
          {banners.map((banner, index) => (
            <img
              key={banner.id || index}
              src={getProcessedImageUrl(banner.image_url, 'banner')}
              alt={banner.title}
              className={`w-full h-auto transition-opacity duration-500 ease-in-out ${
                index === activeIndex ? 'relative' : 'absolute inset-0'
              }`}
              style={{ opacity: index === activeIndex ? 1 : 0 }}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          ))}
        </div>

        {/* 轮播指示器 */}
        {shouldCarousel && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex space-x-1">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => switchTo(index)}
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  index === activeIndex ? 'bg-white' : 'bg-white/50 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        )}

        {/* 左右切换按钮 */}
        {shouldCarousel && (
          <>
            <button
              onClick={goPrev}
              className="absolute left-1 top-1/2 -translate-y-1/2 w-5 h-5 bg-black/20 hover:bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <button
              onClick={goNext}
              className="absolute right-7 top-1/2 -translate-y-1/2 w-5 h-5 bg-black/20 hover:bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
