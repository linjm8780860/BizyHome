import React from 'react';
import { InputMaterialsOption, UploadedAsset } from '../../../types';
import { MultipleUploader } from '../MultipleUploader';
import { cn } from '@/lib/utils';

export interface MultipleLayoutProps {
  opt: InputMaterialsOption;
  assets: UploadedAsset[];
  onAddAsset: (asset: UploadedAsset) => void;
  onRemoveAsset: (id: string) => void;
  isMini?: boolean;
}

export const MultipleLayout: React.FC<MultipleLayoutProps> = ({
  opt,
  assets,
  onAddAsset,
  onRemoveAsset,
  isMini,
}) => {
  return (
    <div
      className={cn(
        'flex items-center px-2',
        isMini ? 'min-w-[46px] h-[52px]' : 'min-w-[64px] h-[99px]'
      )}
    >
      <MultipleUploader
        key={assets.length > 0 ? 'active' : 'empty'}
        opt={opt}
        assets={assets}
        onAddAsset={onAddAsset}
        onRemoveAsset={onRemoveAsset}
        isMini={isMini}
      />
    </div>
  );
};
