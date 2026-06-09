import React from 'react';
import { InputMaterialsOption, UploadedAsset, InputField } from '../../types';
import { BaseUploaderNode } from './BaseUploaderNode';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, AlertCircle } from 'lucide-react';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';
import { isVideoFile, isAudioFile } from '@/utils/fileTypes';
import { playgroundService } from '@/services/playgroundService';
import { showErrorToast } from '@/utils/toast';
import { usePlaygroundStore } from '../../store';
import loadingSpinner from '@/assets/images/playground/loadingSpinner.svg';
import ImageViewer from '@/components/pc/models/ImageViewer';
import VideoPlayer from '@/components/pc/models/VideoPlayer';
import {
  getFieldMaxUploadNum,
  checkTypeUploadCount,
  validateFileAgainstFieldConfig,
  checkPrecondition,
} from '../../utils/materials';

export const MultipleUploader: React.FC<{
  opt: InputMaterialsOption;
  assets: UploadedAsset[];
  onAddAsset: (asset: UploadedAsset) => void;
  onRemoveAsset: (id: string) => void;
  isMini?: boolean;
  emptyCardRotation?: number;
  singleCardRotation?: number;
}> = ({
  opt,
  assets,
  onAddAsset,
  onRemoveAsset,
  isMini,
  emptyCardRotation = -6,
  singleCardRotation = -6,
}) => {
  const STACK_ROTATIONS = [-6, 6, -5, 5, -8, 8, 7];
  const [isHovered, setIsHovered] = React.useState(false);
  const [hoveredCardIndex, setHoveredCardIndex] = React.useState<number | null>(null);
  const [previewIndex, setPreviewIndex] = React.useState<number | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = React.useState<string | null>(null);
  const field = opt.input_fields[0];
  const maxUploadNum = getFieldMaxUploadNum(field);
  const normalizeMaterialType = (
    materialType: InputField['material_type'],
    source: string
  ): UploadedAsset['type'] => {
    const inferredType = isVideoFile(source) ? 'video' : isAudioFile(source) ? 'audio' : 'image';

    if (Array.isArray(materialType)) {
      const normalized = materialType.map(type => (type === 'img' ? 'image' : type));
      if (normalized.includes(inferredType)) return inferredType;
      if (normalized.includes('refer')) return inferredType;
      return (normalized[0] === 'refer' ? inferredType : normalized[0]) as UploadedAsset['type'];
    }

    if (materialType === 'refer') return inferredType;
    if (materialType === 'img') return 'image';
    return materialType;
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds || !Number.isFinite(seconds)) return '00:00';
    const total = Math.max(0, Math.floor(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCustomUpload = async (files: File[]) => {
    // 前置条件校验：按文件类型分组检查 precondition
    const typeToValidation: Record<string, any> = {
      image: field.image_validation,
      video: field.video_validation,
      audio: field.audio_validation,
    };
    const preconditionBlocked = new Set<string>();
    for (const file of files) {
      const resolvedType = normalizeMaterialType(field.material_type, file.name);
      const fileType: 'image' | 'video' | 'audio' =
        resolvedType === 'video' ? 'video' : resolvedType === 'audio' ? 'audio' : 'image';
      if (preconditionBlocked.has(fileType)) continue;
      const validation = typeToValidation[fileType];
      if (validation?.precondition) {
        const error = checkPrecondition(validation, assets, fileType);
        if (error) {
          showErrorToast(error);
          preconditionBlocked.add(fileType);
        }
      }
    }
    // 过滤掉被 precondition 阻止的类型文件
    const allowedFiles = files.filter(file => {
      const resolvedType = normalizeMaterialType(field.material_type, file.name);
      const fileType: 'image' | 'video' | 'audio' =
        resolvedType === 'video' ? 'video' : resolvedType === 'audio' ? 'audio' : 'image';
      return !preconditionBlocked.has(fileType);
    });
    if (allowedFiles.length === 0) return;

    const existingDuration = assets.reduce((sum, a) => sum + (a.duration || 0), 0);
    const validFiles: File[] = [];
    for (const file of allowedFiles) {
      const isValid = await validateFileAgainstFieldConfig(file, field, existingDuration);
      if (!isValid) continue;
      validFiles.push(file);
    }
    if (validFiles.length === 0) return;

    let imgCount = assets.filter(
      a => a.type !== 'video' && a.type !== 'audio' && !isVideoFile(a.url) && !isAudioFile(a.url)
    ).length;
    let vidCount = assets.filter(a => a.type === 'video' || isVideoFile(a.url)).length;
    let audCount = assets.filter(a => a.type === 'audio' || isAudioFile(a.url)).length;

    const filteredFiles: File[] = [];
    for (const file of validFiles) {
      const resolvedType = normalizeMaterialType(field.material_type, file.name);
      const fileType: 'image' | 'video' | 'audio' =
        resolvedType === 'video' ? 'video' : resolvedType === 'audio' ? 'audio' : 'image';
      const currentTypeCount =
        fileType === 'video' ? vidCount : fileType === 'audio' ? audCount : imgCount;
      const totalCount = imgCount + vidCount + audCount;
      const limit = checkTypeUploadCount(field, fileType, currentTypeCount, totalCount);
      if (!limit.allowed) {
        showErrorToast(limit.reason || '数量已达上限');
        continue;
      }
      filteredFiles.push(file);
      if (fileType === 'video') vidCount++;
      else if (fileType === 'audio') audCount++;
      else imgCount++;
    }

    if (filteredFiles.length === 0) return;

    filteredFiles.forEach(file => {
      const resolvedType = normalizeMaterialType(field.material_type, file.name);
      const isVid = resolvedType === 'video';
      const isAud = resolvedType === 'audio';

      const currentIdx = isVid ? vidCount : isAud ? audCount : imgCount;
      if (isVid) vidCount++;
      else if (isAud) audCount++;
      else imgCount++;

      const id = Math.random().toString(36).substring(7);
      const tempUrl = URL.createObjectURL(file);
      const type = isVid ? 'video' : isAud ? 'audio' : 'image';

      onAddAsset({
        id,
        refId: isVid ? `视频${currentIdx}` : isAud ? `音频${currentIdx}` : `图片${currentIdx}`,
        url: tempUrl,
        type,
        file,
        status: 'uploading',
        progress: 0,
      });

      const typeStr = isVid ? 'video' : isAud ? 'audio' : 'img';
      playgroundService
        .uploadMaterial(file, typeStr, progress => {
          usePlaygroundStore.getState().updateAsset(id, { progress: progress * 100 });
        })
        .then(res => {
          usePlaygroundStore
            .getState()
            .updateAsset(id, { url: res.url, status: 'done', progress: 100 });
        })
        .catch(err => {
          console.error('Upload Error:', err);
          showErrorToast('上传失败，请检查网络或重试');
          usePlaygroundStore.getState().removeAsset(id);
        });
    });
  };

  if (assets.length === 0) {
    return (
      <motion.div layout className="flex items-center gap-1.5 py-1 w-max min-w-[40px]">
        <motion.div
          layout
          initial={{ rotate: emptyCardRotation }}
          animate={{ rotate: emptyCardRotation }}
          className="origin-bottom-right drop-shadow-sm flex-shrink-0"
        >
          <BaseUploaderNode
            fieldConfig={field}
            value={[]}
            onChange={() => {}}
            customUpload={handleCustomUpload}
            allAssets={assets}
            className={cn(
              'bg-slate-800 border-slate-700 text-slate-200 shadow-md transition-[width,height,padding,font-size,transform] duration-200 ease-out',
              isMini ? 'w-[42px] h-[52px] text-[9px] p-[2px]' : 'w-[56px] h-[70px] text-[10px]'
            )}
            placeholder={isMini ? '' : opt.placeholder}
            isMini={isMini}
          />
        </motion.div>
      </motion.div>
    );
  }

  // 0 或 1 张、且未展开时：与 BaseUploaderNode 外层保持一致的 hover lift 效果
  const shouldLiftOnHover = !isHovered && assets.length <= 1;

  return (
    <div
      className={cn(
        'relative shrink-0 flex items-center group px-1 select-none overflow-visible transition-transform duration-200',
        isMini ? 'w-[46px] h-[52px]' : 'w-[64px] h-[99px]',
        shouldLiftOnHover && 'hover:-translate-y-1 hover:scale-[1.16]'
      )}
      onPointerEnter={e => {
        const target = e.target as HTMLElement;
        const fromDirectUploadTrigger =
          !!target.closest('[data-direct-upload-trigger="true"]') &&
          assets.length > 0 &&
          !isHovered;
        // Require explicit interaction to expand
        if (fromDirectUploadTrigger || previewIndex !== null || !!videoPreviewUrl) return;
        setIsHovered(true);
      }}
      onPointerLeave={() => setIsHovered(false)}
    >
      {assets.length === 1 && isHovered && (
        <div className="absolute inset-y-0 left-full w-[72px] pointer-events-auto" />
      )}
      <motion.div
        layout="position"
        className={cn(
          'flex items-center',
          isMini ? 'min-h-[52px]' : 'min-h-[99px]',
          isHovered
            ? assets.length === 1
              ? cn(
                  'absolute z-[60] inset-y-0 left-0 right-0 mx-auto overflow-visible items-center pb-0',
                  isMini ? 'w-[42px]' : 'w-[56px]'
                )
              : 'absolute z-[60] left-0 inset-y-0 w-max max-w-[80vw] md:max-w-[1100px] overflow-x-auto overflow-y-hidden scrollbar-hide hide-scroll pl-2 pr-3 pt-2 items-center pb-0'
            : cn(
                'relative h-full justify-center mx-auto overflow-visible items-center',
                isMini ? 'w-[42px]' : 'w-[56px]'
              )
        )}
        transition={{ duration: 0.1 }}
      >
        <style jsx global>{`
          .hide-scroll::-webkit-scrollbar {
            display: none !important;
            width: 0 !important;
            height: 0 !important;
          }
          .hide-scroll {
            -ms-overflow-style: none !important;
            scrollbar-width: none !important;
          }
        `}</style>
        <AnimatePresence>
          {assets.map((asset, idx) => {
            const rot = STACK_ROTATIONS[idx % STACK_ROTATIONS.length];
            const isVid = asset.type === 'video' || isVideoFile(asset.url);
            const isAud = asset.type === 'audio' || isAudioFile(asset.url);

            return (
              <motion.div
                key={asset.id}
                layout="position"
                transition={{ duration: 0.1 }}
                initial={{
                  opacity: 0,
                  scale: 0.8,
                  rotate: assets.length === 1 ? singleCardRotation : rot,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  rotate: assets.length === 1 ? singleCardRotation : rot,
                  y: 0,
                }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={cn(
                  'shrink-0 overflow-visible',
                  isMini ? 'w-[42px] h-[52px] p-[2px]' : 'w-[56px] h-[70px]',
                  !isHovered && 'absolute'
                )}
                onMouseEnter={() => {
                  if (isHovered) setHoveredCardIndex(idx);
                }}
                onMouseLeave={() => {
                  if (isHovered) setHoveredCardIndex(prev => (prev === idx ? null : prev));
                }}
                style={{
                  zIndex: hoveredCardIndex === idx ? 120 : isHovered ? 1 : idx,
                  marginLeft: isHovered && idx !== 0 ? 12 : 0,
                }}
              >
                <div
                  className={cn(
                    'w-full h-full bg-white dark:bg-slate-800 shadow-md border border-slate-200 dark:border-slate-700 overflow-visible group relative cursor-pointer rounded-sm',
                    isHovered
                      ? 'hover:-translate-y-1 hover:scale-[1.16] transition-[transform,colors] duration-500'
                      : 'transition-colors duration-200'
                  )}
                >
                  <div className="absolute inset-0 z-0 overflow-hidden w-full h-full rounded-[inherit]">
                    {isAud ? (
                      <img
                        src={audioIcon.src}
                        alt="audio"
                        className="w-full h-full object-cover bg-slate-800 pointer-events-none"
                      />
                    ) : isVid ? (
                      <video
                        src={asset.url}
                        preload="metadata"
                        onLoadedMetadata={e => {
                          const duration = e.currentTarget.duration;
                          if (
                            Number.isFinite(duration) &&
                            duration > 0 &&
                            (!asset.duration || Math.abs(asset.duration - duration) > 0.1)
                          ) {
                            usePlaygroundStore.getState().updateAsset(asset.id, { duration });
                          }
                        }}
                        // autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    ) : (
                      <img
                        src={asset.url}
                        alt="image"
                        className="w-full h-full object-cover bg-white pointer-events-none"
                      />
                    )}
                  </div>
                  <div className="absolute top-[-4px] right-[-4px] z-20 rounded-sm bg-black/75 px-1 py-[1px] text-[8px] leading-tight text-white backdrop-blur-md shadow-sm border border-white/10 pointer-events-none">
                    {asset.refId ||
                      (isVid ? `视频${idx + 1}` : isAud ? `音频${idx + 1}` : `图片${idx + 1}`)}
                  </div>
                  {isVid && (
                    <div
                      className={cn(
                        'absolute z-20 bg-black/50 text-white rounded backdrop-blur-sm pointer-events-none',
                        isMini
                          ? 'bottom-0.5 left-1/2 -translate-x-1/2 text-[8px] px-1 py-0'
                          : 'bottom-1 right-1 text-[10px] px-1.5 py-[2px]'
                      )}
                    >
                      {formatDuration(asset.duration)}
                    </div>
                  )}
                  {asset.status === 'uploading' && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-10 pointer-events-none">
                      <img
                        src={loadingSpinner.src}
                        alt="loading"
                        className="animate-spin text-white h-5 w-5 mb-1"
                      />
                      <span className="text-[10px] text-white/90">
                        {Math.round(asset.progress || 0)}%
                      </span>
                    </div>
                  )}
                  {asset.status === 'error' && (
                    <div className="absolute inset-0 bg-red-500/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 pointer-events-none">
                      <AlertCircle className="w-5 h-5 text-white mb-1" />
                      <span className="text-[10px] text-white font-medium">失败</span>
                    </div>
                  )}
                  {/* 悬浮遮罩、大图预览及删除小叉叉，只有当 isHovered 被展开时才可能互动 */}
                  {isHovered && asset.status !== 'uploading' && asset.status !== 'error' && (
                    <div
                      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/5 dark:bg-white/5 cursor-zoom-in"
                      onClick={e => {
                        const target = e.target as HTMLElement;
                        if (target.closest('[data-remove-button="true"]')) {
                          e.preventDefault();
                          e.stopPropagation();
                          return;
                        }
                        e.preventDefault();
                        e.stopPropagation();
                        if (isVid) setVideoPreviewUrl(asset.url);
                        else if (!isAud) {
                          const imgAssets = assets.filter(
                            a =>
                              a.type !== 'video' &&
                              a.type !== 'audio' &&
                              !isVideoFile(a.url) &&
                              !isAudioFile(a.url)
                          );
                          const currentImgIdx = imgAssets.findIndex(a => a.id === asset.id);
                          setPreviewIndex(currentImgIdx >= 0 ? currentImgIdx : 0);
                        }
                      }}
                    >
                      <button
                        type="button"
                        data-remove-button="true"
                        aria-label="移除"
                        onPointerDown={e => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          onRemoveAsset(asset.id);
                        }}
                        className="absolute -top-[10px] -right-[10px] bg-[#1d1f24] hover:bg-slate-800 rounded-full w-6 h-6 flex items-center justify-center text-white cursor-pointer z-[100] shadow-sm border border-white/10 pointer-events-auto"
                      >
                        <X className="w-3 h-3" strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {assets.length < maxUploadNum && (
          <motion.div
            data-direct-upload-trigger="true"
            layout="position"
            transition={{ duration: 0.1 }}
            initial={{ rotate: STACK_ROTATIONS[assets.length % STACK_ROTATIONS.length] * 2.0 }}
            animate={{
              rotate: isHovered ? STACK_ROTATIONS[assets.length % STACK_ROTATIONS.length] * 1.2 : 0,
            }}
            className={cn(
              'shrink-0 z-50',
              isHovered
                ? isMini
                  ? 'w-[42px] h-[52px] opacity-100 p-[2px]'
                  : 'w-[56px] h-[70px] opacity-100'
                : isMini
                  ? 'absolute -bottom-1 -right-2.5'
                  : 'absolute bottom-[3px] -right-3'
            )}
            style={{
              zIndex: hoveredCardIndex !== null ? 40 : undefined,
              marginLeft: isHovered && assets.length > 0 ? 12 : 0,
            }}
          >
            <BaseUploaderNode
              fieldConfig={field}
              value={[]}
              onChange={() => {}}
              customUpload={handleCustomUpload}
              allAssets={assets}
              className={cn(
                'transition-[background-color,border-color,transform] duration-100',
                isHovered
                  ? isMini
                    ? 'w-[42px] h-[52px] bg-slate-800 border-slate-700 text-slate-200 text-[9px] p-[2px]'
                    : 'w-[56px] h-[70px] bg-slate-800 border-slate-700 text-slate-200 text-[10px]'
                  : cn(
                      '!bg-slate-800 !rounded-full overflow-hidden shadow-lg !border-solid border border-slate-600 cursor-pointer flex items-center justify-center p-0 min-h-0 aspect-auto hover:bg-slate-700 hover:translate-y-0 hover:scale-110',
                      isMini ? 'w-[25px] h-[25px]' : 'w-[28px] h-[28px]'
                    )
              )}
              hideTag={true}
              customEmptyContent={
                <div
                  className="absolute inset-0 w-full h-full flex flex-col items-center justify-center pointer-events-none text-slate-300 transition-all duration-300 cursor-pointer"
                  onClick={() => setIsHovered(false)}
                >
                  <Plus
                    className={cn(
                      'pointer-events-none transition-colors group-hover:text-purple-500',
                      isMini ? 'w-3.5 h-3.5' : 'w-5 h-5'
                    )}
                  />
                  <div
                    className={cn(
                      'overflow-hidden flex items-center justify-center',
                      isHovered ? 'h-4 opacity-100 mt-1' : 'h-0 opacity-0 mt-0'
                    )}
                  >
                    <span
                      className={cn(
                        'font-medium leading-tight whitespace-nowrap',
                        isMini ? 'text-[7px]' : 'text-[10px]'
                      )}
                    >
                      上传参考
                    </span>
                  </div>
                </div>
              }
              placeholder="上传参考内容"
              isMini={isMini}
            />
          </motion.div>
        )}
      </motion.div>

      {/* 预览组件 */}
      <ImageViewer
        open={previewIndex !== null}
        onOpenChange={open => {
          if (!open) setPreviewIndex(null);
          setIsHovered(false);
        }}
        imageUrl={
          previewIndex !== null
            ? assets.filter(
                a =>
                  a.type !== 'video' &&
                  a.type !== 'audio' &&
                  !isVideoFile(a.url) &&
                  !isAudioFile(a.url)
              )[previewIndex]?.url
            : ''
        }
        imageUrls={assets
          .filter(
            a =>
              a.type !== 'video' && a.type !== 'audio' && !isVideoFile(a.url) && !isAudioFile(a.url)
          )
          .map(a => a.url)}
        initialIndex={previewIndex || 0}
        ouput_id={0}
        hideActions={true}
      />

      {videoPreviewUrl && (
        <VideoPlayer
          open={!!videoPreviewUrl}
          onOpenChange={open => {
            if (!open) setVideoPreviewUrl(null);
            setIsHovered(false);
          }}
          videoUrl={videoPreviewUrl}
          output_id={0}
          hideActions={true}
        />
      )}
    </div>
  );
};
