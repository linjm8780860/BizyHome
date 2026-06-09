'use client';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import { BannerService, useBannerStore } from '@/services/bannerService';
import { getProcessedImageUrl } from '@/utils/utils';
import Image from 'next/image';
export default function Slideshow() {
  const { homeTopBanners } = useBannerStore();
  const displayBanners =
    homeTopBanners.length === 3 ? [...homeTopBanners, ...homeTopBanners] : homeTopBanners;
  const isLoop = Boolean(displayBanners.length >= 3);
  return (
    <>
      {displayBanners.length > 0 && (
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          loop={isLoop}
          centeredSlides={isLoop}
          slidesPerView={isLoop ? 1.4 : displayBanners.length}
          spaceBetween={16}
          navigation={isLoop}
          pagination={
            isLoop
              ? {
                  clickable: true,
                }
              : false
          }
          autoplay={
            isLoop
              ? {
                  delay: BannerService.getCarouselInterval(displayBanners) || 3000,
                  disableOnInteraction: false,
                }
              : false
          }
          className="w-full"
        >
          {displayBanners.map((banner, idx) => {
            return (
              <SwiperSlide key={`${banner.id}-${idx}`}>
                <div
                  className="relative w-full cursor-pointer aspect-[717/197] rounded-2xl overflow-hidden"
                  onClick={() => BannerService.handleBannerClick(banner)}
                >
                  <Image
                    src={getProcessedImageUrl(banner.image_url, 'banner')}
                    alt={banner.title || ''}
                    fill
                    style={{ objectFit: 'cover' }}
                    unoptimized
                  ></Image>
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      )}

      <style jsx global>
        {`
          /* 导航背景 */
          .swiper-button-prev,
          .swiper-button-next {
            width: 38px;
            height: 38px;
            border-radius: 20px;
            border: 1px solid transparent;
            background: transparent;
            transition: all 0.3s ease;
          }
          .swiper-button-prev {
            left: var(--swiper-navigation-sides-offset, 10%);
          }
          .swiper-button-next {
            right: var(--swiper-navigation-sides-offset, 10%);
          }

          .swiper-button-prev:hover,
          .swiper-button-next:hover {
            background: rgba(241, 245, 249, 0.2);
          }

          /* 导航箭头 */
          .swiper-button-prev:after,
          .swiper-button-next:after {
            color: #f1f5f9;
            font-size: 13px;
            font-weight: bold;
            transition: color 0.3s ease;
          }
          /* 分页 */
          .swiper-horizontal > .swiper-pagination-bullets .swiper-pagination-bullet,
          .swiper-pagination-horizontal.swiper-pagination-bullets .swiper-pagination-bullet {
            margin: 0 var(--swiper-pagination-bullet-horizontal-gap, 2.5px);
          }
          .swiper-slide-prev,
          .swiper-slide-next {
            opacity: 0.4;
            position: relative;
          }

          .swiper-pagination-bullet {
            width: 6px;
            height: 6px;
            background: #94a3b8;
            border-radius: 9px;
          }

          .swiper-pagination-bullet-active {
            width: 6px;
            height: 6px;
            background: #f8fafc;
            border-radius: 9px;
          }
        `}
      </style>
    </>
  );
}
