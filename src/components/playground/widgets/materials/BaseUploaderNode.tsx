import React, { useRef, useState } from 'react';
import { InputField, UploadedAsset } from '../../types';
import { cn } from '@/lib/utils';
import { XIcon } from '../../icons';
import VTooltip from '@/components/pc/models/vTooltip';
import { showErrorToast } from '@/utils/toast';
import { playgroundService } from '@/services/playgroundService';
import { isVideoFile, isAudioFile } from '@/utils/fileTypes';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';
import loadingSpinner from '@/assets/images/playground/loadingSpinner.svg';
import ImageViewer from '@/components/pc/models/ImageViewer';
import VideoPlayer from '@/components/pc/models/VideoPlayer';
import { isLoginPermit } from '@/utils/utils';
import {
  validateFileAgainstFieldConfig,
  buildFieldConstraintsTooltip,
  getFieldMaxUploadNum,
  getFieldSupportedExts,
  checkPrecondition,
} from '../../utils/materials';

export interface BaseUploaderNodeProps {
  /**
   * 后端下发的针对该上传槽位的限制条件
   */
  fieldConfig: InputField;
  /**
   * 当前已经上传成功的物料（可以是图片或视频的一维数组）
   */
  value?: string[];
  /**
   * 文件列表变更的回调，第二参数为实际选中的原生 File 数组，方便业务侧判断精确的 type
   */
  onChange: (urls: string[], files?: File[]) => void;
  /**
   * 正在上传中调用的回调，用于通知上层锁定 "生成" 等操作
   */
  onUploadingChange?: (isUploading: boolean) => void;
  customUpload?: (files: File[]) => void;
  className?: string;
  hideTag?: boolean;
  customEmptyContent?: React.ReactNode;
  placeholder?: string;
  isMini?: boolean;
  existingDuration?: number;
  allAssets?: UploadedAsset[];
}

export const BaseUploaderNode: React.FC<BaseUploaderNodeProps> = ({
  fieldConfig,
  value = [],
  onChange,
  onUploadingChange,
  customUpload,
  className,
  hideTag = false,
  customEmptyContent,
  placeholder,
  isMini,
  existingDuration = 0,
  allAssets = [],
}) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [localPreviews, setLocalPreviews] = useState<string[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const { material_type, tag, display_tag } = fieldConfig;
  const max_upload_num = getFieldMaxUploadNum(fieldConfig);

  // 合并所有 validation 中的 supported_exts（兼容新旧结构）
  const supported_exts = React.useMemo(() => getFieldSupportedExts(fieldConfig), [fieldConfig]);

  const getMaterialLabel = (type: any): string => {
    if (Array.isArray(type)) return getMaterialLabel(type[0]);
    const labels: Record<string, string> = {
      image: '图片内容',
      img: '图片内容',
      video: '视频内容',
      audio: '音频内容',
      refer: '参考内容',
    };
    return labels[type] || '点击上传';
  };

  // 根据类型显示默认的提示文案
  const typeHint = tag || getMaterialLabel(material_type);

  // 构建字段限制信息的 tooltip 内容
  const constraintsTooltipSections = buildFieldConstraintsTooltip(fieldConfig);
  const constraintsTooltipContent =
    constraintsTooltipSections.length > 0 ? (
      <div className="space-y-1">
        {constraintsTooltipSections.map((section, i) => (
          <div key={i}>
            {section.label && (
              <div className="text-[13px] font-medium text-white/90 mb-0.5">{section.label}</div>
            )}
            <div className="space-y-0.5">
              {section.lines.map((line, j) => (
                <div key={j} className="text-xs text-white/60 whitespace-nowrap">
                  {line}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    ) : null;

  // 处理实际上传模拟或真实 API 逻辑
  const processFiles = async (files: FileList | File[]) => {
    let permitted = false;
    isLoginPermit(() => {
      permitted = true;
    });
    if (!permitted) {
      resetFileInput();
      return;
    }

    const validFiles: File[] = [];

    // 0. 前置条件校验
    const fileTypeToValidation: Record<string, any> = {
      image: fieldConfig.image_validation,
      video: fieldConfig.video_validation,
      audio: fieldConfig.audio_validation,
    };

    // 1. 完整字段配置校验（扩展名、文件大小、宽高、比例、时长等）
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // precondition 校验
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const fileType: 'image' | 'video' | 'audio' = isVideoFile(file.name || ext)
        ? 'video'
        : isAudioFile(file.name || ext)
          ? 'audio'
          : 'image';
      const validation = fileTypeToValidation[fileType];
      if (validation?.precondition) {
        const error = checkPrecondition(validation, allAssets, fileType);
        if (error) {
          showErrorToast(error);
          resetFileInput();
          return;
        }
      }

      const isValid = await validateFileAgainstFieldConfig(file, fieldConfig, existingDuration);
      if (!isValid) {
        resetFileInput();
        return;
      }
      validFiles.push(file);
    }

    // 2. 数量限制保护 (不允许本次添加的文件超过 max_upload_num，或追加后超过总量)
    const newTotal = value.length + validFiles.length;
    if (newTotal > max_upload_num) {
      showErrorToast(`上传数量受限: 最多展示 ${max_upload_num} 份`);
      resetFileInput();
      return;
    }

    if (validFiles.length > 0) {
      if (customUpload) {
        customUpload(validFiles);
        resetFileInput();
        return;
      }

      setIsUploading(true);
      onUploadingChange?.(true);

      const tempUrls = validFiles.map(file => URL.createObjectURL(file));
      setLocalPreviews(tempUrls);

      //上传文件
      try {
        const uploadedUrls = await Promise.all(
          validFiles.map(async file => {
            const extMatch = file.name.match(/\.[^.]+$/);
            const ext = extMatch ? extMatch[0].toLowerCase() : '';
            const isVid = isVideoFile(ext);
            const isAudio = isAudioFile(ext);
            const type = isVid ? 'video' : isAudio ? 'audio' : 'img';
            const res = await playgroundService.uploadMaterial(file, type, (p: number) => {
              setUploadProgress(p * 100);
            });
            return res.url;
          })
        );
        onChange([...value, ...uploadedUrls], validFiles);
      } catch (err) {
        console.error('Upload Error: ', err);
        showErrorToast('上传失败，请检查网络或重试');
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
        setLocalPreviews([]);
        onUploadingChange?.(false);
        resetFileInput();
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };
  const handleDragLeave = () => setIsDragActive(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files).catch(err => {
        console.error('processFiles error:', err);
        resetFileInput();
      });
    }
  };

  const removeFile = (vToRemove: string) => {
    onChange(value.filter(v => v !== vToRemove));
  };

  // 生成展示给原生的 accept 约束参数 (e.g. ".jpg,.png")
  const acceptStr = (supported_exts || []).map(e => `.${e}`).join(',');

  return (
    <VTooltip
      content={constraintsTooltipContent || placeholder || typeHint}
      disabled={!constraintsTooltipContent && !placeholder && !typeHint}
    >
      <div
        className={cn(
          'relative flex flex-col group h-full w-full hover:-translate-y-1 hover:scale-[1.16] transition-all duration-300',
          className
        )}
      >
        {/* 限制最多只展示 `max_upload_num` 对应的数量的容器池 */}
        <div
          className={cn(
            'relative flex flex-col items-center justify-center border-0 transition-colors duration-200 h-full w-full',
            isDragActive
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : 'border-dashed border-slate-200 dark:border-slate-700 bg-transparent',
            // 当没有任何物料且 hover 时轻微交互反馈
            value.length === 0 &&
              'hover:bg-slate-100 hover:border-slate-300 dark:hover:bg-slate-800 dark:hover:border-slate-600'
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* 如果没到达上传上限，铺一个不可见的点击曾 */}
          {value.length < max_upload_num && (
            <label className="absolute inset-0 cursor-pointer z-10">
              <input
                type="file"
                className="hidden"
                ref={fileInputRef}
                accept={acceptStr}
                multiple={max_upload_num > 1}
                onChange={handleChange}
              />
            </label>
          )}

          {/* 状态 1: 完全空置状态 */}
          {value.length === 0 && localPreviews.length === 0 && !isUploading && (
            <div className="w-full h-full">
              {customEmptyContent ? (
                customEmptyContent
              ) : (
                <div className="pointer-events-none w-full h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-1 text-center scale-90">
                  <span className="text-2xl font-light text-slate-400 dark:text-slate-500 mb-0 leading-none">
                    +
                  </span>
                  <span
                    className={cn(
                      'font-medium leading-tight mt-0.5',
                      isMini ? 'text-[7px]' : 'text-[10px]'
                    )}
                  >
                    参考内容
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 状态 2: 正在上传提示 */}
          {isUploading && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-20 pointer-events-none rounded-[inherit]">
              <img
                src={loadingSpinner.src}
                alt="loading"
                className={cn(
                  'animate-spin text-white',
                  hideTag ? 'w-4 h-4 mb-0.5' : 'h-5 w-5 mb-1'
                )}
              />
              {!hideTag && (
                <span className="text-[10px] text-white/90 font-medium tracking-wide">
                  {Math.round(uploadProgress)}%
                </span>
              )}
            </div>
          )}

          {/* 状态 3: 成功上传的物料回显或者上传本地预览 */}
          {(value.length > 0 || localPreviews.length > 0) && (
            <>
              {/* 图片或视频不需要限定在圆角容器内 */}
              <div
                className="absolute inset-0 z-0 overflow-hidden w-full h-full cursor-zoom-in"
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  const targetUrl = value.length > 0 ? value[0] : localPreviews[0];
                  if (isVideoFile(targetUrl)) setIsVideoPlayerOpen(true);
                  else if (!isAudioFile(targetUrl)) setIsPreviewOpen(true);
                }}
              >
                {(() => {
                  const targetUrl = value.length > 0 ? value[0] : localPreviews[0];
                  if (isAudioFile(targetUrl)) {
                    return (
                      <img
                        src={audioIcon.src}
                        alt="audio"
                        className="w-full h-full object-cover bg-slate-800 pointer-events-none"
                      />
                    );
                  }
                  if (isVideoFile(targetUrl)) {
                    return (
                      <video
                        src={targetUrl}
                        // autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    );
                  }
                  return (
                    <img
                      src={targetUrl}
                      alt="preview"
                      className="w-full h-full object-cover bg-white pointer-events-none"
                    />
                  );
                })()}
              </div>

              {/* 当且仅当有图且不在上传时，展示悬浮遮罩及删除按钮 */}
              {!isUploading && (
                <div
                  className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/5 dark:bg-white/5 cursor-zoom-in"
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    const targetUrl = value.length > 0 ? value[0] : localPreviews[0];
                    if (isVideoFile(targetUrl)) setIsVideoPlayerOpen(true);
                    else if (!isAudioFile(targetUrl)) setIsPreviewOpen(true);
                  }}
                >
                  <div
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeFile(value[0] || localPreviews[0]);
                    }}
                    className="absolute -top-[10px] -right-[10px] bg-[#1d1f24] hover:bg-slate-800 rounded-full w-6 h-6 flex items-center justify-center text-white cursor-pointer z-[100] shadow-sm border border-white/10"
                    title="移除"
                  >
                    <XIcon className="w-3 h-3" strokeWidth={2.5} />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* 右上角的角标 Tag。在此处渲染且设定高层叠（z-50），避免被状态2的背景遮挡 */}
        {display_tag && tag && !hideTag && (
          <div className="absolute top-[-4px] right-[-4px] z-20 rounded-sm bg-black/75 px-1 py-[1px] text-[8px] leading-tight text-white backdrop-blur-md shadow-sm border border-white/10">
            {tag}
          </div>
        )}

        {/* 预览组件 */}
        {value.length > 0 && (
          <>
            <ImageViewer
              open={isPreviewOpen}
              onOpenChange={setIsPreviewOpen}
              imageUrl={value[0]}
              ouput_id={0}
              hideActions={true}
            />
            <VideoPlayer
              open={isVideoPlayerOpen}
              onOpenChange={setIsVideoPlayerOpen}
              videoUrl={value[0]}
              output_id={0}
              hideActions={true}
            />
          </>
        )}
      </div>
    </VTooltip>
  );
};
