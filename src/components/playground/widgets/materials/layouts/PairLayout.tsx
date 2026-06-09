import React from 'react';
import { InputMaterialsOption, UploadedAsset, InputField } from '../../../types';
import { BaseUploaderNode } from '../BaseUploaderNode';
import { MultipleUploader } from '../MultipleUploader';
import { cn } from '@/lib/utils';
import { SwapIcon } from '../../../icons';
import { motion } from 'framer-motion';
import { usePlaygroundStore } from '../../../store';
import { getFieldMaxUploadNum } from '../../../utils/materials';

// ── Pair 专用工具函数 ──

export const getPairFieldTag = (field: InputField, fieldIndex: number) =>
  field.tag || (fieldIndex === 0 ? '首帧' : fieldIndex === 1 ? '尾帧' : `字段${fieldIndex + 1}`);

export const getPairFieldAssets = (
  assets: UploadedAsset[],
  field: InputField,
  fieldIndex: number
) => {
  const tag = getPairFieldTag(field, fieldIndex);
  return assets.filter(
    asset =>
      asset.fieldIndex === fieldIndex ||
      (asset.fieldIndex == null && tag ? asset.refId === tag : false)
  );
};

export const buildPairFieldRefId = (
  field: InputField,
  fieldIndex: number,
  assetType: UploadedAsset['type'],
  itemIndex: number
) => {
  const tag = getPairFieldTag(field, fieldIndex);
  if (getFieldMaxUploadNum(field) === 1 && tag) return tag;
  if (assetType === 'audio') return `音频${itemIndex}`;
  if (assetType === 'video') return `视频${itemIndex}`;
  return tag ? `${tag}${itemIndex}` : `图片${itemIndex}`;
};

export const getLivePairFieldAssetCount = (field: InputField, fieldIndex: number) => {
  const tag = getPairFieldTag(field, fieldIndex);
  return usePlaygroundStore
    .getState()
    .assets.filter(
      asset =>
        asset.fieldIndex === fieldIndex ||
        (asset.fieldIndex == null && tag ? asset.refId === tag : false)
    ).length;
};

// ── PairLayout 组件 ──

export interface PairLayoutProps {
  opt: InputMaterialsOption;
  assets: UploadedAsset[];
  onAddAsset: (asset: UploadedAsset) => void;
  onRemoveAsset: (id: string) => void;
  onUpdateAsset: (id: string, updates: Partial<UploadedAsset>) => void;
  resolveAssetTypeForField: (field: InputField, source: string) => UploadedAsset['type'];
  isMini?: boolean;
}

export const PairLayout: React.FC<PairLayoutProps> = ({
  opt,
  assets,
  onAddAsset,
  onRemoveAsset,
  onUpdateAsset,
  resolveAssetTypeForField,
  isMini,
}) => {
  const field1 = opt.input_fields[0];
  const field2 = opt.input_fields[1];
  const maxNum1 = getFieldMaxUploadNum(field1);
  const maxNum2 = getFieldMaxUploadNum(field2);
  const field1Assets = getPairFieldAssets(assets, field1, 0);
  const field2Assets = getPairFieldAssets(assets, field2, 1);
  const canSwapPair = !!opt.swappable && maxNum1 === 1 && maxNum2 === 1;

  const handleSwapValues = () => {
    if (!opt || opt.layout !== 'pair') return;
    if (!field1 || !field2) return;

    const asset1 = field1Assets[0];
    const asset2 = field2Assets[0];
    if (asset1 && asset2) {
      onUpdateAsset(asset1.id, {
        fieldIndex: 1,
        refId: buildPairFieldRefId(field2, 1, asset1.type, 1),
      });
      onUpdateAsset(asset2.id, {
        fieldIndex: 0,
        refId: buildPairFieldRefId(field1, 0, asset2.type, 1),
      });
    } else if (asset1) {
      onUpdateAsset(asset1.id, {
        fieldIndex: 1,
        refId: buildPairFieldRefId(field2, 1, asset1.type, 1),
      });
    } else if (asset2) {
      onUpdateAsset(asset2.id, {
        fieldIndex: 0,
        refId: buildPairFieldRefId(field1, 0, asset2.type, 1),
      });
    }
  };

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 py-1 px-2 w-max transition-[min-width,height,padding] duration-200 ease-out',
        isMini
          ? maxNum2 > 1
            ? 'min-w-[116px] h-[52px]'
            : 'min-w-[86px] h-[52px]'
          : maxNum2 > 1
            ? 'min-w-[164px] h-[99px]'
            : 'min-w-[136px] h-[99px]'
      )}
    >
      <motion.div
        initial={false}
        animate={{ rotate: 0 }}
        className="origin-bottom-right drop-shadow-sm flex-shrink-0"
      >
        {maxNum1 > 1 ? (
          <MultipleUploader
            opt={{
              ...opt,
              input_fields: [field1],
              placeholder: field1.tag || opt.placeholder,
            }}
            assets={field1Assets}
            onAddAsset={asset =>
              onAddAsset({
                ...asset,
                fieldIndex: 0,
                refId: buildPairFieldRefId(
                  field1,
                  0,
                  asset.type,
                  getLivePairFieldAssetCount(field1, 0) + 1
                ),
              })
            }
            onRemoveAsset={onRemoveAsset}
            isMini={isMini}
            emptyCardRotation={0}
            singleCardRotation={0}
          />
        ) : (
          <BaseUploaderNode
            fieldConfig={field1}
            value={field1Assets[0] ? [field1Assets[0].url] : []}
            existingDuration={field1Assets.reduce((sum, a) => sum + (a.duration || 0), 0)}
            allAssets={assets}
            onChange={(urls, files) => {
              const existingAsset = field1Assets[0];
              if (urls.length === 0 && existingAsset) onRemoveAsset(existingAsset.id);
              else if (urls.length > 0) {
                const file = files?.[0];
                const resolvedType = resolveAssetTypeForField(field1, file?.name || urls[0]);
                if (existingAsset) {
                  onUpdateAsset(existingAsset.id, {
                    fieldIndex: 0,
                    refId: buildPairFieldRefId(field1, 0, resolvedType, 1),
                    url: urls[0],
                    type: resolvedType,
                  });
                } else {
                  onAddAsset({
                    id: Math.random().toString(36).substring(7),
                    fieldIndex: 0,
                    refId: buildPairFieldRefId(field1, 0, resolvedType, 1),
                    url: urls[0],
                    type: resolvedType,
                    file: file || null,
                    status: 'done',
                    progress: 100,
                  });
                }
              }
            }}
            className={cn(
              'bg-slate-800 border-slate-700 text-slate-200 transition-[width,height,padding,font-size,transform] duration-200 ease-out',
              isMini ? 'w-[42px] h-[52px] text-[9px] p-[2px]' : 'w-[56px] h-[70px] text-[10px]'
            )}
            placeholder={isMini ? '' : field1.tag || opt.placeholder}
            isMini={isMini}
          />
        )}
      </motion.div>

      {canSwapPair && (
        <motion.button
          whileHover={{ scale: 1.1, rotate: 180 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleSwapValues}
          className="shrink-0 rounded-full border border-slate-700 bg-transparent hover:bg-slate-800 transition-[transform,background-color] duration-200 flex items-center justify-center w-[24px] h-[24px]"
        >
          <SwapIcon className="w-3.5 h-3.5 text-slate-400" />
        </motion.button>
      )}

      <motion.div
        initial={false}
        animate={{ rotate: 0 }}
        className="origin-bottom-left drop-shadow-sm flex-shrink-0"
      >
        {maxNum2 > 1 ? (
          <MultipleUploader
            opt={{
              ...opt,
              input_fields: [field2],
              placeholder: field2.tag || opt.placeholder,
            }}
            assets={field2Assets}
            onAddAsset={asset =>
              onAddAsset({
                ...asset,
                fieldIndex: 1,
                refId: buildPairFieldRefId(
                  field2,
                  1,
                  asset.type,
                  getLivePairFieldAssetCount(field2, 1) + 1
                ),
              })
            }
            onRemoveAsset={onRemoveAsset}
            isMini={isMini}
            emptyCardRotation={0}
            singleCardRotation={0}
          />
        ) : (
          <BaseUploaderNode
            fieldConfig={field2}
            value={field2Assets[0] ? [field2Assets[0].url] : []}
            existingDuration={field2Assets.reduce((sum, a) => sum + (a.duration || 0), 0)}
            allAssets={assets}
            onChange={(urls, files) => {
              const existingAsset = field2Assets[0];
              if (urls.length === 0 && existingAsset) onRemoveAsset(existingAsset.id);
              else if (urls.length > 0) {
                const file = files?.[0];
                const resolvedType = resolveAssetTypeForField(field2, file?.name || urls[0]);
                if (existingAsset) {
                  onUpdateAsset(existingAsset.id, {
                    fieldIndex: 1,
                    refId: buildPairFieldRefId(field2, 1, resolvedType, 1),
                    url: urls[0],
                    type: resolvedType,
                  });
                } else {
                  onAddAsset({
                    id: Math.random().toString(36).substring(7),
                    fieldIndex: 1,
                    refId: buildPairFieldRefId(field2, 1, resolvedType, 1),
                    url: urls[0],
                    type: resolvedType,
                    file: file || null,
                    status: 'done',
                    progress: 100,
                  });
                }
              }
            }}
            className={cn(
              'bg-slate-800 border-slate-700 text-slate-200 transition-[width,height,padding,font-size,transform] duration-200 ease-out',
              isMini ? 'w-[42px] h-[52px] text-[9px] p-[2px]' : 'w-[56px] h-[70px] text-[10px]'
            )}
            placeholder={isMini ? '' : field2.tag || opt.placeholder}
            isMini={isMini}
          />
        )}
      </motion.div>
    </div>
  );
};
