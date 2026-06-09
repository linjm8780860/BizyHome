'use client';

import { useState, useEffect, useRef } from 'react';
// import NextImage from 'next/image';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ArrowDownToLine, Trash2, X } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';
import { Button } from '@/components/ui/button';
import { vConfirm } from '@/components/vConfirm';
import { clientFetch } from '@/utils/clientFetch';
import { useTaskStore } from '@/store/taskStore';
// import { useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/common/carousel';
// import { useRouter } from 'next/navigation';
// import { Image as ImageIcon } from 'lucide-react';

interface ImageViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  imageUrls?: string[];
  initialIndex?: number;
  ouput_id: number;
  outputIds?: number[]; // 添加输出ID数组
  onImageDeleted?: (deletedOutputId?: number) => void;
  webAppId?: string;
  isExportMode?: boolean;
  isEditWorkflowMode?: boolean;
  setCoverImageUrl?: (url: string) => void;
  taskId?: number;
  hideActions?: boolean;
}

export default function ImageViewer({
  open,
  onOpenChange,
  imageUrl,
  imageUrls,
  initialIndex = 0,
  ouput_id,
  outputIds,
  onImageDeleted,
  // webAppId,
  // taskId,
  hideActions = false,
}: ImageViewerProps) {
  // const router = useRouter();
  // 如果提供了图片数组，使用它，否则只使用单个图片URL
  const images = imageUrls || [imageUrl];
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  // const [loading, setLoading] = useState(false); // 添加loading状态
  const [imageLoading, setImageLoading] = useState<{ [key: number]: boolean }>({}); // 图片加载状态
  // const searchParams = useSearchParams();
  const carouselApiRef = useRef<any>(null); // Carousel API引用
  const {
    // loadWorkflow,
    // // saveWorkflow,
    // clearCanvas,
    // setWorkflowJsonName,
  } = useTaskStore();

  // 重置状态
  useEffect(() => {
    if (open) {
      setCurrentIndex(initialIndex);
      setScale(1);
      setRotation(0);
      // 重置图片加载状态，所有图片默认为加载中
      setImageLoading({});
    }
  }, [open, initialIndex]);

  // 获取任务列表相关方法
  // const { tasksList, setTasksList } = useTaskStore();

  // 关闭查看器的处理函数
  const handleClose = () => {
    onOpenChange(false);
  };

  // 监听 Carousel 切换，重置缩放和旋转
  const handleSlideChange = (index: number) => {
    setCurrentIndex(index);
    setScale(1);
    setRotation(0);
  };

  // 放大图片
  const zoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 3));
  };

  // 缩小图片
  const zoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.5));
  };

  // 旋转图片
  const rotate = () => {
    setRotation(prev => (prev + 90) % 360);
  };

  const downloadImage = async () => {
    // 使用当前图片对应的output_id
    const currentOutputId = outputIds?.[currentIndex] || ouput_id;
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/ComfyTaskOutput/${currentOutputId}?token=${Cookies.get('auth_token')}`,
      '_blank'
    );
  };

  const deleteImage = async () => {
    setIsDeleteConfirmOpen(true);
    let isConfirm: boolean | undefined;
    try {
      isConfirm = await vConfirm('确定要删除该图片吗？', {
        // confirmText: '删除',
        cancelText: '再想想',
        confirmColor: 'bg-red-600',
        className: 'z-[1001]',
      });
    } finally {
      setIsDeleteConfirmOpen(false);
    }

    if (!isConfirm) return;

    // 使用当前图片对应的output_id
    const currentOutputId = outputIds?.[currentIndex] || ouput_id;

    const res = await clientFetch(`/w/v1/comfy/task/output/${currentOutputId}`, {
      method: 'DELETE',
    }).catch(error => {
      console.error('删除图片失败:', error);
      return { code: -1, error: true };
    });

    // 无论响应如何，强制关闭对话框
    handleClose();

    // 改进条件判断，涵盖更多可能的成功响应格式
    const isSuccess =
      !res.error &&
      (res.code === 0 ||
        res.status === 200 ||
        res.success === true ||
        res.ok === true ||
        (res.status >= 200 && res.status < 300) ||
        // 如果没有明确的错误标识，也认为是成功
        (!res.code && !res.status && !res.hasOwnProperty('success') && !res.error));

    // 使用回调通知而不是修改全局状态
    if (isSuccess) {
      if (onImageDeleted) {
        onImageDeleted(currentOutputId);
      }
    } else {
      // 即使删除失败，也调用回调来刷新任务列表，让用户看到最新状态
      if (onImageDeleted) {
        onImageDeleted(currentOutputId);
      }
    }
  };

  // 处理键盘按键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open || isDeleteConfirmOpen) return;

      switch (e.key) {
        case 'Escape':
          onOpenChange(false);
          break;
        case 'ArrowLeft':
          if (carouselApiRef.current) {
            carouselApiRef.current.scrollPrev();
          }
          break;
        case 'ArrowRight':
          if (carouselApiRef.current) {
            carouselApiRef.current.scrollNext();
          }
          break;
        case '+':
          zoomIn();
          break;
        case '-':
          zoomOut();
          break;
        case 'r':
          rotate();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onOpenChange, isDeleteConfirmOpen]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`z-[999] max-w-[95vw] max-h-[95vh] border-none bg-transparent p-0 shadow-none overflow-hidden ${
          isDeleteConfirmOpen ? 'pointer-events-none' : ''
        }`}
        hideCloseButton={true}
        onOpenAutoFocus={e => e.preventDefault()}
      >
        {/* 为屏幕阅读器添加标题，但视觉上隐藏 */}
        <DialogTitle className="sr-only">图片查看器</DialogTitle>

        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-[60] text-white/70 hover:text-white transition-opacity focus:outline-none"
          title="关闭"
        >
          <X className="w-8 h-8" />
        </button>

        {/* Loading 遮罩层 */}
        {/* {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
              <p className="text-white mt-4">处理中...</p>
            </div>
          </div>
        )} */}

        <div
          className="relative w-[95vw] h-[95vh] flex items-center justify-center"
          onClick={handleClose}
        >
          {/* Carousel 轮播图 */}
          <div className="relative w-full h-full flex items-center justify-center">
            <Carousel
              onSlideChange={handleSlideChange}
              setApi={api => {
                carouselApiRef.current = api;
              }}
              opts={{
                startIndex: initialIndex, // 初始化时就显示正确的图片
              }}
              className="w-full h-full"
            >
              <CarouselContent className="h-full" viewportClassName="h-full">
                {images.map((image, index) => (
                  <CarouselItem
                    key={index}
                    className="h-full flex items-center justify-center"
                    onClick={e => {
                      // 点击图片区域外关闭
                      if (e.target === e.currentTarget) {
                        handleClose();
                      }
                    }}
                  >
                    <div className="relative flex items-center justify-center w-[95vw] h-[95vh]">
                      {/* 图片加载动画 - 默认显示，图片加载完成后隐藏 */}
                      {imageLoading[index] !== false && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
                        </div>
                      )}
                      <img
                        src={`${image}?x-oss-process=image/format,webp`}
                        alt={`图片预览 ${index + 1}`}
                        className="max-w-full max-h-[90vh] object-contain transition-opacity duration-300"
                        onClick={e => e.stopPropagation()}
                        style={{
                          transform: `scale(${scale}) rotate(${rotation}deg)`,
                          transformOrigin: 'center center',
                          opacity: imageLoading[index] === false ? 1 : 0,
                          transition: `opacity 0.3s ease-in-out, transform 0.2s`,
                        }}
                        onLoad={() => {
                          setImageLoading(prev => ({ ...prev, [index]: false }));
                        }}
                        onError={() => {
                          setImageLoading(prev => ({ ...prev, [index]: false }));
                        }}
                      />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>

              {/* 导航按钮 - 只有多于一张图片时显示 */}
              {images.length > 1 && (
                <>
                  <div onClick={e => e.stopPropagation()}>
                    <CarouselPrevious className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 border-none text-white z-20" />
                  </div>
                  <div onClick={e => e.stopPropagation()}>
                    <CarouselNext className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 border-none text-white z-20" />
                  </div>

                  <div
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white bg-black/50 px-3 py-1 rounded-full z-20"
                    onClick={e => e.stopPropagation()}
                  >
                    {currentIndex + 1} / {images.length}
                  </div>
                </>
              )}
            </Carousel>
          </div>

          {/* 图片控制按钮 */}
          {!hideActions && (
            <div
              className="absolute bottom-4 right-4 flex space-x-2 z-10"
              onClick={e => e.stopPropagation()}
            >
              <VTooltip content="下载原图">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={downloadImage}
                >
                  <ArrowDownToLine className="h-5 w-5" />
                </Button>
              </VTooltip>
              <VTooltip content="删除">
                <Button
                  className="bg-red-600 hover:bg-red-600/80"
                  variant={'secondary'}
                  onClick={deleteImage}
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </VTooltip>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
