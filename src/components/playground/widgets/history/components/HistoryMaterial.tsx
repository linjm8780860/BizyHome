import React from 'react';
import { InputMaterialPayloadItem } from '../../../types';
import { usePlaygroundStore } from '../../../store/playgroundStore';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';
import { isVideoFile, isAudioFile } from '@/utils/fileTypes';
import { getOssThumbUrl } from '@/utils/ossCompress';
import { buildAssetsFromInputMaterialPayload } from '@/components/playground/utils/prompt';
import {
  isMaterialTypeSupported,
  getNextAssetAssignment,
  checkTypeUploadLimit,
} from '../../../utils/materials';
export const HistoryMaterial = ({ data }: { data?: InputMaterialPayloadItem }) => {
  const [isHovered, setIsHovered] = React.useState(false);
  const assets = React.useMemo(() => buildAssetsFromInputMaterialPayload(data), [data]);

  if (!data || assets.length === 0) return null;

  const count = assets.length;

  const assetsWrapBase = 'flex items-center';
  const assetsWrapHovered =
    count === 1
      ? 'relative h-full justify-center w-[56px] mx-auto overflow-visible'
      : 'absolute z-[60] left-0 inset-y-0 w-max max-w-[120vw] md:max-w-[850px] overflow-visible px-0';
  const assetsWrapIdle = 'relative h-full justify-center w-[56px] mx-auto overflow-visible';

  const handleSetReference = (clickedAssetIdx?: number) => {
    const store = usePlaygroundStore.getState();
    const schema = store.schema;

    const materialsConfig = schema?.payloads?.find(
      (p: any) => p.component === 'input_materials'
    )?.config;
    if (!materialsConfig || !materialsConfig.supported_materials) {
      showErrorToast('当前模型不支持参考素材');
      return;
    }

    const targetAssets = clickedAssetIdx != null ? [assets[clickedAssetIdx]] : assets;

    let targetLayout = materialsConfig.supported_materials?.find(
      (item: any) => item.widget_id === store.uiState.activeLayoutId
    );

    if (
      !targetLayout ||
      !targetAssets.every(asset => isMaterialTypeSupported(asset, targetLayout))
    ) {
      targetLayout = materialsConfig.supported_materials?.find((item: any) =>
        targetAssets.every(asset => isMaterialTypeSupported(asset, item))
      );
    }

    if (!targetLayout) {
      showErrorToast(`当前模型不支持上传该类型的历史素材`);
      return;
    }

    store.setActiveLayoutId(targetLayout.widget_id);

    const currentAssets = [...store.assets];
    let hasAdded = false;

    for (const asset of targetAssets) {
      if (currentAssets.some(a => a.url === asset.url)) {
        showErrorToast('该素材已在参考列表中');
        continue;
      }

      const { refId, fieldIndex, shouldReplaceId } = getNextAssetAssignment(
        currentAssets,
        targetLayout,
        asset.type,
        asset.url
      );

      const targetField = targetLayout.input_fields[fieldIndex];
      if (targetField && !shouldReplaceId) {
        const normalizedType = (asset.type === 'img' ? 'image' : asset.type) as
          | 'image'
          | 'video'
          | 'audio';
        const limitResult = checkTypeUploadLimit(targetField, currentAssets, normalizedType);
        if (!limitResult.allowed) {
          showErrorToast(limitResult.reason || '数量已达上限');
          break;
        }
      }

      if (shouldReplaceId) {
        store.removeAsset(shouldReplaceId);
        const idx = currentAssets.findIndex(a => a.id === shouldReplaceId);
        if (idx !== -1) currentAssets.splice(idx, 1);
      }

      const newAsset = { ...asset, id: Math.random().toString(36).substring(7), refId, fieldIndex };
      store.addAsset(newAsset);
      currentAssets.push(newAsset);
      hasAdded = true;
    }

    if (hasAdded) {
      showSuccessToast('已添加为参考素材');
    }
  };

  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            onClick={() => handleSetReference()}
            className="relative w-full h-[80px] flex items-center group py-1 px-2 select-none overflow-visible cursor-pointer"
            onPointerEnter={() => setIsHovered(true)}
            onPointerLeave={() => setIsHovered(false)}
          >
            <motion.div
              className={cn(assetsWrapBase, isHovered ? assetsWrapHovered : assetsWrapIdle)}
              transition={{ duration: 0.1 }}
            >
              <style jsx>{`
                .hide-scroll::-webkit-scrollbar {
                  display: none;
                }
                .hide-scroll {
                  -ms-overflow-style: none;
                  scrollbar-width: none;
                }
              `}</style>

              <AnimatePresence>
                {assets.map((asset, idx) => {
                  const rotations = [-6, 6, -3, 3, -8, 8, 0];
                  const rot = rotations[idx % rotations.length];
                  const isVid = asset.type === 'video' || isVideoFile(asset.url);
                  const isAud = asset.type === 'audio' || isAudioFile(asset.url);

                  return (
                    <motion.div
                      key={asset.id}
                      onClick={e => {
                        e.stopPropagation();
                        handleSetReference(idx);
                      }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      initial={false}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        rotate: isHovered ? rot * 1.5 : rot * 1.5,
                        y: 0,
                      }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className={cn(
                        'shrink-0 w-[56px] h-[70px] bg-white dark:bg-slate-800 shadow-md border hover:border-blue-400 border-slate-200 dark:border-slate-700 overflow-visible group/item relative cursor-pointer transform-gpu will-change-transform origin-center',
                        !isHovered && 'absolute'
                      )}
                      style={{
                        zIndex: isHovered ? 1 : idx,
                      }}
                      whileHover={isHovered ? { scale: 1.16, x: 0, y: 0 } : {}}
                    >
                      {isAud ? (
                        <img
                          src={audioIcon.src}
                          alt="audio"
                          className="w-full h-full object-cover bg-slate-800"
                        />
                      ) : isVid ? (
                        <video
                          src={asset.url}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={getOssThumbUrl(asset.url)}
                          alt="image"
                          className="w-full h-full object-cover bg-white"
                        />
                      )}

                      <div className="absolute top-[-4px] right-[-4px] z-20 rounded-sm bg-black/75 px-1 py-[1px] text-[8px] leading-tight text-white backdrop-blur-md shadow-sm border border-white/10 pointer-events-none">
                        {asset.refId}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>

            {count > 1 && !isHovered && (
              <div className="absolute bottom-0 right-0 bg-black/60 text-white text-[10px] px-1 py-0.5 rounded-tl-sm z-20 font-medium">
                +{count - 1}
              </div>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="center"
          className="bg-slate-800 text-white dark:bg-slate-700 rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
        >
          作为参考素材使用
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700" />
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
