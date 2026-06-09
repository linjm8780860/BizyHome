'use client';

import React, { useState, useMemo, useCallback, useRef } from 'react';
import { TrdApiRecordOutputs } from '@/services/modelzooService';
import {
  Download,
  ChevronLeft,
  ChevronRight,
  FileText,
  Music,
  X,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { downloadUrlAsFile } from '@/utils/batchDownload';
import { getOssThumbUrl } from '@/utils/ossCompress';
import { getVideoSnapshotUrl } from '@/utils/utils';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import AudioOutputPlayer from './AudioOutputPlayer';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface OutputGalleryProps {
  outputs: TrdApiRecordOutputs;
}

type MediaType = 'images' | 'texts' | 'videos' | 'audios';
type SlideDirection = -1 | 0 | 1;

function getThumbSrc(item: { type: MediaType; item: string }) {
  if (item.type === 'images') return getOssThumbUrl(item.item);
  if (item.type === 'videos') return getVideoSnapshotUrl(item.item);
  return '';
}

function DownloadButton({
  url,
  index,
  mediaType,
}: {
  url: string;
  index: number;
  mediaType: MediaType;
}) {
  const [isDownloading, setIsDownloading] = useState(false);

  const tooltipText = mediaType === 'videos' ? '下载原视频' : '下载原图';

  const handleDownload = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isDownloading || !url) return;
      setIsDownloading(true);
      const cleanUrl = url.split('?')[0];
      const ext = cleanUrl.split('.').pop() || 'png';
      try {
        await downloadUrlAsFile(url, `output_${index + 1}.${ext}`);
        showSuccessToast('下载成功');
      } catch {
        showErrorToast('下载失败，请重试');
      } finally {
        setIsDownloading(false);
      }
    },
    [url, index, isDownloading]
  );

  return (
    <TooltipProvider>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex items-center justify-center w-[28px] h-[28px] rounded-[6px] text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            {isDownloading ? (
              <Loader2 className="w-[14px] h-[14px] animate-spin" />
            ) : (
              <Download className="w-[14px] h-[14px]" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
          {tooltipText}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        showSuccessToast('复制成功');
        setTimeout(() => setCopied(false), 2000);
      } catch {
        showErrorToast('复制失败');
      }
    },
    [text]
  );

  return (
    <TooltipProvider>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <button
            onClick={handleCopy}
            className="flex items-center justify-center w-[28px] h-[28px] rounded-[6px] text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            {copied ? (
              <Check className="w-[14px] h-[14px] text-green-400" />
            ) : (
              <Copy className="w-[14px] h-[14px]" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
          复制
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default function OutputGallery({ outputs }: OutputGalleryProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [slideDirection, setSlideDirection] = useState<SlideDirection>(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragDeltaXRef = useRef(0);
  const suppressImageClickRef = useRef(false);

  const mediaGroups = useMemo(() => {
    const groups: { type: MediaType; items: string[] }[] = [];
    if (outputs.images?.length) groups.push({ type: 'images', items: outputs.images });
    if (outputs.texts?.length) groups.push({ type: 'texts', items: outputs.texts });
    if (outputs.videos?.length) groups.push({ type: 'videos', items: outputs.videos });
    if (outputs.audios?.length) groups.push({ type: 'audios', items: outputs.audios });
    return groups;
  }, [outputs]);

  const allItems = useMemo(() => {
    return mediaGroups.flatMap(g => g.items.map((item, idx) => ({ type: g.type, item, idx })));
  }, [mediaGroups]);

  const previewImages = allItems.filter(i => i.type === 'images');

  const goToIndex = useCallback(
    (nextIdx: number) => {
      setCurrentIdx(prevIdx => {
        const boundedIdx = Math.max(0, Math.min(allItems.length - 1, nextIdx));
        if (boundedIdx === prevIdx) return prevIdx;
        setSlideDirection(boundedIdx > prevIdx ? 1 : -1);
        return boundedIdx;
      });
    },
    [allItems.length]
  );

  const handlePrev = useCallback(() => {
    goToIndex(currentIdx - 1);
  }, [currentIdx, goToIndex]);

  const handleNext = useCallback(() => {
    goToIndex(currentIdx + 1);
  }, [currentIdx, goToIndex]);

  const handlePreviewPrev = () => setPreviewIdx(Math.max(0, previewIdx - 1));
  const handlePreviewNext = () => setPreviewIdx(Math.min(previewImages.length - 1, previewIdx + 1));

  const handleImageClick = (imgUrl: string) => {
    if (suppressImageClickRef.current) {
      suppressImageClickRef.current = false;
      return;
    }
    const images = allItems.filter(i => i.type === 'images');
    const idx = images.findIndex(i => i.item === imgUrl);
    setPreviewIdx(idx >= 0 ? idx : 0);
    setPreviewOpen(true);
  };

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (allItems.length <= 1) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        target.closest('button, video, audio, [data-ignore-gallery-swipe]')
      ) {
        return;
      }
      dragStartXRef.current = e.clientX;
      dragDeltaXRef.current = 0;
      suppressImageClickRef.current = false;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [allItems.length]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    dragDeltaXRef.current = e.clientX - dragStartXRef.current;
    if (Math.abs(dragDeltaXRef.current) > 8) {
      suppressImageClickRef.current = true;
    }
  }, []);

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStartXRef.current === null) return;
      const deltaX = dragDeltaXRef.current;
      dragStartXRef.current = null;
      dragDeltaXRef.current = 0;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      if (suppressImageClickRef.current) {
        window.setTimeout(() => {
          suppressImageClickRef.current = false;
        }, 0);
      }

      if (Math.abs(deltaX) < 48) return;
      if (deltaX < 0) handleNext();
      else handlePrev();
    },
    [handleNext, handlePrev]
  );

  if (allItems.length === 0) return null;

  const current = allItems[currentIdx] ?? allItems[0];
  const canDownload = current.type === 'images' || current.type === 'videos';

  return (
    <div className="h-full flex flex-col">
      {allItems.length > 1 && (
        <div className="flex-shrink-0 px-[12px] pt-[10px] flex items-center gap-[6px] overflow-x-auto scrollbar-custom">
          {allItems.map((item, idx) => (
            <button
              key={idx}
              onPointerDown={e => e.stopPropagation()}
              onClick={e => {
                e.stopPropagation();
                goToIndex(idx);
              }}
              className={`w-[64px] h-[64px] rounded-[6px] overflow-hidden border-[1.5px] transition-colors flex-shrink-0 ${
                idx === currentIdx
                  ? 'border-[#6E29F6]'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              {item.type === 'images' || item.type === 'videos' ? (
                <img
                  src={getThumbSrc(item)}
                  alt=""
                  className="w-full h-full object-cover bg-slate-800"
                />
              ) : (
                <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                  {item.type === 'texts' && (
                    <FileText className="w-[20px] h-[20px] text-slate-400" />
                  )}
                  {item.type === 'audios' && <Music className="w-[20px] h-[20px] text-slate-400" />}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      <div
        className={`flex-1 min-h-0 flex items-center justify-center p-[10px] relative touch-pan-y ${
          current.type === 'texts'
            ? 'select-text cursor-default'
            : 'select-none cursor-grab active:cursor-grabbing'
        }`}
        onPointerDown={current.type === 'texts' ? undefined : handlePointerDown}
        onPointerMove={current.type === 'texts' ? undefined : handlePointerMove}
        onPointerUp={current.type === 'texts' ? undefined : handlePointerEnd}
        onPointerCancel={current.type === 'texts' ? undefined : handlePointerEnd}
      >
        {canDownload && (
          <div className="absolute top-[10px] right-[10px] z-10">
            <DownloadButton url={current.item} index={currentIdx} mediaType={current.type} />
          </div>
        )}

        <div
          key={currentIdx}
          data-direction={slideDirection}
          className="gallery-slide-item flex h-full w-full items-center justify-center"
        >
          {current.type === 'images' && (
            <img
              src={current.item}
              alt={`输出 ${currentIdx + 1}`}
              className="max-w-full max-h-full object-contain rounded-[8px] cursor-zoom-in"
              onClick={() => handleImageClick(current.item)}
            />
          )}
          {current.type === 'texts' && (
            <div className="w-full h-full overflow-auto relative">
              <div className="absolute -mt-[4px] right-[4px] z-10">
                <CopyButton text={current.item} />
              </div>
              <p className="text-[14px] text-slate-200 whitespace-pre-wrap leading-[1.6] mt-[18px]">
                {current.item}
              </p>
            </div>
          )}
          {current.type === 'videos' && (
            <video src={current.item} controls className="max-w-full max-h-full rounded-[8px]" />
          )}
          {current.type === 'audios' && <AudioOutputPlayer url={current.item} index={currentIdx} />}
        </div>

        {allItems.length > 1 && (
          <>
            <button
              onPointerDown={e => e.stopPropagation()}
              onClick={e => {
                e.stopPropagation();
                handlePrev();
              }}
              disabled={currentIdx === 0}
              className="absolute left-[8px] top-1/2 -translate-y-1/2 w-[40px] h-[40px] flex items-center justify-center rounded-[8px] bg-slate-900 border border-slate-700 text-slate-500 hover:bg-slate-700 hover:text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-[16px] h-[16px]" />
            </button>
            <button
              onPointerDown={e => e.stopPropagation()}
              onClick={e => {
                e.stopPropagation();
                handleNext();
              }}
              disabled={currentIdx === allItems.length - 1}
              className="absolute right-[8px] top-1/2 -translate-y-1/2 w-[40px] h-[40px] flex items-center justify-center rounded-[8px] bg-slate-900 border border-slate-700 text-slate-500 hover:bg-slate-700 hover:text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-[16px] h-[16px]" />
            </button>
          </>
        )}

        <style jsx>{`
          .gallery-slide-item {
            --gallery-slide-from: 0;
            animation: gallery-slide-in 220ms ease-out both;
          }

          .gallery-slide-item[data-direction='1'] {
            --gallery-slide-from: 28px;
          }

          .gallery-slide-item[data-direction='-1'] {
            --gallery-slide-from: -28px;
          }

          @keyframes gallery-slide-in {
            from {
              opacity: 0.35;
              transform: translateX(var(--gallery-slide-from));
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }
        `}</style>
      </div>

      {/* 大图预览 Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-[90vw] max-h-[90vh] w-auto h-auto bg-black/95 border-none p-0 overflow-hidden [&>button]:hidden">
          <div className="relative w-full h-full flex items-center justify-center">
            {previewImages[previewIdx] && (
              <img
                src={previewImages[previewIdx].item}
                alt={`预览 ${previewIdx + 1}`}
                className="max-w-[85vw] max-h-[82vh] object-contain"
              />
            )}

            <button
              onClick={() => setPreviewOpen(false)}
              className="absolute top-[12px] right-[12px] w-[36px] h-[36px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <X className="w-[20px] h-[20px]" />
            </button>

            {previewImages.length > 1 && (
              <>
                <button
                  onClick={handlePreviewPrev}
                  disabled={previewIdx === 0}
                  className="absolute left-[16px] top-1/2 -translate-y-1/2 w-[40px] h-[40px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-[24px] h-[24px]" />
                </button>
                <button
                  onClick={handlePreviewNext}
                  disabled={previewIdx === previewImages.length - 1}
                  className="absolute right-[16px] top-1/2 -translate-y-1/2 w-[40px] h-[40px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-[24px] h-[24px]" />
                </button>
              </>
            )}

            <span className="absolute bottom-[16px] left-1/2 -translate-x-1/2 text-white/70 text-[14px]">
              {previewIdx + 1} / {previewImages.length}
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
