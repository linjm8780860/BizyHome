'use client';

import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { X, Plus, Upload, Loader2, Info, Eye } from 'lucide-react';
import { playgroundService } from '@/services/playgroundService';
import { getOssThumbUrl } from '@/utils/ossCompress';
import {
  validateFileAgainstFieldConfig,
  validateUrlAgainstFieldConfig,
  getMediaInfo,
  checkUrlLoadable,
} from '@/components/playground/utils/materials';
import type { InputField } from '@/components/playground/types';
import { showErrorToast } from '@/utils/toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import AudioOutputPlayer from '../AudioOutputPlayer';
import { FieldProps } from './types';

type MediaType = 'images' | 'videos' | 'audios';

interface UploadingItem {
  id: string;
  localUrl: string;
  progress: number;
  remoteUrl?: string;
}

function getMediaType(fieldType: string): MediaType {
  if (fieldType === 'videos') return 'videos';
  if (fieldType === 'audios') return 'audios';
  return 'images';
}

function getUploadFileType(mediaType: MediaType): 'img' | 'video' | 'audio' {
  return mediaType === 'videos' ? 'video' : mediaType === 'audios' ? 'audio' : 'img';
}

function getUploadAccept(mediaType: MediaType, supportedExts: string[]): string {
  if (supportedExts.length > 0) return supportedExts.map(e => `.${e}`).join(',');
  if (mediaType === 'videos') return 'video/*';
  if (mediaType === 'audios') return 'audio/*';
  return 'image/*';
}

function getUploadLabel(mediaType: MediaType): string {
  return mediaType === 'videos' ? '上传视频' : mediaType === 'audios' ? '上传音频' : '上传图片';
}

function getUrlPlaceholder(mediaType: MediaType): string {
  return mediaType === 'videos'
    ? '输入视频URL，按回车添加'
    : mediaType === 'audios'
      ? '输入音频URL，按回车添加'
      : '输入图片URL，按回车添加';
}

function getMinUploadError(mediaType: MediaType, min: number): string {
  const unit = mediaType === 'videos' ? '个视频' : mediaType === 'audios' ? '个音频' : '张图片';
  return `至少上传${min}${unit}`;
}

function renderPreview(url: string, mediaType: MediaType) {
  if (mediaType === 'videos') {
    return (
      <>
        <video src={url} className="w-full h-full object-cover" muted />
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
          <div className="w-[24px] h-[24px] rounded-full bg-white/80 flex items-center justify-center">
            <div className="w-0 h-0 border-l-[8px] border-l-slate-800 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent ml-[2px]" />
          </div>
        </div>
      </>
    );
  }
  if (mediaType === 'audios') {
    return (
      <div className="w-full h-full bg-slate-800 flex items-center justify-center">
        <svg
          className="w-[20px] h-[20px] text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </div>
    );
  }
  return <img src={getOssThumbUrl(url)} alt="" className="w-full h-full object-cover" />;
}

function UploadingPreview({ item, mediaType }: { item: UploadingItem; mediaType: MediaType }) {
  const pct = Math.round(item.progress);
  return (
    <div className="w-full h-full bg-slate-800 relative">
      {mediaType === 'images' && (
        <img src={item.localUrl} alt="" className="w-full h-full object-cover opacity-40" />
      )}
      {mediaType === 'videos' && (
        <video src={item.localUrl} className="w-full h-full object-cover opacity-40" muted />
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[6px]">
        <svg className="w-[32px] h-[32px] -rotate-90" viewBox="0 0 36 36">
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke="rgba(255,255,255,0.15)"
            strokeWidth="3"
          />
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke="#6E29F6"
            strokeWidth="3"
            strokeDasharray={`${(pct / 100) * 88} 88`}
            strokeLinecap="round"
          />
        </svg>
        <span className="text-[11px] text-white/80 font-medium">{pct}%</span>
      </div>
    </div>
  );
}

export default function MediaUploadField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_type, field_label, field_options, field_tooltip, required } = param;
  const mediaType = getMediaType(field_type);
  const uploadFileType = getUploadFileType(mediaType);

  const rawExts: string[] = field_options?.supported_exts || [];
  const supportedExts = rawExts.map(e => (e.startsWith('.') ? e.slice(1) : e));
  const maxFileSize = field_options?.supported_max_file_size;
  const maxUploadNum = field_options?.supported_max_upload_num ?? field_options?.max_upload_num;
  const minUploadNum =
    field_options?.supported_min_upload_num ?? field_options?.min_upload_num ?? 0;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const [urlInputValue, setUrlInputValue] = useState('');

  const inputFieldConfig = useMemo<InputField>(() => {
    const materialTypeMap: Record<MediaType, 'image' | 'video' | 'audio'> = {
      images: 'image',
      videos: 'video',
      audios: 'audio',
    };
    return {
      material_type: materialTypeMap[mediaType],
      supported_exts: field_options?.supported_exts || [],
      max_upload_num: maxUploadNum ?? 1,
      min_upload_num: minUploadNum || undefined,
      supported_max_file_size: maxFileSize,
      supported_max_width: field_options?.supported_max_width,
      supported_min_width: field_options?.supported_min_width,
      supported_max_height: field_options?.supported_max_height,
      supported_min_height: field_options?.supported_min_height,
      supported_max_pixel_num: field_options?.supported_max_pixel_num,
      supported_min_pixel_num: field_options?.supported_min_pixel_num,
      supported_max_pic_ratio: field_options?.supported_max_pic_ratio,
      supported_min_pic_ratio: field_options?.supported_min_pic_ratio,
      supported_max_duration: field_options?.supported_max_duration,
      supported_min_duration: field_options?.supported_min_duration,
      supported_max_total_duration: field_options?.supported_max_total_duration,
    };
  }, [mediaType, field_options, maxUploadNum, minUploadNum, maxFileSize]);

  const [uploadingItems, setUploadingItems] = useState<UploadingItem[]>([]);
  const isMultiple = maxUploadNum !== 1;
  const currentFiles = useMemo(() => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object' && 'values' in value)
      return (value as { values: string[] }).values || [];
    if (value) return [value];
    return [];
  }, [value]);
  const hasUploading = uploadingItems.some(it => !it.remoteUrl);

  const uploadedUrlsRef = useRef<string[]>([]);
  const localUrlMapRef = useRef<Record<string, string>>({});
  const uploadedDurationsRef = useRef<Record<string, number>>({});

  useEffect(() => {
    return () => {
      Object.values(localUrlMapRef.current).forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  // 清理已经成功并同步到 currentFiles 的上传项
  useEffect(() => {
    setUploadingItems(prev => {
      let changed = false;
      const next = prev.filter(it => {
        if (it.remoteUrl && currentFiles.includes(it.remoteUrl)) {
          // 不再在这里释放 localUrl，因为 currentFiles 需要继续使用它以避免闪烁
          changed = true;
          return false;
        }
        return true;
      });
      return changed ? next : prev;
    });
  }, [currentFiles]);

  const updateValue = useCallback(
    (urls: string[]) => {
      if (isMultiple) {
        onChange(variable_name, urls);
      } else {
        onChange(variable_name, urls.length > 0 ? urls : []);
      }
      if (required && urls.length === 0) {
        onError(variable_name, getMinUploadError(mediaType, 1));
      } else if (minUploadNum > 0 && urls.length < minUploadNum) {
        onError(variable_name, getMinUploadError(mediaType, minUploadNum));
      } else {
        onError(variable_name, '');
      }
    },
    [variable_name, isMultiple, required, minUploadNum, onChange, onError, mediaType]
  );

  const processFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      const targetFiles = Array.from(files);
      const validFiles: File[] = [];
      const pendingDurations: (number | undefined)[] = [];

      // 计算当前已上传文件的总时长
      const currentTotalDuration = Object.values(uploadedDurationsRef.current).reduce(
        (sum, d) => sum + d,
        0
      );
      let accumulatedDuration = currentTotalDuration;

      for (const file of targetFiles) {
        if (maxUploadNum && currentFiles.length + validFiles.length >= maxUploadNum) {
          showErrorToast(`最多上传 ${maxUploadNum} 项`);
          break;
        }

        const isValid = await validateFileAgainstFieldConfig(
          file,
          inputFieldConfig,
          accumulatedDuration
        );
        if (!isValid) {
          continue;
        }

        validFiles.push(file);
        // 获取该文件的时长，用于后续文件的总时长累加
        if (mediaType !== 'images') {
          const info = await getMediaInfo(file);
          pendingDurations.push(info.duration);
          if (info.duration) {
            accumulatedDuration += info.duration;
          }
        } else {
          pendingDurations.push(undefined);
        }
      }

      if (!validFiles.length) return;

      const baseUrls = [...currentFiles];
      uploadedUrlsRef.current = [...baseUrls];

      const newItems: UploadingItem[] = validFiles.map(f => ({
        id: Math.random().toString(36).substring(2, 9),
        localUrl: URL.createObjectURL(f),
        progress: 0,
      }));
      setUploadingItems(prev => [...prev, ...newItems]);

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const itemId = newItems[i].id;
        try {
          const res = await playgroundService.uploadMaterial(file, uploadFileType, p => {
            setUploadingItems(prev =>
              prev.map(it => (it.id === itemId ? { ...it, progress: p * 100 } : it))
            );
          });
          setUploadingItems(prev =>
            prev.map(it => (it.id === itemId ? { ...it, progress: 100, remoteUrl: res.url } : it))
          );
          localUrlMapRef.current[res.url] = newItems[i].localUrl;
          uploadedUrlsRef.current = [...uploadedUrlsRef.current, res.url];
          if (pendingDurations[i] != null) {
            uploadedDurationsRef.current[res.url] = pendingDurations[i]!;
          }
          updateValue(uploadedUrlsRef.current);
        } catch {
          onError(variable_name, `文件 ${file.name} 上传失败`);
          setUploadingItems(prev => prev.filter(it => it.id !== itemId));
          URL.revokeObjectURL(newItems[i].localUrl);
        }
      }
    },
    [
      currentFiles,
      maxUploadNum,
      uploadFileType,
      updateValue,
      onError,
      variable_name,
      inputFieldConfig,
      mediaType,
    ]
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files?.length) return;
      await processFiles(Array.from(files));
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [processFiles]
  );

  const canAddMore = !maxUploadNum || currentFiles.length + uploadingItems.length < maxUploadNum;

  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const canDrag = canAddMore && !hasUploading;

  const handleDragEnter = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter.current++;
      if (canDrag && e.dataTransfer.types.includes('Files')) {
        setIsDragging(true);
      }
    },
    [canDrag]
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      dragCounter.current = 0;

      if (!canDrag) return;

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        await processFiles(Array.from(files));
      }
    },
    [processFiles, canDrag]
  );

  const [urlAdding, setUrlAdding] = useState(false);

  const handleUrlAdd = useCallback(
    async (url: string): Promise<boolean> => {
      const trimmed = url.trim();
      if (!trimmed) return false;
      if (maxUploadNum && currentFiles.length >= maxUploadNum) return false;

      // 1. URL 格式校验
      if (!/^https?:\/\/.+/i.test(trimmed)) {
        showErrorToast('请输入有效的 URL 地址（以 http:// 或 https:// 开头）');
        return false;
      }

      setUrlAdding(true);
      try {
        // 2. 资源可加载性验证（不带 crossOrigin，避免 CORS 限制）
        const materialTypeMap: Record<MediaType, 'image' | 'video' | 'audio'> = {
          images: 'image',
          videos: 'video',
          audios: 'audio',
        };
        const mediaTypeForCheck = materialTypeMap[mediaType];
        const loadable = await checkUrlLoadable(trimmed, mediaTypeForCheck);
        if (!loadable) {
          showErrorToast('无法加载该 URL 对应的资源，请检查地址是否正确');
          return false;
        }

        // 3. URL 模式下，对可获取的属性进行校验（时长、宽高等）
        const currentTotalDuration = Object.values(uploadedDurationsRef.current).reduce(
          (sum, d) => sum + d,
          0
        );
        const mediaInfo = await validateUrlAgainstFieldConfig(
          trimmed,
          mediaTypeForCheck,
          inputFieldConfig,
          currentTotalDuration
        );
        if (mediaInfo === null) return false;

        const newUrls = [...currentFiles, trimmed];
        updateValue(newUrls);
        // 记录时长用于后续总时长校验
        if (mediaInfo.duration) {
          uploadedDurationsRef.current[trimmed] = mediaInfo.duration;
        }
        return true;
      } finally {
        setUrlAdding(false);
      }
    },
    [currentFiles, maxUploadNum, updateValue, mediaType, inputFieldConfig]
  );

  const handleRemove = useCallback(
    (url: string) => {
      const newUrls = currentFiles.filter(u => u !== url);
      updateValue(newUrls);
      if (localUrlMapRef.current[url]) {
        URL.revokeObjectURL(localUrlMapRef.current[url]);
        delete localUrlMapRef.current[url];
      }
      delete uploadedDurationsRef.current[url];
    },
    [currentFiles, updateValue]
  );

  const handleRemoveUploading = useCallback((id: string) => {
    setUploadingItems(prev => {
      const item = prev.find(it => it.id === id);
      if (item) URL.revokeObjectURL(item.localUrl);
      return prev.filter(it => it.id !== id);
    });
  }, []);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`relative bg-slate-900 rounded-[8px] p-[16px_12px] flex flex-col gap-[16px] border-2 transition-all duration-200 ${
        isDragging
          ? 'border-dashed border-[#6E29F6] bg-slate-900/60 scale-[1.01] shadow-lg shadow-[#6E29F6]/10'
          : 'border-transparent'
      }`}
    >
      {isDragging && (
        <div className="absolute inset-0 bg-[#6E29F6]/10 backdrop-blur-[2px] rounded-[8px] border-2 border-dashed border-[#6E29F6] flex flex-col items-center justify-center gap-2 pointer-events-none z-10">
          <Upload className="w-[32px] h-[32px] text-[#6E29F6] animate-bounce" />
          <span className="text-[#6E29F6] text-[14px] font-semibold">拖拽文件到这里上传</span>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[10px] h-[24px] px-[4px]">
          <label className="text-[14px] font-semibold text-slate-100">
            {field_label}
            {required && <span className="text-[#FF4D4F]">*</span>}
          </label>
          {field_tooltip && (
            <TooltipProvider>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <Info className="w-[14px] h-[14px] text-slate-400 ml-1 cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
                  {field_tooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {param.billing_dim && <BillingDimIcon />}
        </div>
        {canAddMore && (
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={hasUploading}
            className="flex items-center justify-center gap-[4px] h-[30px] px-[12px] rounded-[8px] bg-slate-800 text-slate-100 text-[12px] font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {hasUploading ? (
              <Loader2 className="w-[14px] h-[14px] animate-spin" />
            ) : (
              <Upload className="w-[14px] h-[14px]" />
            )}
            {getUploadLabel(mediaType)}
          </button>
        )}
      </div>

      {canAddMore && (
        <div className="flex items-center gap-[8px]">
          <input
            ref={urlInputRef}
            type="text"
            placeholder={getUrlPlaceholder(mediaType)}
            value={urlInputValue}
            onChange={e => setUrlInputValue(e.target.value)}
            className="flex-1 h-[30px] bg-slate-950 border border-slate-700 text-slate-200 text-[14px] leading-[20px] placeholder:text-slate-400 rounded-[6px] px-[12px] outline-none shadow-sm"
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (urlAdding) return;
                const urlValue = urlInputValue.trim();
                if (!urlValue) return;
                handleUrlAdd(urlValue).then(success => {
                  if (success) {
                    setUrlInputValue('');
                  }
                });
              }
            }}
          />
          <TooltipProvider>
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => {
                    if (urlAdding) return;
                    const urlValue = urlInputValue.trim();
                    if (!urlValue) return;
                    handleUrlAdd(urlValue).then(success => {
                      if (success) {
                        setUrlInputValue('');
                      }
                    });
                  }}
                  disabled={!urlInputValue.trim() || hasUploading || urlAdding}
                  className="flex items-center justify-center w-[30px] h-[30px] rounded-[8px] bg-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {urlAdding ? (
                    <Loader2 className="w-[14px] h-[14px] animate-spin" />
                  ) : (
                    <Plus className="w-[14px] h-[14px]" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
                添加URL
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {(currentFiles.length > 0 || uploadingItems.length > 0) && (
        <div className="flex flex-wrap gap-[8px]">
          {currentFiles.map(url => {
            const displayUrl = localUrlMapRef.current[url] || url;
            return (
              <div
                key={url}
                className="relative rounded-[8px] overflow-hidden group cursor-pointer"
                style={{ width: 'calc(25% - 6px)', aspectRatio: '1' }}
                onClick={() => setPreviewUrl(displayUrl)}
              >
                {renderPreview(displayUrl, mediaType)}
                <button
                  onClick={e => {
                    e.stopPropagation();
                    handleRemove(url);
                  }}
                  className="absolute top-[4px] right-[4px] w-[24px] h-[24px] flex items-center justify-center rounded-[4px] bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-[12px] h-[12px]" />
                </button>
                <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors pointer-events-none">
                  <Eye className="w-[20px] h-[20px] text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            );
          })}
          {uploadingItems
            .filter(item => !item.remoteUrl || !currentFiles.includes(item.remoteUrl))
            .map(item => (
              <div
                key={item.id}
                className="relative rounded-[8px] overflow-hidden group"
                style={{ width: 'calc(25% - 6px)', aspectRatio: '1' }}
              >
                <UploadingPreview item={item} mediaType={mediaType} />
                <button
                  onClick={() => handleRemoveUploading(item.id)}
                  className="absolute top-[4px] right-[4px] w-[24px] h-[24px] flex items-center justify-center rounded-[4px] bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-[12px] h-[12px]" />
                </button>
              </div>
            ))}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={getUploadAccept(mediaType, supportedExts)}
        multiple={isMultiple}
        onChange={handleFileSelect}
        className="hidden"
      />

      <div className="flex items-center gap-[8px]">
        {supportedExts.length > 0 && (
          <span className="text-[11px] text-slate-500">支持: {supportedExts.join(', ')}</span>
        )}
        {maxUploadNum && (
          <span className="text-[11px] text-slate-500">
            {currentFiles.length}/{maxUploadNum}
          </span>
        )}
      </div>

      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}

      <Dialog
        open={!!previewUrl}
        onOpenChange={open => {
          if (!open) setPreviewUrl(null);
        }}
      >
        <DialogContent
          className="max-w-[90vw] max-h-[90vh] border-none bg-transparent p-0 shadow-none overflow-hidden"
          onPointerDownOutside={() => setPreviewUrl(null)}
          onInteractOutside={() => setPreviewUrl(null)}
        >
          <DialogTitle className="sr-only">预览</DialogTitle>
          {previewUrl && mediaType === 'images' && (
            <div
              className="flex items-center justify-center w-[90vw] h-[90vh] cursor-default"
              onClick={() => setPreviewUrl(null)}
            >
              <img
                src={previewUrl}
                alt="预览"
                className="max-w-full max-h-[85vh] object-contain"
                onClick={e => e.stopPropagation()}
              />
            </div>
          )}
          {previewUrl && mediaType === 'videos' && (
            <div
              className="flex items-center justify-center w-[90vw] h-[90vh] cursor-default"
              onClick={() => setPreviewUrl(null)}
            >
              <video
                src={previewUrl}
                controls
                autoPlay
                className="max-w-full max-h-[85vh]"
                onClick={e => e.stopPropagation()}
              />
            </div>
          )}
          {previewUrl && mediaType === 'audios' && (
            <div
              className="flex items-center justify-center w-[90vw] h-[90vh] cursor-default"
              onClick={() => setPreviewUrl(null)}
            >
              <div className="w-[520px] max-w-[90vw]" onClick={e => e.stopPropagation()}>
                <AudioOutputPlayer url={previewUrl} index={0} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
