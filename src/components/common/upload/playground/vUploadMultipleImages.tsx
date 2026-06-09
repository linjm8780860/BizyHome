'use client';

import { useState, useRef, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatToWebp, imageToOss } from '../imageToOss';
import { showErrorToast } from '@/utils/toast';
import { IMAGE_ACCEPT_WITHOUT_SVG } from '../constants';
import { isSvgFile } from '../utils';
import {
  DndContext,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import SortableImageItem from './SortableImageItem';

interface VUploadMultipleImagesProps {
  className?: string;
  maxCount?: number;
  onChange?: (images: string[]) => void;
  defaultImages?: string[];
  disabled?: boolean;
  showEditButton?: boolean;
  fileTypeSite?: string;
}

const CARD_WIDTH = 128;

const VUploadMultipleImages = ({
  className,
  maxCount = 9,
  onChange,
  defaultImages = [],
  disabled = false,
  fileTypeSite,
}: VUploadMultipleImagesProps) => {
  const [images, setImages] = useState<string[]>(defaultImages);
  const [uploadingIndexes, setUploadingIndexes] = useState<Set<number>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isInitialMount = useRef(true);
  const lastEmittedImagesRef = useRef<string>('');
  const [containerWidth, setContainerWidth] = useState<number>(CARD_WIDTH);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isContainerHovered, setIsContainerHovered] = useState<boolean>(false);
  const [isDragMode, setIsDragMode] = useState<boolean>(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // 同步 defaultImages 变化到内部状态
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      const initialImages = defaultImages.filter(img => img);
      lastEmittedImagesRef.current = JSON.stringify(initialImages);
      return;
    }
    const currentDefault = JSON.stringify(defaultImages.filter(img => img));
    const currentImages = JSON.stringify(images.filter(img => img));
    if (currentDefault !== currentImages && currentDefault !== lastEmittedImagesRef.current) {
      setImages(defaultImages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultImages]);

  useEffect(() => {
    if (isInitialMount.current) {
      return;
    }
    const finalImages = images.filter(img => img);
    const finalImagesStr = JSON.stringify(finalImages);

    if (finalImagesStr !== lastEmittedImagesRef.current) {
      lastEmittedImagesRef.current = finalImagesStr;
      setTimeout(() => {
        onChange?.(finalImages);
      }, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  // 监听容器尺寸变化，动态计算布局
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth || CARD_WIDTH);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleDeleteImage = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
  };

  const getImageDimensions = async (
    file: File
  ): Promise<{ width: number; height: number } | null> => {
    try {
      const imageBitmap = await createImageBitmap(file, {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      const dimensions = {
        width: imageBitmap.width,
        height: imageBitmap.height,
      };
      imageBitmap.close();
      return dimensions;
    } catch (error) {
      console.error('获取图片尺寸失败:', error);
      return null;
    }
  };

  const validateFile = async (file: File): Promise<boolean> => {
    if (isSvgFile(file)) {
      showErrorToast('暂不支持 SVG 图片，请选择 PNG、JPG、JPEG、GIF 或 WebP 格式。');
      return false;
    }

    if (!file.type.startsWith('image/')) {
      showErrorToast('文件格式不对，只支持图片。');
      return false;
    }

    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      showErrorToast('文件大小不能超过20MB，请选择较小的文件。');
      return false;
    }

    try {
      const dimensions = await getImageDimensions(file);
      if (!dimensions) {
        showErrorToast('图片加载失败，请选择其他图片。');
        return false;
      }

      const maxDimension = 8192;
      const isValid = dimensions.width <= maxDimension && dimensions.height <= maxDimension;
      if (!isValid) {
        showErrorToast('图片尺寸不能超过8192x8192像素，请选择较小的图片。');
      }
      return isValid;
    } catch {
      showErrorToast('图片验证失败，请选择其他图片。');
      return false;
    }
  };

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    try {
      const dimensions = await getImageDimensions(file);

      let finalUrl: string;
      if (file.type === 'image/gif') {
        // GIF 直接上传，不转 WebP
        const { url } = await imageToOss(file, fileTypeSite || 'img', () => {});
        finalUrl = dimensions
          ? `${url}${url.includes('?') ? '&' : '?'}image_size=${dimensions.width}*${dimensions.height}`
          : url;
      } else {
        const { file: webpFile } = await formatToWebp(file);
        const { url } = await imageToOss(webpFile, fileTypeSite || 'img', () => {});
        finalUrl = dimensions
          ? `${url}${url.includes('?') ? '&' : '?'}image_size=${dimensions.width}*${dimensions.height}`
          : url;
      }

      return finalUrl;
    } catch (error) {
      console.error('上传失败:', error);
      showErrorToast(`图片 ${file.name} 上传失败，请重试`);
      return null;
    }
  };

  const handleMultipleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = maxCount - images.filter(img => img).length;
    if (remainingSlots <= 0) {
      showErrorToast(`最多只能上传 ${maxCount} 张图片`);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      showErrorToast(`最多只能再上传 ${remainingSlots} 张图片，已自动选择前 ${remainingSlots} 张`);
    }

    const validationResults: boolean[] = [];
    for (let i = 0; i < filesToProcess.length; i++) {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      const ok = await validateFile(filesToProcess[i]);
      validationResults.push(ok);
    }
    const validFiles = filesToProcess.filter((_, index) => validationResults[index]);

    if (validFiles.length === 0) {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const newImages = [...images];
    const uploadingSet = new Set<number>();
    validFiles.forEach((_, i) => {
      const insertIndex = images.length + i;
      newImages[insertIndex] = ''; // 占位符
      uploadingSet.add(insertIndex);
    });
    setImages(newImages);
    setUploadingIndexes(uploadingSet);

    const uploadInBatches = async (files: File[], batchSize: number = 2) => {
      for (let i = 0; i < files.length; i += batchSize) {
        const batch = files.slice(i, i + batchSize);
        const batchPromises = batch.map(async (file, batchIndex) => {
          const globalIndex = i + batchIndex;
          const insertIndex = images.length + globalIndex;

          await new Promise(resolve => setTimeout(resolve, 0));

          const url = await uploadSingleFile(file);

          if (url) {
            setImages(prev => {
              const updated = [...prev];
              updated[insertIndex] = url;
              return updated;
            });
            setUploadingIndexes(prev => {
              const updated = new Set(prev);
              updated.delete(insertIndex);
              return updated;
            });
            return url;
          } else {
            setImages(prev => {
              const updated = [...prev];
              updated[insertIndex] = '';
              return updated;
            });
            setUploadingIndexes(prev => {
              const updated = new Set(prev);
              updated.delete(insertIndex);
              return updated;
            });
            return null;
          }
        });

        await Promise.all(batchPromises);

        if (i + batchSize < files.length) {
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
    };

    await uploadInBatches(validFiles, 2);

    setImages(prev => prev.filter(img => img));

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerFileSelect = () => {
    if (disabled) return;
    if (images.filter(img => img).length >= maxCount) {
      showErrorToast(`最多只能上传 ${maxCount} 张图片`);
      return;
    }
    fileInputRef.current?.click();
  };

  const showAddButton = images.length > 0 && images.length < maxCount;

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // 拖拽结束处理
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (over && active.id !== over.id) {
      const oldIndex = images.findIndex((_, i) => `image-${i}` === active.id);
      const newIndex = images.findIndex((_, i) => `image-${i}` === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const newImages = arrayMove(images, oldIndex, newIndex);
        setImages(newImages);
      }
    }

    // 拖拽结束时自动退出拖拽模式
    setIsDragMode(false);
  };

  // 拖拽开始处理
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
    // 拖拽开始时自动进入拖拽模式并确保展开状态
    setIsDragMode(true);
    setIsContainerHovered(true);
  };

  // 计算每张图片的样式：默认堆叠，hover 时展开
  const getImageStyle = (index: number) => {
    const totalItems = images.length + (showAddButton ? 1 : 0);
    let left = 0;

    // 在容器 hover 或拖拽模式下展开
    if ((isContainerHovered || isDragMode) && totalItems > 1) {
      // 计算需要的总宽度
      const totalWidthNeeded = totalItems * CARD_WIDTH;
      // 如果容器宽度足够，则紧挨着排列
      // 如果不够，则按比例缩小间距
      const step =
        totalWidthNeeded <= containerWidth
          ? CARD_WIDTH
          : Math.max(0, (containerWidth - CARD_WIDTH) / (totalItems - 1));
      left = index * step;
    }

    // 悬停某张卡时向上位移（拖拽模式下禁用）
    const translateY = !isDragMode && isContainerHovered && hoveredIndex === index ? -10 : 0;
    const rotation = (index % 2 === 0 ? 1 : -1) * ((index % 3) + 1) * 3;
    // z-index 计算：hover 时到最上面，展开时和添加按钮一起递减，未展开时递减
    const zIndex =
      hoveredIndex === index
        ? 1000
        : isContainerHovered || isDragMode
          ? totalItems - index
          : images.length - index;

    // 统一使用 left 来固定位置，transform 只用于 translateY 和旋转
    return {
      left: `${left}px`,
      transform: `translateY(${translateY}px) rotate(${rotation}deg)`,
      zIndex,
      transition: 'left 0.25s ease, transform 0.25s ease, z-index 0s',
    } as React.CSSProperties;
  };

  // 计算添加按钮位置
  const getAddButtonStyle = () => {
    const totalItems = images.length + 1; // 包括添加按钮
    const addButtonIndex = images.length;
    let left = 0;
    let top = 0;
    const rotation = (totalItems % 2 === 0 ? 1 : -1) * ((totalItems % 3) + 1) * 3;
    let transform = `rotate(-${rotation}deg)`;

    // 在容器 hover 或拖拽模式下展开
    if ((isContainerHovered || isDragMode) && totalItems > 1) {
      // 计算需要的总宽度
      const totalWidthNeeded = totalItems * CARD_WIDTH;
      // 如果容器宽度足够，则紧挨着排列（step = CARD_WIDTH）
      // 如果不够，则按比例缩小间距
      const step =
        totalWidthNeeded <= containerWidth
          ? CARD_WIDTH
          : Math.max(0, (containerWidth - CARD_WIDTH) / (totalItems - 1));
      left = addButtonIndex * step;
      top = 0;
      transform = `rotate(-${rotation}deg)`;

      // 展开时：和普通图片一起计算 z-index（递减），hover 时到最上面（拖拽模式下禁用）
      const translateY = !isDragMode && hoveredIndex === addButtonIndex ? -10 : 0;
      const finalTransform = `translateY(${translateY}px) rotate(-${rotation}deg)`;
      const zIndex = hoveredIndex === addButtonIndex ? 1000 : totalItems - addButtonIndex;

      return {
        left: `${left}px`,
        top: `${top}px`,
        transform: finalTransform,
        zIndex,
        transition: 'transform 0.25s ease, z-index 0s',
      } as React.CSSProperties;
    } else {
      // 未展开时：缩小并显示在第一张图片的右下角
      left = CARD_WIDTH - 28;
      top = CARD_WIDTH - 28;
      transform = 'rotate(0deg)';
      const zIndex = images.length + 1;

      return {
        left: `${left}px`,
        top: `${top}px`,
        transform,
        zIndex,
      } as React.CSSProperties;
    }
  };

  return (
    <div className={cn('relative inline-block w-full', className)}>
      {/* 隐藏的多文件输入框 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={IMAGE_ACCEPT_WITHOUT_SVG}
        onChange={handleMultipleFileChange}
        className="hidden"
        disabled={disabled}
      />

      <div
        ref={containerRef}
        className="relative"
        style={{
          width: '100%',
          height: '130px',
        }}
        onMouseLeave={() => {
          // 拖拽模式下锁定展开状态，不响应鼠标离开事件
          if (!isDragMode) {
            setIsContainerHovered(false);
            setHoveredIndex(null);
          } else {
            // 拖拽模式下保持展开状态，但清除 hover 索引
            setHoveredIndex(null);
          }
        }}
        onMouseEnter={() => {
          // 拖拽模式下确保展开状态
          if (isDragMode) {
            setIsContainerHovered(true);
          }
        }}
      >
        {images.length === 0 ? (
          <div className="absolute left-0 top-0" onClick={triggerFileSelect}>
            <div className="w-32 h-32 border border-dashed border-slate-300 rounded-lg relative overflow-hidden cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all">
              <div className="w-[64%] h-1 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-400 rounded-md"></div>
              <div className="w-1 h-[64%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-400 rounded-md"></div>
            </div>
          </div>
        ) : (
          <>
            <DndContext
              sensors={sensors}
              collisionDetection={pointerWithin}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={images.map((_, index) => `image-${index}`)}
                strategy={rectSortingStrategy}
              >
                {images.map((image, index) => {
                  const itemId = `image-${index}`;
                  const isDragging = activeId === itemId;

                  return (
                    <SortableImageItem
                      key={image ? `img-${image}` : `placeholder-${index}`}
                      id={itemId}
                      image={image}
                      index={index}
                      isDragMode={isDragMode}
                      isDragging={isDragging}
                      style={getImageStyle(index)}
                      hoveredIndex={hoveredIndex}
                      uploadingIndexes={uploadingIndexes}
                      disabled={disabled}
                      onMouseEnter={() => {
                        if (!isDragMode) {
                          if (!isContainerHovered) {
                            if (index === 0) {
                              setIsContainerHovered(true);
                            }
                          } else {
                            setHoveredIndex(index);
                          }
                        }
                      }}
                      onMouseLeave={() => {
                        if (!isDragMode) {
                          setHoveredIndex(prev => (prev === index ? null : prev));
                        }
                      }}
                      onDelete={e => handleDeleteImage(index, e)}
                    />
                  );
                })}
              </SortableContext>
            </DndContext>

            {/* 添加按钮 */}
            {showAddButton && (
              <div
                className="absolute transition-all duration-300 ease-out"
                style={getAddButtonStyle()}
                onMouseEnter={() => {
                  if (!isDragMode) {
                    setHoveredIndex(images.length);
                  }
                }}
                onMouseLeave={() => {
                  if (!isDragMode) {
                    setHoveredIndex(prev => (prev === images.length ? null : prev));
                  }
                }}
              >
                <button
                  className={cn(
                    'flex items-center justify-center bg-white border-2 border-dashed border-slate-300 rounded-lg shadow-lg hover:border-blue-500 hover:bg-blue-50 transition-all duration-200',
                    isContainerHovered ? 'w-32 h-32' : 'w-12 h-12'
                  )}
                  disabled={disabled}
                  onClick={triggerFileSelect}
                >
                  <Plus
                    className={cn(
                      'text-slate-400 transition-all duration-200',
                      isContainerHovered ? 'w-8 h-8' : 'w-6 h-6'
                    )}
                  />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* 提示信息 */}
      {images.filter(img => img).length > 0 && (
        <div className="mt-4 text-sm text-slate-500">
          已上传 {images.filter(img => img).length} / {maxCount} 张图片
        </div>
      )}
    </div>
  );
};

export default VUploadMultipleImages;
