'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import type { CallLogDetail } from '@/types/callLog';
import {
  buildCallLogResultMediaEntries,
  isFetchableTextSource,
  type ResultMediaEntry,
} from '@/utils/callLogResultMedia';
import { downloadFilesAsZip, downloadStringAsFile, downloadUrlAsFile } from '@/utils/batchDownload';
import resultExpiredAsset from '@/assets/images/records/result-expired.png';
import { SelectableMediaItem } from './DetailShared';

const RESULT_EXPIRED_IMAGE_SRC =
  typeof resultExpiredAsset === 'string' ? resultExpiredAsset : resultExpiredAsset.src;

type MediaEntry = ResultMediaEntry;

/** 后端返回的过期时间早于当前时刻则视为已过期 */
function isResultsExpired(expiredAt: string | null | undefined): boolean {
  if (expiredAt == null) return false;
  const s = String(expiredAt).trim();
  if (s === '') return false;
  const t = new Date(s).getTime();
  if (Number.isNaN(t)) return false;
  return t < Date.now();
}

/** 生成结果：统一 UI，仅按 poll_result.outputs 结构做数据归一化 */
export function CallLogResultsSection({ detail }: { detail: CallLogDetail }) {
  const items = useMemo(() => buildCallLogResultMediaEntries(detail), [detail]);
  const isExpired = isResultsExpired(detail.poll_result?.expired_at);

  return <ResultsContent items={items} isExpired={isExpired} />;
}

function ResultsContent({ items, isExpired }: { items: MediaEntry[]; isExpired: boolean }) {
  const [isManaging, setIsManaging] = useState(false);
  const [selectedSet, setSelectedSet] = useState<ReadonlySet<number>>(new Set());
  const [downloading, setDownloading] = useState(false);
  const [viewerIdx, setViewerIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!isExpired) return;
    setIsManaging(false);
    setSelectedSet(new Set());
    setViewerIdx(null);
    setDownloading(false);
  }, [isExpired]);

  const downloadableItems = items;
  const downloadableCount = downloadableItems.length;

  const toggleSelect = useCallback((idx: number) => {
    setSelectedSet((prev: ReadonlySet<number>) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedSet((prev: ReadonlySet<number>) => {
      const allDownloadableIndices = items.map((_, idx) => idx);
      const allSelected = allDownloadableIndices.every(idx => prev.has(idx));
      if (allSelected) {
        return new Set();
      }
      return new Set(allDownloadableIndices);
    });
  }, [items]);

  const handleCancelManage = useCallback(() => {
    setIsManaging(false);
    setSelectedSet(new Set());
  }, []);

  const selectedCount = selectedSet.size;
  const allSelected = downloadableCount > 0 && selectedCount === downloadableCount;

  const handleBatchDownload = useCallback(async () => {
    if (isExpired || selectedCount === 0 || downloading) return;
    setDownloading(true);
    try {
      const files = Array.from(selectedSet as Set<number>)
        .sort((a: number, b: number) => a - b)
        .map((idx: number, i: number) => {
          const item = items[idx];
          const ext = extractExtension(item.url, item.type);
          const isInlineText = item.type === 'text' && !isFetchableTextSource(item.url);
          if (isInlineText) {
            return { filename: `result_${i + 1}.${ext}`, inlineText: item.url };
          }
          return { url: item.url, filename: `result_${i + 1}.${ext}` };
        });
      await downloadFilesAsZip(files, 'results.zip');
    } catch (error) {
      console.error('批量下载失败:', error);
    } finally {
      setDownloading(false);
    }
  }, [isExpired, selectedSet, selectedCount, downloading, items]);

  return (
    <div className="flex flex-col w-full">
      <ResultsHeader
        total={downloadableCount}
        selectedCount={selectedCount}
        allSelected={allSelected}
        onToggleSelectAll={toggleSelectAll}
        onBatchDownload={handleBatchDownload}
        downloading={downloading}
        isManaging={isManaging}
        onStartManage={() => setIsManaging(true)}
        onCancelManage={handleCancelManage}
        isExpired={isExpired}
      />
      <div className="flex flex-wrap gap-[8px]">
        {items.map((item, idx) => (
          <SelectableMediaItem
            key={idx}
            type={item.type}
            url={item.url}
            selectable={isManaging && !isExpired}
            selected={selectedSet.has(idx)}
            onToggle={() => toggleSelect(idx)}
            onClick={() => setViewerIdx(idx)}
            lockedPlaceholderSrc={isExpired ? RESULT_EXPIRED_IMAGE_SRC : undefined}
          />
        ))}
        {items.length === 0 && <EmptyResults />}
      </div>

      {!isExpired && (
        <GalleryModal items={items} index={viewerIdx} onClose={() => setViewerIdx(null)} />
      )}
    </div>
  );
}

function GalleryModal({
  items,
  index,
  onClose,
}: {
  items: MediaEntry[];
  index: number | null;
  onClose: () => void;
}) {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const swiperRef = useRef<SwiperType | null>(null);

  useEffect(() => {
    if (index !== null) {
      setActiveIdx(index);
    }
  }, [index]);

  if (index === null) return null;

  const handleDownload = async (item: MediaEntry) => {
    const ext = extractExtension(item.url, item.type);
    const fileName = `result_${Date.now()}.${ext}`;
    if (item.type === 'text' && !isFetchableTextSource(item.url)) {
      downloadStringAsFile(item.url, fileName);
      return;
    }
    try {
      await downloadUrlAsFile(item.url, fileName);
    } catch (error) {
      console.error('下载失败:', error);
      // 如果工具函数失败，执行最基础的保底下载
      const link = document.createElement('a');
      link.href = item.url;
      link.download = fileName;
      link.click();
    }
  };

  const currentItem = items[activeIdx];
  const canPrev = activeIdx > 0;
  const canNext = activeIdx < items.length - 1;
  const navBtnClass =
    'absolute top-1/2 z-20 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white shadow-lg transition-opacity hover:bg-black/70 disabled:pointer-events-none disabled:opacity-25';

  return (
    <Dialog open={index !== null} onOpenChange={open => !open && onClose()}>
      <DialogContent
        className={cn(
          'flex flex-col gap-0',
          'h-[calc(90vh-40px)] min-h-0 max-w-[95vw] w-[min(95vw,1400px)] p-0',
          'fixed left-[50%] top-[calc(50%+32px)] z-[150] -translate-x-1/2 -translate-y-1/2',
          'border-none bg-black/95 shadow-2xl overflow-hidden'
        )}
        hideCloseButton
      >
        <DialogTitle className="sr-only">媒体预览</DialogTitle>

        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-black/50 px-4">
          <span className="text-sm font-medium text-white/80">
            {activeIdx + 1} / {items.length}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleDownload(currentItem)}
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-4 text-[13px] text-white transition-colors hover:bg-white/20"
            >
              <Download className="h-4 w-4" />
              {currentItem?.type === 'video'
                ? '下载视频'
                : currentItem?.type === 'audio'
                  ? '下载音频'
                  : currentItem?.type === 'text'
                    ? '下载文本'
                    : '下载原图'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 w-full">
          <Swiper
            slidesPerView={1}
            initialSlide={index}
            className="h-full w-full"
            onSwiper={swiper => {
              swiperRef.current = swiper;
              swiper.slideTo(index, 0);
              setActiveIdx(swiper.activeIndex);
            }}
            onSlideChange={swiper => {
              setActiveIdx(swiper.activeIndex);
            }}
          >
            {items.map((item, idx) => (
              <SwiperSlide
                key={idx}
                className="flex h-full max-h-full items-center justify-center overflow-hidden p-4 sm:p-8"
              >
                <div className="flex h-full max-h-full w-full items-center justify-center">
                  {item.type === 'image' && (
                    <img
                      src={item.url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full object-contain select-none"
                    />
                  )}
                  {item.type === 'video' && (
                    <video
                      src={item.url}
                      controls
                      playsInline
                      className="max-h-full max-w-full object-contain"
                    />
                  )}
                  {item.type === 'audio' && (
                    <div className="flex flex-col items-center justify-center w-full max-w-3xl gap-8 px-6">
                      <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-white/5 shadow-inner">
                        <svg
                          className="h-16 w-16 text-white/40"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                        </svg>
                      </div>
                      <audio src={item.url} controls className="w-full max-w-2xl" />
                    </div>
                  )}
                  {item.type === 'text' && <TextContent url={item.url} />}
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="上一张"
                disabled={!canPrev}
                className={cn(navBtnClass, 'left-2 sm:left-4')}
                onClick={() => swiperRef.current?.slidePrev()}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="下一张"
                disabled={!canNext}
                className={cn(navBtnClass, 'right-2 sm:right-4')}
                onClick={() => swiperRef.current?.slideNext()}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ResultsHeader({
  total,
  selectedCount,
  allSelected,
  onToggleSelectAll,
  onBatchDownload,
  downloading,
  isManaging,
  onStartManage,
  onCancelManage,
  isExpired,
}: {
  total: number;
  selectedCount: number;
  allSelected: boolean;
  onToggleSelectAll: () => void;
  onBatchDownload: () => void;
  downloading: boolean;
  isManaging: boolean;
  onStartManage: () => void;
  onCancelManage: () => void;
  isExpired: boolean;
}) {
  return (
    <div className="h-[44px] flex items-center justify-between px-2 mb-[20px]">
      <div className="flex items-end gap-2">
        <h2 className="font-['Inter'] text-[18px] font-semibold text-[#F1F5F9] leading-[28px]">
          生成结果
        </h2>
        <span className="font-['Inter'] text-[14px] font-medium text-[#94A3B8] leading-[14px] pb-[6px]">
          {isExpired
            ? '生成内容已过期，无法预览或下载。'
            : '平台最多保留 15 天，为避免损失，请您及时下载。'}
        </span>
      </div>

      {!isExpired && total > 0 && (
        <div className="flex items-center gap-6">
          {!isManaging ? (
            <button
              onClick={onStartManage}
              className="px-4 py-1.5 rounded-full border border-[#334155] text-[13px] text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors"
            >
              管理
            </button>
          ) : (
            <div className="flex items-center gap-6">
              <label
                className="flex items-center gap-2 cursor-pointer select-none group"
                onClick={onToggleSelectAll}
              >
                <Checkbox
                  checked={allSelected}
                  className="h-5 w-5 rounded-[4px] border-[#475569] data-[state=checked]:bg-[#6E29F6] data-[state=checked]:border-[#6E29F6] transition-colors"
                />
                <span className="text-[14px] font-medium text-[#F1F5F9] group-hover:text-white transition-colors">
                  全选
                </span>
              </label>

              <span className="text-[14px] font-medium text-[#64748B]">
                已选择{selectedCount}项
              </span>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className="p-1 text-[#94A3B8] hover:text-white transition-colors disabled:opacity-20"
                  onClick={onBatchDownload}
                  disabled={selectedCount === 0 || downloading}
                >
                  {downloading ? (
                    <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  ) : (
                    <Download className="w-[18px] h-[18px]" />
                  )}
                </button>

                <button
                  onClick={onCancelManage}
                  className="ml-2 px-6 py-1.5 rounded-full border border-[#CBD5E1] text-[14px] font-medium text-[#F1F5F9] hover:bg-white/5 transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyResults() {
  return (
    <div className="w-full h-[200px] flex items-center justify-center text-[#94A3B8] italic">
      暂无生成结果
    </div>
  );
}

function TextContent({ url }: { url: string }) {
  const fetchAsUrl = useMemo(() => isFetchableTextSource(url), [url]);
  const [remoteContent, setRemoteContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fetchAsUrl) {
      setRemoteContent(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setRemoteContent(null);
    setError(null);
    const target = url.trim();
    fetch(target)
      .then(res => {
        if (!res.ok) throw new Error(String(res.status));
        return res.text();
      })
      .then(text => {
        if (!cancelled) setRemoteContent(text);
      })
      .catch(err => {
        if (!cancelled) {
          setError('获取文本内容失败');
          console.error(err);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [url, fetchAsUrl]);

  const bodyText = fetchAsUrl ? (remoteContent ?? '正在加载内容...') : url;

  return (
    <div className="h-full max-h-[80vh] w-full max-w-5xl overflow-auto rounded-2xl border border-white/5 bg-slate-950/80 p-8 shadow-2xl scrollbar-custom">
      {error ? (
        <div className="flex h-full items-center justify-center text-red-400 italic">{error}</div>
      ) : (
        <pre className="whitespace-pre-wrap font-mono text-[13px] leading-[1.6] text-slate-300">
          {bodyText}
        </pre>
      )}
    </div>
  );
}

function extractExtension(url: string, type: string): string {
  try {
    const pathname = new URL(url).pathname;
    const ext = pathname.split('.').pop();
    if (ext && ext.length <= 5) return ext;
  } catch {
    /* ignore */
  }
  const fallbackMap: Record<string, string> = {
    image: 'png',
    video: 'mp4',
    audio: 'mp3',
    text: 'txt',
  };
  return fallbackMap[type] || 'bin';
}
