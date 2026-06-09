'use client';

import React from 'react';
import { Smartphone, FileCode, Box, Eye, EyeOff, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getResourceTagStyle } from '@/utils/enums';
import VTooltip from '@/components/pc/models/vTooltip';
import { getVideoSnapshotUrl } from '@/utils/utils';
import { isVideoFile } from '@/utils/fileTypes';

//资源卡片
interface ResourceCardProps {
  type: 'webapp' | 'workflow' | 'model';
  name: string;
  id: number | string;
  cover_url?: string;
  base_model?: string;
  usable?: boolean;
  version?: string;
  categoryType?: string; // e.g. Checkpoint, LoRA
  onClick?: () => void;
}

export default function ResourceCard({
  type,
  name,
  cover_url,
  base_model,
  usable,
  version,
  categoryType,
  onClick,
}: ResourceCardProps) {
  const isVideo = React.useMemo(() => {
    if (!cover_url) return false;
    const ext = cover_url.split('?')[0].split('.').pop();
    return !!ext && isVideoFile('.' + ext);
  }, [cover_url]);

  const displayUrl = isVideo && cover_url ? getVideoSnapshotUrl(cover_url) : cover_url;
  const Icon = type === 'webapp' ? Smartphone : type === 'workflow' ? FileCode : Box;
  const tagStyle = getResourceTagStyle(categoryType);

  return (
    <div
      onClick={usable === false ? undefined : onClick}
      className={cn(
        'group relative bg-[#0f172a] border border-[#334155] p-3 rounded-xl flex items-center justify-between transition-all',
        usable === false
          ? 'opacity-50 cursor-not-allowed'
          : 'hover:bg-[#1e293b] hover:border-[#475569] cursor-pointer'
      )}
    >
      <div className="flex gap-4 items-center min-w-0 flex-1">
        <div className="w-14 h-14 rounded-lg bg-white/5 flex-shrink-0 overflow-hidden relative border border-white/5">
          {displayUrl ? (
            <>
              <img src={displayUrl} alt={name} className="object-cover w-full h-full" />
              {isVideo && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                  <Play className="w-4 h-4 text-white fill-white opacity-80" />
                </div>
              )}
            </>
          ) : (
            <Icon className="w-6 h-6 text-white/20 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          )}
        </div>
        <div className="flex flex-col justify-center min-w-0">
          <VTooltip content={name || '未命名'}>
            <h4 className="text-sm font-medium text-white truncate mb-1">{name || '未命名'}</h4>
          </VTooltip>
          <div className="flex items-center gap-2">
            {version && (
              <VTooltip content={version}>
                <span className="text-[10px] bg-[#7c3aed] text-white px-1.5 py-0.5 rounded-sm font-medium max-w-[120px] truncate block">
                  {version}
                </span>
              </VTooltip>
            )}
            {base_model && (
              <VTooltip content={base_model}>
                <span className="text-[10px] bg-[#334155] text-white/70 px-1.5 py-0.5 rounded-sm font-medium max-w-[120px] truncate block">
                  {base_model}
                </span>
              </VTooltip>
            )}
            {usable !== undefined && (
              <VTooltip content={usable ? '您可使用' : '用户私有'}>
                <div className="flex items-center">
                  {usable ? (
                    <Eye className="w-3.5 h-3.5 text-white/40" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-white/10" />
                  )}
                </div>
              </VTooltip>
            )}
          </div>
        </div>
      </div>
      {categoryType && (
        <div
          className="text-[10px] px-2.5 py-0.5 rounded-full font-medium flex-shrink-0 ml-2 text-white"
          style={tagStyle}
        >
          {categoryType}
        </div>
      )}
    </div>
  );
}
