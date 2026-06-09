import React from 'react';
import { InputMaterialsOption, UploadedAsset, InputField } from '../../../types';
import { BaseUploaderNode } from '../BaseUploaderNode';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export interface SingleLayoutProps {
  opt: InputMaterialsOption;
  assets: UploadedAsset[];
  onAddAsset: (asset: UploadedAsset) => void;
  onRemoveAsset: (id: string) => void;
  onUpdateAsset: (id: string, updates: Partial<UploadedAsset>) => void;
  resolveAssetTypeForField: (field: InputField, source: string) => UploadedAsset['type'];
  isMini?: boolean;
}

export const SingleLayout: React.FC<SingleLayoutProps> = ({
  opt,
  assets,
  onAddAsset,
  onRemoveAsset,
  onUpdateAsset,
  resolveAssetTypeForField,
  isMini,
}) => {
  const field = opt.input_fields[0];

  return (
    <div
      className={cn(
        'flex items-center px-2 ml-1',
        isMini ? 'min-w-[46px] h-[52px]' : 'min-w-[64px] h-[99px]'
      )}
    >
      <motion.div
        layout
        initial={{ rotate: -6 }}
        animate={{ rotate: -6 }}
        className="origin-bottom-right drop-shadow-sm flex-shrink-0"
      >
        <BaseUploaderNode
          fieldConfig={field}
          value={assets.slice(0, 1).map(a => a.url)}
          existingDuration={assets.reduce((sum, a) => sum + (a.duration || 0), 0)}
          allAssets={assets}
          onChange={(urls, files) => {
            if (urls.length === 0 && assets[0]) onRemoveAsset(assets[0].id);
            else {
              urls.forEach((url, i) => {
                if (!assets.find(a => a.url === url)) {
                  const file = files?.[i];
                  const resolvedType = resolveAssetTypeForField(field, file?.name || url);
                  if (assets[0]) {
                    onUpdateAsset(assets[0].id, {
                      url,
                      type: resolvedType,
                    });
                  } else {
                    onAddAsset({
                      id: Math.random().toString(36).substring(7),
                      refId:
                        resolvedType === 'video'
                          ? '视频1'
                          : resolvedType === 'audio'
                            ? '音频1'
                            : '图片1',
                      url,
                      type: resolvedType,
                      file: file || null,
                      status: 'done',
                      progress: 100,
                    });
                  }
                }
              });
            }
          }}
          className={cn(
            'bg-slate-800 border-slate-700 text-slate-200 shadow-md',
            isMini ? 'w-[42px] h-[52px] text-[9px] p-[2px]' : 'w-[56px] h-[70px] text-[10px]'
          )}
          placeholder={isMini ? '' : opt.placeholder}
          isMini={isMini}
        />
      </motion.div>
    </div>
  );
};
