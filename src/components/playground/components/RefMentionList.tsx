import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { usePlaygroundStore } from '../store/playgroundStore';
import type { UploadedAsset } from '../types';
import { ImageIcon, Video as LucideVideoIcon, Mic as LucideMicIcon } from 'lucide-react';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';
import { getVideoSnapshotUrl } from '@/utils/utils';

/** 工具栏 @ 弹出的引用选择列表，复用与 MentionList 相同的 UI */
export const RefMentionList: React.FC<{ onSelect: (item: UploadedAsset) => void }> = ({
  onSelect,
}) => {
  const { assets } = usePlaygroundStore();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const doneAssets = assets.filter(a => a.status === 'done');

  if (doneAssets.length === 0) {
    return (
      <div className="bg-black/90 backdrop-blur-md border border-white/20 rounded-xl p-3 shadow-2xl text-xs text-slate-400 min-w-[160px]">
        无可用物料（请先上传）
      </div>
    );
  }

  return (
    <div className="bg-black/90 backdrop-blur-md border border-white/20 rounded-xl p-1.5 shadow-2xl overflow-hidden min-w-[180px]">
      <div className="flex flex-col gap-0.5 max-h-[240px] overflow-y-auto">
        {doneAssets.map((item, index) => {
          const isSelected = index === selectedIndex;
          const Icon =
            item.type === 'image'
              ? ImageIcon
              : item.type === 'video'
                ? LucideVideoIcon
                : LucideMicIcon;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              onMouseEnter={() => setSelectedIndex(index)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 w-full text-left group',
                isSelected
                  ? 'bg-purple-500/20 text-purple-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              )}
            >
              <div
                className={cn(
                  'w-8 h-8 rounded-md overflow-hidden bg-slate-800 flex items-center justify-center shrink-0 border',
                  isSelected ? 'border-purple-500/30' : 'border-white/10'
                )}
              >
                {item.url && (item.type === 'image' || item.type === 'video') ? (
                  <img
                    src={item.type === 'video' ? getVideoSnapshotUrl(item.url) : item.url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : item.type === 'audio' ? (
                  <img src={audioIcon.src} alt="audio" className="w-4 h-4 opacity-70" />
                ) : (
                  <Icon className="w-4 h-4 opacity-50" />
                )}
              </div>

              <div className="flex flex-col min-w-0">
                <span className="truncate">{item.refId}</span>
                <span
                  className={cn(
                    'text-[10px] opacity-60 uppercase tracking-wider',
                    isSelected ? 'text-purple-300' : 'text-slate-500'
                  )}
                >
                  {item.type}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
