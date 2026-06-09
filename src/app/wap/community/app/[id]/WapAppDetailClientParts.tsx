'use client';

import React from 'react';
import { X } from 'lucide-react';
import SmartImage from '@/components/common/SmartImage';
import { isImageFile, isVideoFile } from '@/utils/fileTypes';
import { getProcessedImageUrl, isGifImage } from '@/utils/utils';
import type { TaskItem } from '@/store/taskStore';

export type TaskActionType = 'cancel' | 'interrupt' | 'remove';

export type ActionPromptState = {
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  confirmTone?: 'default' | 'danger';
  onConfirm?: () => void | Promise<void>;
};

export type TaskMediaPreviewState = {
  items: string[];
  index: number;
  title?: string;
};

export type PreviewState = '' | 'loading' | { type: 'error'; message: React.ReactNode } | any[];

export interface PreviewSwipeState {
  isTracking: boolean;
  startX: number;
  startY: number;
  deltaX: number;
  deltaY: number;
  axisLock: 'x' | 'y' | null;
}

export const previewMotionVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 56 : -56,
    opacity: 0,
    scale: 0.96,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -40 : 40,
    opacity: 0,
    scale: 0.98,
  }),
};

export function isVideoUrl(url: string) {
  return /\.(mp4|webm|ogg|mov|avi|mkv)(\?.*)?$/i.test(url);
}

export function isPreviewableMedia(url: string) {
  const extMatch = url.match(/\.([^./?#]+)(?=[?#]|$)/);
  if (!extMatch) return false;
  const ext = `.${extMatch[1]}`;
  return isImageFile(ext) || isVideoFile(ext);
}

export function processImageUrl(url: string): string {
  if (!url) return url;
  if (isVideoUrl(url)) return stripImageProcessForVideo(url);

  const normalizedUrl = getProcessedImageUrl(url, 'common');
  const ossProcessParam = isGifImage(normalizedUrl)
    ? 'x-oss-process=image/resize,w_764,m_lfit'
    : 'x-oss-process=image/resize,w_764,m_lfit/format,webp';

  if (normalizedUrl.includes(ossProcessParam) || normalizedUrl.includes('x-oss-process=')) {
    return normalizedUrl;
  }

  const separator = normalizedUrl.includes('?') ? '&' : '?';
  return `${normalizedUrl}${separator}${ossProcessParam}`;
}

export function stripImageProcessForVideo(url: string): string {
  return url
    .replace(/([?&])image_process=format,webp&?/g, '$1')
    .replace(/([?&])x-oss-process=image\/resize,[^&#]+&?/g, '$1')
    .replace(/\?&+/g, '?')
    .replace(/&&+/g, '&')
    .replace(/[?&]$/, '');
}

export function getUploadStatusValue(value: any) {
  return value && typeof value === 'object' && 'value' in value ? value.value : value;
}

export function formatStatus(status: string) {
  const map: Record<string, string> = {
    Pending: '准备中',
    Preparing: '准备中',
    Queuing: '排队中',
    Running: '生成中',
    Success: '完成',
    Failed: '失败',
  };
  return map[status] || status;
}

export function buildDownloadFilename(url: string, fallbackBase: string, index: number) {
  try {
    const pathname = new URL(url).pathname;
    const filename = pathname.split('/').pop();
    if (filename) {
      return filename;
    }
  } catch {}

  const extension = isVideoUrl(url) ? 'mp4' : 'png';
  return `${fallbackBase || 'output'}-${index + 1}.${extension}`;
}

export function getTaskStatusBadgeClass(status: string) {
  if (status === 'Success') {
    return 'bg-emerald-500/20 text-emerald-200';
  }
  if (status === 'Failed') {
    return 'bg-red-500/20 text-red-200';
  }
  return 'bg-purple-500/20 text-purple-200';
}

export function getTaskActionMeta(status: string): {
  type: TaskActionType;
  label: string;
  promptTitle: string;
  promptMessage: string;
  confirmText: string;
} {
  if (status === 'Running' || status === 'Preparing') {
    return {
      type: 'interrupt',
      label: '终止',
      promptTitle: '终止任务',
      promptMessage: '任务正在执行中，终止后会停止继续生成。',
      confirmText: '终止任务',
    };
  }

  if (status === 'Queuing') {
    return {
      type: 'cancel',
      label: '取消',
      promptTitle: '取消排队',
      promptMessage: '任务还在排队中，取消后会从当前队列移除。',
      confirmText: '取消排队',
    };
  }

  return {
    type: 'remove',
    label: '删除',
    promptTitle: '删除任务',
    promptMessage: '这个任务已经结束，删除后会从任务列表中移除。',
    confirmText: '删除任务',
  };
}

export function getAppDetailErrorMessage(error?: { status?: number }) {
  if (!error) return '应用不存在';
  if (error.status === 0) return '应用详情加载失败，请稍后重试';
  if (error.status === 401 || error.status === 403) return '应用不存在或暂无访问权限';
  if (error.status === 404) return '应用不存在';
  return '应用不存在或暂无访问权限';
}

export function Sheet({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[160]">
      <button
        type="button"
        aria-label="关闭"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />
      <section className="absolute inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border border-white/10 bg-[#07111f] shadow-[0_-20px_70px_rgba(0,0,0,0.55)]">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/25" />
        <div className="flex items-center justify-between px-4 py-4">
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200"
            onClick={onClose}
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(88dvh-72px)] overflow-y-auto px-4 pb-[calc(24px+env(safe-area-inset-bottom))]">
          <div className="overscroll-contain touch-pan-y">{children}</div>
        </div>
      </section>
    </div>
  );
}

export function MediaFrame({
  src,
  alt,
  activeResult,
}: {
  src: string;
  alt: string;
  activeResult?: boolean;
}) {
  if (isVideoUrl(src)) {
    return (
      <video
        src={src}
        className="h-full w-full object-contain"
        controls
        playsInline
        preload="metadata"
      />
    );
  }

  return (
    <SmartImage
      src={activeResult ? processImageUrl(src) : src}
      alt={alt}
      contain
      className="h-full w-full"
      unoptimized
    />
  );
}

export function TaskOutputPreview({
  task,
  onPreview,
}: {
  task: TaskItem;
  onPreview: (items: string[], index: number, title?: string) => void;
}) {
  const outputs = (task.outputs || []).filter(
    (output: any) => output?.object_url && isPreviewableMedia(output.object_url)
  );
  if (outputs.length === 0) return null;

  return (
    <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
      {outputs.slice(0, 6).map((output: any, index: number) => {
        const url = output.object_url;
        return (
          <button
            type="button"
            key={`${task.id}-${index}`}
            className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-950"
            onClick={() =>
              onPreview(
                outputs.map((item: any) => item.object_url),
                index,
                task.draft_name || '任务结果'
              )
            }
            aria-label="预览结果"
          >
            {isVideoUrl(url) ? (
              <video src={url} className="h-full w-full object-cover" muted playsInline />
            ) : (
              <img src={processImageUrl(url)} alt="" className="h-full w-full object-cover" />
            )}
          </button>
        );
      })}
    </div>
  );
}
