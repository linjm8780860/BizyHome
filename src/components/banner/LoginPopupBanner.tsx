'use client';

import React, { useState, useEffect } from 'react';
import { Banner } from '@/types/banner';
import { BannerService } from '@/services/bannerService';
import { getProcessedImageUrl } from '@/utils/utils';

interface LoginPopupBannerProps {
  banners: Banner[];
  onClose: () => void;
}

export default function LoginPopupBanner({ banners, onClose }: LoginPopupBannerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const currentBanner = banners[currentIndex];
  const shouldCarousel = banners.length > 1;
  const interval = BannerService.getCarouselInterval(banners);

  // 轮播逻辑
  useEffect(() => {
    if (!shouldCarousel || !interval) return;

    const timer = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % banners.length);
    }, interval);

    return () => clearInterval(timer);
  }, [shouldCarousel, interval, banners.length]);

  // 处理关闭
  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300); // 等待动画完成
  };

  // 处理banner点击
  const handleBannerClick = () => {
    if (!currentBanner.jump_url || currentBanner.jump_type === 0) {
      return;
    }

    onClose();
    BannerService.handleBannerClick(currentBanner);
  };

  if (!currentBanner) return null;

  return (
    <>
      {/* 遮罩层 */}
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-[1000] transition-opacity duration-300 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={handleClose}
      />

      {/* 弹框内容 */}
      <div
        className={`pointer-events-none fixed inset-0 z-[1000] flex items-center justify-center p-4 transition-all duration-300 ${
          isVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={handleBannerClick}
          className="pointer-events-auto cursor-pointer bg-transparent p-0"
          aria-label={currentBanner.title || 'banner'}
        >
          {currentBanner.image_url && (
            <img
              key={currentIndex}
              src={getProcessedImageUrl(currentBanner.image_url, 'banner')}
              alt={currentBanner.title}
              className="block h-auto w-[92vw] max-h-[80vh] max-w-[600px] rounded-xl object-contain transition-all duration-500 ease-in-out"
              loading="lazy"
            />
          )}
        </button>
      </div>
    </>
  );
}
