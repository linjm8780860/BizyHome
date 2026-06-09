import React from 'react';
import { InputMaterialsOption, UploadedAsset, InputField } from '../../types';
import { cn } from '@/lib/utils';
import { useWidgetBase } from '../../hooks/useWidgetBase';
import { motion, LayoutGroup } from 'framer-motion';
import { isVideoFile, isAudioFile } from '@/utils/fileTypes';
import { SingleLayout } from './layouts/SingleLayout';
import { PairLayout } from './layouts/PairLayout';
import { MultipleLayout } from './layouts/MultipleLayout';
import { getFieldMaxUploadNum } from '../../utils/materials';

export interface InputMaterialsWidgetProps {
  options: InputMaterialsOption[];
  activeLayoutId: string;
  onLayoutChange: (widgetId: string) => void;
  assets: UploadedAsset[];
  onAddAsset: (asset: UploadedAsset) => void;
  onRemoveAsset: (id: string) => void;
  onUpdateAsset: (id: string, updates: Partial<UploadedAsset>) => void;
  className?: string;
  isMini?: boolean;
}

export const InputMaterialsWidget: React.FC<InputMaterialsWidgetProps> = ({
  options,
  activeLayoutId,
  // onLayoutChange,
  assets,
  onAddAsset,
  onRemoveAsset,
  onUpdateAsset,
  className,
  isMini,
}) => {
  const activeOption = options
    ? options.find(opt => opt.widget_id === activeLayoutId) || options[0]
    : null;

  const resolveAssetTypeForField = React.useCallback((field: InputField, source: string) => {
    const inferredType = isVideoFile(source) ? 'video' : isAudioFile(source) ? 'audio' : 'image';

    if (Array.isArray(field.material_type)) {
      const normalized = field.material_type.map(type => (type === 'img' ? 'image' : type));
      if (normalized.includes(inferredType)) return inferredType as UploadedAsset['type'];
      if (normalized.includes('refer')) return inferredType as UploadedAsset['type'];
      return (normalized[0] === 'refer' ? inferredType : normalized[0]) as UploadedAsset['type'];
    }

    if (field.material_type === 'refer') return inferredType as UploadedAsset['type'];
    if (field.material_type === 'img') return 'image' as const;
    return field.material_type as UploadedAsset['type'];
  }, []);

  /** 按字段+类型统计素材数量 */
  const getFieldAssetCountsByType = React.useCallback(() => {
    if (!activeOption) return [];

    const usableAssets = assets.filter(asset => asset.status !== 'error');
    const fields = activeOption.input_fields || [];

    if (activeOption.layout === 'pair') {
      return fields.map((field, index) => {
        const refId = field.tag || (index === 0 ? '首帧' : index === 1 ? '尾帧' : undefined);
        const matched = usableAssets.filter(
          asset =>
            asset.fieldIndex === index ||
            (asset.fieldIndex == null && refId ? asset.refId === refId : false)
        );
        return {
          total: matched.length,
          images: matched.filter(a => a.type === 'image').length,
          videos: matched.filter(a => a.type === 'video').length,
          audios: matched.filter(a => a.type === 'audio').length,
        };
      });
    }

    const counts: { total: number; images: number; videos: number; audios: number }[] = fields.map(
      () => ({ total: 0, images: 0, videos: 0, audios: 0 })
    );
    let assetIndex = 0;
    fields.forEach((field, fieldIdx) => {
      const maxNum = getFieldMaxUploadNum(field);
      let used = 0;
      while (assetIndex < usableAssets.length && used < maxNum) {
        const a = usableAssets[assetIndex];
        counts[fieldIdx].total += 1;
        if (a.type === 'image') counts[fieldIdx].images += 1;
        else if (a.type === 'video') counts[fieldIdx].videos += 1;
        else if (a.type === 'audio') counts[fieldIdx].audios += 1;
        used += 1;
        assetIndex += 1;
      }
    });

    return counts;
  }, [activeOption, assets]);

  useWidgetBase(
    'input_materials',
    {
      submitEnabled: () => {
        if (!activeOption?.input_fields?.length) return true;
        const countsByType = getFieldAssetCountsByType();
        return activeOption.input_fields.every((field, index) => {
          const counts = countsByType[index];
          if (!counts) return true;

          // common_validation 的 min_upload_num 校验总数量
          const commonMin = field.common_validation?.min_upload_num;
          if (commonMin != null && commonMin >= 1 && counts.total < commonMin) return false;

          // 按类型分别校验 min_upload_num
          const imgMin = field.image_validation?.min_upload_num;
          if (imgMin != null && imgMin >= 1 && counts.images < imgMin) return false;
          const vidMin = field.video_validation?.min_upload_num;
          if (vidMin != null && vidMin >= 1 && counts.videos < vidMin) return false;
          const audMin = field.audio_validation?.min_upload_num;
          if (audMin != null && audMin >= 1 && counts.audios < audMin) return false;

          return true;
        });
      },
      isValid: () => {
        if (!activeOption?.input_fields?.length) return { valid: true };

        const countsByType = getFieldAssetCountsByType();
        for (let index = 0; index < activeOption.input_fields.length; index += 1) {
          const field = activeOption.input_fields[index];
          const counts = countsByType[index];
          if (!counts) continue;

          // 收集所有未满足的类型限制，合并为一条提示
          const missing: string[] = [];
          const imgMin = field.image_validation?.min_upload_num;
          if (imgMin != null && imgMin >= 1 && counts.images < imgMin)
            missing.push(`${imgMin} 张图片`);
          const vidMin = field.video_validation?.min_upload_num;
          if (vidMin != null && vidMin >= 1 && counts.videos < vidMin)
            missing.push(`${vidMin} 个视频`);
          const audMin = field.audio_validation?.min_upload_num;
          if (audMin != null && audMin >= 1 && counts.audios < audMin)
            missing.push(`${audMin} 个音频`);

          if (missing.length > 0) {
            const prefix = field.tag ? `${field.tag}至少需要上传 ` : '至少需要上传 ';
            return { valid: false, message: prefix + missing.join('和') };
          }

          // common_validation 的 min_upload_num 校验总数量
          const commonMin = field.common_validation?.min_upload_num;
          if (commonMin != null && commonMin >= 1 && counts.total < commonMin) {
            return {
              valid: false,
              message: field.tag
                ? `${field.tag}至少需要上传 ${commonMin} 个文件`
                : `至少需要上传 ${commonMin} 个文件`,
            };
          }
        }

        return { valid: true };
      },
    },
    [activeLayoutId, activeOption, assets, getFieldAssetCountsByType]
  );

  if (!options || options.length === 0 || !activeOption) return null;
  if (!activeOption.input_fields || activeOption.input_fields.length === 0) return null;

  const renderLayout = (opt: InputMaterialsOption) => {
    // 使用 LayoutGroup 让跨容器组件也有 layout transition
    return (
      <LayoutGroup id="playground-materials">
        <motion.div
          key={opt.layout}
          layout
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.15, ease: 'easeInOut' }}
          className="w-full"
        >
          {(() => {
            switch (opt.layout) {
              case 'single':
                return (
                  <SingleLayout
                    opt={opt}
                    assets={assets}
                    onAddAsset={onAddAsset}
                    onRemoveAsset={onRemoveAsset}
                    onUpdateAsset={onUpdateAsset}
                    resolveAssetTypeForField={resolveAssetTypeForField}
                    isMini={isMini}
                  />
                );

              case 'pair':
                return (
                  <PairLayout
                    opt={opt}
                    assets={assets}
                    onAddAsset={onAddAsset}
                    onRemoveAsset={onRemoveAsset}
                    onUpdateAsset={onUpdateAsset}
                    resolveAssetTypeForField={resolveAssetTypeForField}
                    isMini={isMini}
                  />
                );

              case 'multiple':
                return (
                  <MultipleLayout
                    opt={opt}
                    assets={assets}
                    onAddAsset={onAddAsset}
                    onRemoveAsset={onRemoveAsset}
                    isMini={isMini}
                  />
                );

              default:
                return null;
            }
          })()}
        </motion.div>
      </LayoutGroup>
    );
  };

  return <div className={cn('flex flex-col gap-4', className)}>{renderLayout(activeOption)}</div>;
};
