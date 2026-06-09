'use client';

import { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatToWebp, imageToOss } from './imageToOss';
import { showErrorToast } from '@/utils/toast';
import { IMAGE_ACCEPT_WITHOUT_SVG } from './constants';
import { isSvgFile } from './utils';
import {
  DndContext,
  closestCenter,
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

type UploadType = 'image' | 'video' | 'both';

// 文件数据接口
interface FileItem {
  id: string; // 唯一标识
  url: string; // URL
  blobUrl?: string; // 预览用的 blob URLs
  fileType: 'image' | 'video'; // 文件类型
  instanceId: string; // React key 用的实例 ID
}

interface VUploadMultipleImagesProps {
  className?: string;
  maxCount?: number;
  onChange?: (images: string[]) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  defaultImages?: string[];
  disabled?: boolean;
  showEditButton?: boolean;
  fileTypeSite?: string;
  uploadType?: UploadType;
}

export interface VUploadMultipleImagesRef {
  addImage: (imageUrl: string) => void;
}

const VUploadMultipleImages = forwardRef<VUploadMultipleImagesRef, VUploadMultipleImagesProps>(
  (
    {
      className,
      maxCount = 9,
      onChange,
      onUploadingChange,
      defaultImages = [],
      disabled = false,
      fileTypeSite,
      uploadType = 'image',
    },
    ref
  ) => {
    // 索引数组：维护显示顺序
    const [displayOrder, setDisplayOrder] = useState<string[]>([]);
    // 存储每个文件的完整信息
    const fileDataMapRef = useRef<Map<string, FileItem>>(new Map());
    // 存储正在上传的文件 ID
    const [uploadingIds, setUploadingIds] = useState<Set<string>>(new Set());
    // 存储每个文件的上传进度
    const [uploadProgress, setUploadProgress] = useState<Map<string, number>>(new Map());
    const fileInputRef = useRef<HTMLInputElement>(null);
    const isInitialMount = useRef(true);
    const lastEmittedImagesRef = useRef<string>('');
    const hasInitializedRef = useRef(false);
    const [activeId, setActiveId] = useState<string | null>(null);
    const idCounterRef = useRef(0);

    // 从 URL 推断文件类型
    const inferFileTypeFromUrl = (url: string): 'image' | 'video' => {
      // 检查是否是 OSS 视频截图（包含 x-oss-process=video/snapshot 参数）
      const isVideoSnapshot = url.includes('x-oss-process=video/snapshot');
      if (isVideoSnapshot) {
        return 'image';
      }

      // 按扩展名判断视频格式
      const isVideo =
        url.includes('.mp4') ||
        url.includes('.mov') ||
        url.includes('.avi') ||
        url.includes('.webm') ||
        url.includes('.mkv') ||
        url.includes('.flv') ||
        url.includes('.3gp') ||
        url.includes('.3g2');

      return isVideo ? 'video' : 'image';
    };

    // 生成唯一 ID
    const generateId = (): string => {
      return `file-${idCounterRef.current++}`;
    };

    // 只在第一次 defaultImages 非空时初始化一次
    useEffect(() => {
      console.log('defaultImages', defaultImages);
      // 如果已经初始化过，不再响应 defaultImages 变化
      if (hasInitializedRef.current) {
        return;
      }

      const initialImages = defaultImages.filter(img => img);

      // 只有当 defaultImages 非空时才初始化
      if (initialImages.length > 0) {
        hasInitializedRef.current = true;
        const map = new Map<string, FileItem>();
        const order: string[] = [];

        initialImages.forEach(url => {
          const id = generateId();
          const fileType = inferFileTypeFromUrl(url);
          const fileItem: FileItem = {
            id,
            url,
            fileType,
            instanceId: `img-${idCounterRef.current++}`,
          };
          map.set(id, fileItem);
          order.push(id);
        });

        fileDataMapRef.current = map;
        setDisplayOrder(order);
        lastEmittedImagesRef.current = JSON.stringify(initialImages);
      }

      if (isInitialMount.current) {
        isInitialMount.current = false;
      }
    }, [defaultImages]);

    // 暴露 addImage 方法供外部调用
    useImperativeHandle(ref, () => ({
      addImage: (imageUrl: string) => {
        if (!imageUrl) return;

        hasInitializedRef.current = true;
        // 检查数量是否达到上限
        const currentCount = displayOrder.length;

        if (currentCount >= maxCount) {
          showErrorToast(`最多只能上传 ${maxCount} 张图片`);
          return;
        }

        // 创建 FileItem
        const id = generateId();
        const fileType = inferFileTypeFromUrl(imageUrl);
        const fileItem: FileItem = {
          id,
          url: imageUrl,
          fileType,
          instanceId: `img-${idCounterRef.current++}`,
        };

        // 添加到 Map 和 displayOrder
        fileDataMapRef.current.set(id, fileItem);
        setDisplayOrder(prev => [...prev, id]);
      },
    }));

    // 从 displayOrder 和 Map 中提取 URL 数组
    // 依赖 uploadingIds：当上传完成后 uploadingIds 变化，重新读取 Map 中已更新的真实 URL 并通知父组件
    useEffect(() => {
      if (isInitialMount.current) {
        return;
      }
      const urls = displayOrder
        .map(id => fileDataMapRef.current.get(id))
        .filter((item): item is FileItem => !!item && !!item.url)
        .map(item => item.url);
      const urlsStr = JSON.stringify(urls);

      if (urlsStr !== lastEmittedImagesRef.current) {
        lastEmittedImagesRef.current = urlsStr;
        setTimeout(() => {
          onChange?.(urls);
        }, 0);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [displayOrder, uploadingIds]);

    // 当上传状态变化时通知父组件
    useEffect(() => {
      onUploadingChange?.(uploadingIds.size > 0);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uploadingIds]);

    // 组件卸载时清理所有 blob URL
    useEffect(() => {
      return () => {
        fileDataMapRef.current.forEach(item => {
          if (item.blobUrl) {
            URL.revokeObjectURL(item.blobUrl);
          }
        });
        fileDataMapRef.current.clear();
        hasInitializedRef.current = false;
      };
    }, []);

    const handleDeleteImage = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();

      // 从 Map 中获取文件项并清理 blob URL
      const fileItem = fileDataMapRef.current.get(id);
      if (fileItem?.blobUrl) {
        URL.revokeObjectURL(fileItem.blobUrl);
      }

      // 从 Map 中删除
      fileDataMapRef.current.delete(id);

      // 从 displayOrder 中移除
      setDisplayOrder(prev => prev.filter(itemId => itemId !== id));

      // 清除上传状态和进度
      setUploadingIds(prev => {
        const updated = new Set(prev);
        updated.delete(id);
        return updated;
      });
      setUploadProgress(prev => {
        const updated = new Map(prev);
        updated.delete(id);
        return updated;
      });
    };

    const getFileType = (file: File): 'image' | 'video' => {
      return file.type.startsWith('image/') ? 'image' : 'video';
    };

    // 验证文件大小
    const validateFileSize = (file: File): boolean => {
      const currentFileType = getFileType(file);
      const maxSize =
        currentFileType === 'video'
          ? 50 * 1024 * 1024 // 视频50MB
          : 20 * 1024 * 1024; // 图片20MB
      return file.size <= maxSize;
    };

    const getImageDimensions = async (
      file: File
    ): Promise<{ width: number; height: number } | null> => {
      if (!file.type.startsWith('image/')) {
        return null;
      }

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

    // 验证图片尺寸
    const validateImageDimensions = (file: File): Promise<boolean> => {
      return new Promise(resolve => {
        if (!file.type.startsWith('image/')) {
          resolve(true);
          return;
        }

        const img = new Image();
        img.onload = () => {
          const maxDimension = 8192;
          const isValid = img.width <= maxDimension && img.height <= maxDimension;
          resolve(isValid);
        };
        img.onerror = () => resolve(false);
        img.src = URL.createObjectURL(file);
      });
    };

    // 验证视频是否可播放（基本编解码支持/文件未损坏）
    const validateVideoPlayable = (file: File): Promise<boolean> => {
      return new Promise(resolve => {
        if (!file.type.startsWith('video/')) {
          resolve(true);
          return;
        }

        const url = URL.createObjectURL(file);
        const video = document.createElement('video');
        let settled = false;

        const cleanup = () => {
          if (!settled) {
            settled = true;
            try {
              URL.revokeObjectURL(url);
            } catch {}
            video.src = '';
          }
        };

        const handleSuccess = () => {
          cleanup();
          resolve(true);
        };

        const handleError = () => {
          cleanup();
          resolve(false);
        };

        // 一些环境下需要静音以便尝试解码
        video.muted = true;
        video.preload = 'metadata';
        video.onloadedmetadata = handleSuccess;
        video.oncanplay = handleSuccess;
        video.onerror = handleError;
        video.src = url;

        // 超时兜底（例如异常文件/不触发事件）
        setTimeout(() => {
          if (!settled) handleError();
        }, 8000);
      });
    };

    const validateFile = async (file: File): Promise<boolean> => {
      if (isSvgFile(file)) {
        showErrorToast('暂不支持 SVG 图片，请选择 PNG、JPG、JPEG、GIF 或 WebP 格式。');
        return false;
      }

      // 验证文件类型
      if (!file.type.includes('image/') && !file.type.includes('video/')) {
        showErrorToast('文件格式不对，只支持图片或者视频。');
        return false;
      }

      const currentFileType = getFileType(file);

      // 运行时过滤：禁止 webm 视频
      if (
        currentFileType === 'video' &&
        (file.type === 'video/webm' || /\.webm$/i.test(file.name))
      ) {
        showErrorToast('暂不支持 WebM 视频，请选择 mp4、mov 等格式。');
        return false;
      }

      // 验证文件大小
      if (!validateFileSize(file)) {
        const maxSizeText = currentFileType === 'video' ? '50MB' : '20MB';
        showErrorToast(`文件大小不能超过${maxSizeText}，请选择较小的文件。`);
        return false;
      }

      // 验证视频可播放
      if (currentFileType === 'video') {
        const canPlay = await validateVideoPlayable(file);
        if (!canPlay) {
          showErrorToast('该视频无法播放，请选择其他视频文件。');
          return false;
        }
      }

      // 验证图片尺寸
      if (currentFileType === 'image') {
        const isValidDimensions = await validateImageDimensions(file);
        if (!isValidDimensions) {
          showErrorToast('图片尺寸不能超过8192x8192像素，请选择较小的图片。');
          return false;
        }

        // 验证图片是否可以加载
        try {
          const dimensions = await getImageDimensions(file);
          if (!dimensions) {
            showErrorToast('图片加载失败，请选择其他图片。');
            return false;
          }
        } catch {
          showErrorToast('图片验证失败，请选择其他图片。');
          return false;
        }
      }

      return true;
    };

    const uploadSingleFile = async (
      file: File,
      fileId: string,
      onProgress?: (progress: number) => void
    ): Promise<string | null> => {
      try {
        const currentFileType = getFileType(file);

        if (currentFileType === 'image') {
          const dimensions = await getImageDimensions(file);

          let finalUrl: string;
          if (file.type === 'image/gif') {
            // GIF 直接上传，不转 WebP
            const { url } = await imageToOss(file, fileTypeSite || 'img', progress => {
              const progressPercent = progress * 100;
              setUploadProgress(prev => {
                const updated = new Map(prev);
                updated.set(fileId, progressPercent);
                return updated;
              });
              onProgress?.(progressPercent);
            });
            finalUrl = dimensions
              ? `${url}${url.includes('?') ? '&' : '?'}image_size=${dimensions.width}*${dimensions.height}`
              : url;
          } else {
            const { file: webpFile } = await formatToWebp(file);
            const { url } = await imageToOss(webpFile, fileTypeSite || 'img', progress => {
              const progressPercent = progress * 100;
              setUploadProgress(prev => {
                const updated = new Map(prev);
                updated.set(fileId, progressPercent);
                return updated;
              });
              onProgress?.(progressPercent);
            });
            finalUrl = dimensions
              ? `${url}${url.includes('?') ? '&' : '?'}image_size=${dimensions.width}*${dimensions.height}`
              : url;
          }

          return finalUrl;
        } else if (currentFileType === 'video') {
          const { url } = await imageToOss(file, fileTypeSite || 'img', progress => {
            const progressPercent = progress * 100;
            setUploadProgress(prev => {
              const updated = new Map(prev);
              updated.set(fileId, progressPercent);
              return updated;
            });
            onProgress?.(progressPercent);
          });
          return url;
        }

        return null;
      } catch (error) {
        console.error('上传失败:', error);
        const currentFileType = getFileType(file);
        const fileTypeText = currentFileType === 'video' ? '视频' : '图片';
        showErrorToast(`${fileTypeText} ${file.name} 上传失败，请重试`);
        return null;
      }
    };

    const handleMultipleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      hasInitializedRef.current = true;
      const currentCount = displayOrder.length;
      const remainingSlots = maxCount - currentCount;

      if (remainingSlots <= 0) {
        showErrorToast(`最多只能上传 ${maxCount} 张图片`);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      const filesToProcess = Array.from(files).slice(0, remainingSlots);
      if (files.length > remainingSlots) {
        showErrorToast(
          `最多只能再上传 ${remainingSlots} 张图片，已自动选择前 ${remainingSlots} 张`
        );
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

      // 创建 FileItem 并添加到 Map 和 displayOrder
      const newIds: string[] = [];
      const uploadingSet = new Set<string>();

      validFiles.forEach(file => {
        const id = generateId();
        const fileType = getFileType(file);
        const blobUrl = URL.createObjectURL(file);
        const fileItem: FileItem = {
          id,
          url: '', // 上传完成后更新
          blobUrl,
          fileType,
          instanceId: `img-${idCounterRef.current++}`,
        };

        fileDataMapRef.current.set(id, fileItem);
        newIds.push(id);
        uploadingSet.add(id);
      });

      setDisplayOrder(prev => [...prev, ...newIds]);
      setUploadingIds(uploadingSet);

      const uploadInBatches = async (files: File[], fileIds: string[], batchSize: number = 2) => {
        for (let i = 0; i < files.length; i += batchSize) {
          const batch = files.slice(i, i + batchSize);
          const batchIds = fileIds.slice(i, i + batchSize);
          const batchPromises = batch.map(async (file, batchIndex) => {
            const fileId = batchIds[batchIndex];

            await new Promise(resolve => setTimeout(resolve, 0));

            const url = await uploadSingleFile(file, fileId);

            // 更新 Map 中的 FileItem
            const fileItem = fileDataMapRef.current.get(fileId);
            if (fileItem) {
              // 清理 blob URL
              if (fileItem.blobUrl) {
                URL.revokeObjectURL(fileItem.blobUrl);
              }

              if (url) {
                // 更新 URL
                fileDataMapRef.current.set(fileId, {
                  ...fileItem,
                  url,
                  blobUrl: undefined,
                });
                // 清除上传进度
                setUploadProgress(prev => {
                  const updated = new Map(prev);
                  updated.delete(fileId);
                  return updated;
                });
                setUploadingIds(prev => {
                  const updated = new Set(prev);
                  updated.delete(fileId);
                  return updated;
                });
                return url;
              } else {
                // 上传失败，从 Map 和 displayOrder 中移除
                fileDataMapRef.current.delete(fileId);
                setDisplayOrder(prev => prev.filter(id => id !== fileId));
                // 清除上传进度
                setUploadProgress(prev => {
                  const updated = new Map(prev);
                  updated.delete(fileId);
                  return updated;
                });
                setUploadingIds(prev => {
                  const updated = new Set(prev);
                  updated.delete(fileId);
                  return updated;
                });
                return null;
              }
            }
            return null;
          });

          await Promise.all(batchPromises);

          if (i + batchSize < files.length) {
            await new Promise(resolve => setTimeout(resolve, 50));
          }
        }
      };

      await uploadInBatches(validFiles, newIds, 5);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    const triggerFileSelect = () => {
      if (disabled) return;
      const currentCount = displayOrder.length;
      if (currentCount >= maxCount) {
        showErrorToast(`最多只能上传 ${maxCount} 张图片`);
        return;
      }
      fileInputRef.current?.click();
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;
      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;
      // 复用已有的上传逻辑
      const fakeEvent = { target: { files } } as unknown as React.ChangeEvent<HTMLInputElement>;
      handleMultipleFileChange(fakeEvent);
    };

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    // 计算当前数量
    const currentCount = displayOrder.length;
    const showAddButton = displayOrder.length > 0 && currentCount < maxCount;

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
        // 从 active.id 和 over.id 中提取索引（格式：image-{index}）
        const activeMatch = String(active.id).match(/^image-(\d+)$/);
        const overMatch = String(over.id).match(/^image-(\d+)$/);

        if (activeMatch && overMatch) {
          const oldIndex = parseInt(activeMatch[1], 10);
          const newIndex = parseInt(overMatch[1], 10);

          if (
            oldIndex >= 0 &&
            newIndex >= 0 &&
            oldIndex < displayOrder.length &&
            newIndex < displayOrder.length
          ) {
            // 只需重新排序 displayOrder 数组
            setDisplayOrder(prev => arrayMove(prev, oldIndex, newIndex));
          }
        }
      }
    };

    // 拖拽开始处理
    const handleDragStart = (event: DragStartEvent) => {
      setActiveId(String(event.active.id));
    };
    const getAcceptType = () => {
      switch (uploadType) {
        case 'image':
          return IMAGE_ACCEPT_WITHOUT_SVG;
        case 'video':
          // 显式列出常见视频类型，排除 webm
          return [
            'video/mp4',
            'video/quicktime', // .mov
            'video/x-msvideo', // .avi
            'video/x-flv', // .flv
            'video/mpeg',
            'video/3gpp',
            'video/3gpp2',
            'video/x-matroska', // .mkv
          ].join(',');
        case 'both':
          return [
            IMAGE_ACCEPT_WITHOUT_SVG,
            'video/mp4',
            'video/quicktime',
            'video/x-msvideo',
            'video/x-flv',
            'video/mpeg',
            'video/3gpp',
            'video/3gpp2',
            'video/x-matroska',
          ].join(',');
        default:
          return IMAGE_ACCEPT_WITHOUT_SVG;
      }
    };
    return (
      <div className={cn('relative inline-block w-full', className)}>
        {/* 隐藏的多文件输入框 */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={getAcceptType()}
          onChange={handleMultipleFileChange}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex flex-wrap gap-4">
          {displayOrder.length === 0 ? (
            <div onClick={triggerFileSelect} onDrop={handleDrop} onDragOver={handleDragOver}>
              <div className="w-32 h-32 border border-dashed border-slate-300 rounded-lg relative overflow-hidden cursor-pointer transition-all">
                <div className="w-[64%] h-1 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-400 rounded-md"></div>
                <div className="w-1 h-[64%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-400 rounded-md"></div>
              </div>
            </div>
          ) : (
            <>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={displayOrder.map((_, index) => `image-${index}`)}
                  strategy={rectSortingStrategy}
                >
                  {displayOrder.map((fileId, index) => {
                    const fileItem = fileDataMapRef.current.get(fileId);
                    if (!fileItem) return null;

                    const itemId = `image-${index}`;
                    const isDragging = activeId === itemId;
                    const displayUrl = fileItem.blobUrl || fileItem.url;
                    const uploadingIndexSet = new Set(
                      displayOrder
                        .map((id, idx) => (uploadingIds.has(id) ? idx : -1))
                        .filter(idx => idx >= 0)
                    );

                    return (
                      <SortableImageItem
                        key={fileItem.instanceId}
                        id={itemId}
                        image={displayUrl}
                        index={index}
                        fileType={fileItem.fileType}
                        isDragging={isDragging}
                        uploadingIndexes={uploadingIndexSet}
                        disabled={disabled}
                        uploadProgress={uploadProgress.get(fileId)}
                        onDelete={e => handleDeleteImage(fileId, e)}
                      />
                    );
                  })}
                </SortableContext>
              </DndContext>

              {/* 添加按钮 */}
              {showAddButton && (
                <button
                  className="flex items-center justify-center w-32 h-32 bg-transparent border border-dashed border-slate-300 rounded-lg shadow-lg transition-all duration-200"
                  disabled={disabled}
                  onClick={triggerFileSelect}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                >
                  <Plus className="w-8 h-8 text-slate-400" />
                </button>
              )}
            </>
          )}
        </div>

        {/* 提示信息 */}
        {currentCount > 0 && (
          <div className="mt-4 text-sm text-slate-500">
            已上传 {currentCount} / {maxCount} 张图片
          </div>
        )}
      </div>
    );
  }
);

VUploadMultipleImages.displayName = 'VUploadMultipleImages';

export default VUploadMultipleImages;
