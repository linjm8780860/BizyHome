'use client';

import { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import { X } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import SmartImage from '@/components/common/SmartImage';
import { Dialog, DialogContent, DialogTitle } from '@/components/common/ui/dialog';

// 动态背景模糊组件 - 根据当前显示的图片更新
const BackgroundBlur = ({
  coverUrls,
  currentIndex = 0,
}: {
  coverUrls: string[];
  currentIndex?: number;
}) => {
  const currentBgUrl = coverUrls[currentIndex] || coverUrls[0];

  return (
    <div
      className="absolute inset-0 z-0 blur-3xl opacity-30 scale-110 pointer-events-none transition-opacity duration-500 "
      style={{
        backgroundImage: `url(${currentBgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    />
  );
};

interface MediaSwiperProps {
  coverUrls: string[];
  alt?: string;
  className?: string;
  slidesPerView?: number | 'auto';
  maxHeight?: number;
  noBg?: boolean;
  noDetail?: boolean;
}

export default function MediaSwiper({
  coverUrls,
  alt = 'Preview',
  className = '',
  slidesPerView = 'auto',
  maxHeight = 900,
  noBg = false,
  noDetail = false,
}: MediaSwiperProps) {
  const [swiperActiveIndex, setSwiperActiveIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialIndex, setModalInitialIndex] = useState(0);

  if (!coverUrls || coverUrls.length === 0) {
    return null;
  }

  const calculatedSlidesPerView =
    slidesPerView === 'auto' ? (coverUrls.length === 1 ? 1 : 2) : slidesPerView;
  const calculatedSlidesPerGroup =
    slidesPerView === 'auto' ? (coverUrls.length === 1 ? 1 : 2) : slidesPerView;

  const handleSlideClick = (index: number) => {
    // 将 displayUrls 的索引映射回 coverUrls 的索引
    const actualIndex = index < coverUrls.length ? index : 0;
    setModalInitialIndex(actualIndex);
    setIsModalOpen(true);
  };

  return (
    <div
      className={`relative w-full rounded-xl overflow-hidden ${noBg ? '' : 'bg-slate-900'} flex items-center justify-center group ${className}`}
      style={{
        height: 'calc(100vh - 280px)',
        minHeight: '552px',
        maxHeight: `${slidesPerView === 1 || coverUrls.length === 1 ? maxHeight : 600}px`,
      }}
    >
      {/* 动态模糊背景 - 根据当前显示的图片更新 */}
      {!noBg && <BackgroundBlur coverUrls={coverUrls} currentIndex={swiperActiveIndex} />}

      {/* Swiper 轮播图 - 每次最多展示两个 */}
      <div
        className="relative z-10 w-full h-full select-none"
        style={{ userSelect: 'none' }}
        id="media-swiper-container"
        onMouseDown={e => {
          if (e.detail > 1) {
            e.preventDefault();
          }
        }}
      >
        <Swiper
          modules={[Navigation]}
          slidesPerView={calculatedSlidesPerView}
          slidesPerGroup={calculatedSlidesPerGroup}
          spaceBetween={6}
          loop={coverUrls.length >= 2}
          navigation={coverUrls.length > 1}
          pagination={false}
          onSlideChange={swiper => {
            const realIndex = swiper.realIndex ?? swiper.activeIndex;
            setSwiperActiveIndex(realIndex);
          }}
          className="w-full h-full"
        >
          {(() => {
            const displayUrls =
              coverUrls.length % 2 !== 0 && coverUrls.length > 1 && slidesPerView !== 1
                ? [...coverUrls, coverUrls[0]]
                : coverUrls;

            return displayUrls.map((mediaUrl, index) => {
              const isVideo = /\.(mp4|webm|ogg|mov|avi|mkv)(\?.*)?$/i.test(mediaUrl);
              const actualIndex = index < coverUrls.length ? index : 0;

              return (
                <SwiperSlide
                  key={index < coverUrls.length ? index : `duplicate-${index}`}
                  className={`flex items-center justify-center select-none ${!noDetail ? 'cursor-zoom-in' : ''}`}
                  style={{ userSelect: 'none' }}
                  onMouseDown={e => {
                    if (e.detail > 1) {
                      e.preventDefault();
                    }
                  }}
                  onClick={() => !noDetail && handleSlideClick(actualIndex)}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    {isVideo ? (
                      <video
                        src={mediaUrl}
                        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                        preload="auto"
                        controls
                        onClick={e => e.stopPropagation()}
                      />
                    ) : (
                      <div
                        className="relative w-full h-full select-none"
                        style={{ userSelect: 'none' }}
                      >
                        <SmartImage
                          src={mediaUrl}
                          alt={`${alt} - ${index + 1}`}
                          className="w-full h-full overflow-hidden rounded-lg"
                          contain
                        />
                      </div>
                    )}
                  </div>
                </SwiperSlide>
              );
            });
          })()}
        </Swiper>
      </div>

      {/* 弹窗预览 */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent
          className="max-w-[80vw] max-h-[80vh] p-0 border-none"
          hideCloseButton={true}
          id="media-swiper-modal-container"
        >
          <DialogTitle className="sr-only">媒体预览</DialogTitle>
          {/* 自定义关闭按钮 */}
          <button
            onClick={() => setIsModalOpen(false)}
            className="absolute right-4 top-4 z-[10000] rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none text-white hover:text-gray-300 bg-black/50 backdrop-blur-sm p-2 rounded-full"
            aria-label="关闭"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="w-[80vw] h-[80vh] flex items-center justify-center"
            id="media-swiper-modal"
          >
            <Swiper
              modules={[Navigation]}
              slidesPerView={1}
              slidesPerGroup={1}
              spaceBetween={0}
              loop={coverUrls.length > 1}
              navigation={coverUrls.length > 1}
              pagination={false}
              initialSlide={modalInitialIndex}
              style={{ width: '100%', height: '100%' }}
              className="w-full h-full"
            >
              {coverUrls.map((mediaUrl, index) => {
                const isVideo = /\.(mp4|webm|ogg|mov|avi|mkv)(\?.*)?$/i.test(mediaUrl);

                return (
                  <SwiperSlide
                    key={index}
                    className="flex items-center justify-center"
                    style={{ width: '100%', height: '100%', userSelect: 'none' }}
                  >
                    <div className="w-full h-full flex items-center justify-center p-4">
                      {isVideo ? (
                        <video
                          src={mediaUrl}
                          className="max-w-full max-h-full object-contain rounded-lg"
                          preload="auto"
                          controls
                        />
                      ) : (
                        <SmartImage
                          src={mediaUrl}
                          alt={`${alt} - ${index + 1}`}
                          className="w-full h-full object-contain rounded-lg"
                          contain
                          fill
                          unoptimized={true}
                        />
                      )}
                    </div>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
