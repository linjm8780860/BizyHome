import React, { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { UploadedAsset } from '../../types';
import { cn } from '@/lib/utils';
import { ImageIcon, VideoIcon, MicIcon } from 'lucide-react';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';
import { getVideoSnapshotUrl } from '@/utils/utils';

export interface MentionListProps {
  items: UploadedAsset[];
  command: (props: any) => void;
}

export interface MentionListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

export const MentionList = forwardRef<MentionListRef, MentionListProps>((props, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = (index: number) => {
    const item = props.items[index];
    if (item) {
      props.command({ id: item.id, label: item.refId });
    }
  };

  const upHandler = () => {
    setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length);
  };

  const downHandler = () => {
    setSelectedIndex((selectedIndex + 1) % props.items.length);
  };

  const enterHandler = () => {
    selectItem(selectedIndex);
  };

  useEffect(() => setSelectedIndex(0), [props.items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === 'ArrowUp') {
        upHandler();
        return true;
      }

      if (event.key === 'ArrowDown') {
        downHandler();
        return true;
      }

      if (event.key === 'Enter') {
        enterHandler();
        return true;
      }

      return false;
    },
  }));

  if (props.items.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-2 shadow-xl text-xs text-slate-500">
        无可用物料 (请先上传完成)
      </div>
    );
  }

  return (
    <div className="bg-white/80 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-1.5 shadow-2xl overflow-hidden min-w-[160px]">
      <div className="flex flex-col gap-0.5 max-h-[240px] overflow-y-auto scrollbar-custom">
        {props.items.map((item, index) => {
          const isSelected = index === selectedIndex;
          const Icon =
            item.type === 'image' ? ImageIcon : item.type === 'video' ? VideoIcon : MicIcon;

          return (
            <button
              key={item.id}
              onMouseDown={event => {
                event.preventDefault();
                event.stopPropagation();
              }}
              onClick={() => selectItem(index)}
              onMouseEnter={() => setSelectedIndex(index)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 w-full text-left group',
                isSelected
                  ? 'bg-blue-500 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              )}
            >
              <div
                className={cn(
                  'w-8 h-8 rounded-md overflow-hidden bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 border border-slate-200/20',
                  isSelected ? 'border-white/20' : ''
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
                    isSelected ? 'text-white' : 'text-slate-400'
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
});

MentionList.displayName = 'MentionList';
