'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ImageIcon, ChevronDown } from 'lucide-react';
import VideoIcon from '@/assets/images/playground/video.svg';
import VideoHoverIcon from '@/assets/images/playground/video-hover.svg';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export const TypeSelector: React.FC = () => {
  const { taskType, setTaskType } = usePlaygroundStore();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-purple-400 whitespace-nowrap">
          {taskType === 'video' ? (
            <Image
              src={VideoHoverIcon}
              alt=""
              width={14}
              height={14}
              className="h-3.5 w-3.5 shrink-0"
            />
          ) : (
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
          )}
          {taskType === 'video' ? '视频生成' : '图片生成'}
          <ChevronDown className="w-4 h-4 opacity-50 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-36 p-1.5 rounded-xl bg-black border border-white/20 shadow-2xl"
        sideOffset={8}
      >
        <button
          onClick={() => {
            setTaskType('image');
            setIsOpen(false);
          }}
          className={cn(
            'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors',
            taskType === 'image'
              ? 'bg-purple-500/20 text-purple-400 font-medium'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          )}
        >
          <ImageIcon className="w-3.5 h-3.5" /> 图片生成
        </button>
        <button
          onClick={() => {
            setTaskType('video');
            setIsOpen(false);
          }}
          className={cn(
            'group w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors',
            taskType === 'video'
              ? 'bg-purple-500/20 text-purple-400 font-medium'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          )}
        >
          <span className="relative inline-block h-3.5 w-3.5 shrink-0">
            <Image
              src={VideoIcon}
              alt=""
              width={14}
              height={14}
              className={cn(
                'absolute inset-0 transition-opacity',
                taskType === 'video' ? 'opacity-0' : 'opacity-100 group-hover:opacity-0'
              )}
            />
            <Image
              src={VideoHoverIcon}
              alt=""
              width={14}
              height={14}
              className={cn(
                'absolute inset-0 transition-opacity',
                taskType === 'video' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              )}
            />
          </span>
          视频生成
        </button>
      </PopoverContent>
    </Popover>
  );
};
