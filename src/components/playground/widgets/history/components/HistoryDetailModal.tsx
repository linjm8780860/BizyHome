import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { PlaygroundTaskDetail } from '../../../types/api';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselApi,
} from '@/components/common/ui/carousel';
import { ChevronLeft, ChevronRight, Download, Trash2, Box, Loader2 } from 'lucide-react';
import { downloadFilesAsZip, downloadUrlAsFile } from '@/utils/batchDownload';
import { format } from 'date-fns';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { vConfirm } from '@/components/common/ui/vConfirm';
import { cn } from '@/lib/utils';
import OptimizedImage from '@/components/creations/detail/OptimizedImage';
import VTooltip from '@/components/pc/models/vTooltip';
import { HistoryMeta } from './HistoryMeta';
import { getOssThumbUrl } from '@/utils/ossCompress';
import { getMediaLayoutStyle } from '@/utils/mediaLayout';
import { playgroundService } from '@/services/playgroundService';
import {
  buildAssetsFromInputMaterialPayload,
  decodePromptMentionsToPlainText,
} from '@/components/playground/utils/prompt';
import { usePlaygroundHistoryStore } from '../../../store/usePlaygroundHistoryStore';

interface HistoryDetailModalProps {
  task: PlaygroundTaskDetail;
  initialIndex?: number;
  onClose: () => void;
  onDeleteSuccess?: (taskId: number) => void;
}

export const HistoryDetailModal: React.FC<HistoryDetailModalProps> = ({
  task,
  initialIndex = 0,
  onClose,
  onDeleteSuccess,
}) => {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(initialIndex);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (!api) return;

    const handleSelect = () => {
      setCurrent(api.selectedScrollSnap());
    };

    setCurrent(api.selectedScrollSnap());
    api.on('select', handleSelect);

    return () => {
      api.off('select', handleSelect);
    };
  }, [api]);

  useEffect(() => {
    if (api && initialIndex !== undefined) {
      api.scrollTo(initialIndex, true);
    }
  }, [api, initialIndex]);

  const images = useMemo(() => {
    return task.outputs || [];
  }, [task.outputs]);

  const requestParams: any = useMemo(() => {
    if (!task.request_params) return {};

    if (typeof task.request_params === 'string') {
      try {
        return JSON.parse(task.request_params);
      } catch (error) {
        console.error('Failed to parse task request params', error);
        return {};
      }
    }

    return task.request_params;
  }, [task.request_params]);

  const promptAssets = useMemo(
    () => buildAssetsFromInputMaterialPayload(requestParams.input_materials),
    [requestParams]
  );
  const promptText = useMemo(
    () =>
      decodePromptMentionsToPlainText(
        requestParams.prompter?.prompt || requestParams.double_prompter?.subject_prompt || '',
        promptAssets
      ),
    [requestParams, promptAssets]
  );

  // Handle ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    const hasMultipleImages = images.length > 1;
    if (hasMultipleImages) {
      try {
        const files = images
          .map((out, index) => {
            if (!out.object_key) return null;
            const url = out.object_key.split('?')[0];
            const ext = url.split('.').pop() || 'png';
            const filename = `bizyair_task_${task.id}_${index + 1}.${ext}`;
            return { url: out.object_key, filename };
          })
          .filter((f): f is { url: string; filename: string } => f !== null);

        if (files.length === 0) return;
        await downloadFilesAsZip(
          files,
          `task_${task.id}_${format(new Date(), 'yyyyMMdd_HHmmss')}.zip`,
          () => {}
        );
        showSuccessToast('批量下载完成');
      } catch {
        showErrorToast('批量下载失败，请重试');
      } finally {
        setIsDownloading(false);
      }
    } else {
      const currentImg = images[current];
      if (!currentImg?.object_key) {
        setIsDownloading(false);
        return;
      }
      const url = currentImg.object_key.split('?')[0];
      const ext = url.split('.').pop() || 'png';
      const filename = `bizyair_task_${task.id}_${current + 1}.${ext}`;
      try {
        await downloadUrlAsFile(currentImg.object_key, filename);
        showSuccessToast('下载成功');
      } catch (err) {
        showErrorToast(err);
      } finally {
        setIsDownloading(false);
      }
    }
  };

  // const handleShare = () => {
  //   vToast.warning('功能开发中');
  // };

  const handleDelete = async () => {
    const currentImg = images[current];
    if (!currentImg?.id) return;

    const res = await vConfirm('确认删除该任务记录吗？删除后无法恢复。');
    if (res) {
      try {
        await playgroundService.deleteTaskOutput(currentImg.id);
        showSuccessToast('删除成功');

        // --- 乐观更新界面 ---
        const { updateTask, removeTask } = usePlaygroundHistoryStore.getState();
        const updatedOutputs = task.outputs?.filter(o => o.id !== currentImg.id) || [];

        if (updatedOutputs.length === 0) {
          removeTask(task.id);
        } else {
          updateTask(task.id, t => ({ ...t, outputs: updatedOutputs }));
        }

        if (onDeleteSuccess) onDeleteSuccess(task.id);
        onClose();
      } catch (err) {
        showErrorToast(err);
      }
    }
  };

  // 左侧预览部分
  const renderPreviewSection = () => (
    <div className="flex-1 relative flex flex-col items-center justify-center bg-[#020617] overflow-hidden">
      <VTooltip content="返回">
        <button
          onClick={onClose}
          className="absolute top-6 left-6 z-50 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      </VTooltip>

      {/* 移除作品详情页面中的点赞等底部栏，只保留左右切换按钮 */}
      {images.length > 1 && (
        <>
          <VTooltip content="上一张">
            <button
              onClick={() => api?.scrollPrev()}
              className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/20 hover:bg-black/40 text-white/50 hover:text-white flex items-center justify-center transition-all backdrop-blur-sm z-50 border border-white/5 hover:border-white/10"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
          </VTooltip>
          <VTooltip content="下一张">
            <button
              onClick={() => api?.scrollNext()}
              className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/20 hover:bg-black/40 text-white/50 hover:text-white flex items-center justify-center transition-all backdrop-blur-sm z-50 border border-white/5 hover:border-white/10"
            >
              <ChevronRight className="w-7 h-7" />
            </button>
          </VTooltip>
        </>
      )}

      {/* Main Media Container */}
      <div className="relative w-full h-full flex items-center justify-center p-6">
        {images.length > 0 ? (
          <Carousel setApi={setApi} className="w-full h-full group" opts={{ loop: true }}>
            <CarouselContent className="h-full" viewportClassName="h-full">
              {images.map((img, index) => {
                const url = img.object_key || '';
                const isVideo =
                  !!url.toLowerCase().match(/\.(mp4|webm|avi|mov)$/i) ||
                  task.media_type === 'VIDEO';

                // Try to infer dimensions from generation params
                const kit = (requestParams.image_resolution_kit ||
                  requestParams.video_resolution_kit) as any;

                let width = kit?.width;
                let height = kit?.height;

                if (!width && kit?.ratio && kit.ratio.includes(':')) {
                  const [rW, rH] = kit.ratio.split(':').map(Number);
                  if (rW && rH) {
                    width = rW;
                    height = rH;
                  }
                }

                const layoutStyle = getMediaLayoutStyle(width, height);

                return (
                  <CarouselItem key={index} className="h-full flex items-center justify-center">
                    <div
                      className="relative flex items-center justify-center rounded-xl shadow-2xl overflow-hidden bg-black/20"
                      style={layoutStyle}
                    >
                      {isVideo ? (
                        <video
                          src={url}
                          className="w-full h-full object-contain"
                          controls
                          autoPlay
                          loop
                          playsInline
                          poster={getOssThumbUrl(url)}
                        />
                      ) : (
                        <OptimizedImage src={url} alt="生成结果" priority={index === 0} />
                      )}
                    </div>
                  </CarouselItem>
                );
              })}
            </CarouselContent>
          </Carousel>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-white/5 rounded-2xl text-slate-500">
            <Box className="w-16 h-16 mb-4 opacity-20" />
            <p>暂无文件</p>
          </div>
        )}
      </div>
    </div>
  );

  // 右侧详情部分
  const renderInfoPanel = () => {
    const ratio = requestParams.image_resolution_kit?.ratio;

    return (
      <div className="w-[400px] h-full flex flex-col bg-[#020617] relative flex-shrink-0">
        <div className="flex-1 overflow-y-auto scrollbar-thin px-6 pt-6 pb-20">
          {/* Top Actions based on the screenshot */}
          <div className="flex items-center justify-between mb-8">
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white transition-colors rounded-full text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {isDownloading ? '下载中...' : '下载'}
            </button>
            <div className="flex items-center gap-2">
              {/* <VTooltip content="分享">
                <button
                  onClick={handleShare}
                  className="w-8 h-8 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </VTooltip> */}
              <VTooltip content="删除">
                <button
                  onClick={handleDelete}
                  className="w-8 h-8 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </VTooltip>
            </div>
          </div>

          {/* Thumbnails row (multi single selection) */}
          {images.length > 1 && (
            <div className="flex flex-wrap gap-2.5 mb-8">
              {images.map((img, idx) => {
                const url = img.object_key || '';
                const thumbUrl = getOssThumbUrl(url, ratio || '1:1');
                const isSelected = idx === current;
                const isVideo =
                  !!url.toLowerCase().match(/\.(mp4|webm|avi|mov)$/i) ||
                  task.media_type === 'VIDEO';
                return (
                  <button
                    key={idx}
                    onClick={() => api?.scrollTo(idx)}
                    className={cn(
                      'relative w-[72px] h-[72px] rounded-xl overflow-hidden transition-all',
                      isSelected
                        ? 'ring-2 ring-primary ring-offset-2 ring-offset-[#020617]'
                        : 'opacity-70 hover:opacity-100 hover:ring-2 hover:ring-primary/50'
                    )}
                  >
                    {isVideo ? (
                      <img src={thumbUrl} className="w-full h-full object-cover" alt="thumbnail" />
                    ) : (
                      <img src={thumbUrl} className="w-full h-full object-cover" alt="thumbnail" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Prompt Section */}
          {promptText && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-white/60 mb-3">图片提示词</h3>
              <p className="text-sm font-medium leading-relaxed text-white whitespace-pre-wrap break-words opacity-90">
                {promptText}
              </p>
            </div>
          )}

          {/* Metadata/Tags Section */}
          <div className="mt-6 flex flex-wrap gap-2 items-center text-sm text-white/60">
            <HistoryMeta task={task} />
          </div>
        </div>
      </div>
    );
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-[#020617] animate-in fade-in duration-300 overflow-hidden">
      <div className="flex w-full h-full overflow-hidden relative">
        {renderPreviewSection()}
        <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-[#5270A1]/30 to-transparent flex-shrink-0" />
        {renderInfoPanel()}
      </div>
    </div>,
    document.body
  );
};
