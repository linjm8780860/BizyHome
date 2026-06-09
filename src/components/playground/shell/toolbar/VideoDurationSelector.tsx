'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Timer from '@/assets/images/playground/timer.svg';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { VideoDurationWidget } from '../../widgets/VideoDurationWidget';
import { isComponentVisible } from '../../utils/materials';

export const VideoDurationSelector: React.FC = () => {
  const { schema, formData, setVideoDuration, uiState } = usePlaygroundStore();
  const [isOpen, setIsOpen] = useState(false);

  const activeLayoutId = uiState.activeLayoutId;
  const videoDurationConfig = schema?.payloads?.find(
    (p: any) => p.component === 'video_duration' && isComponentVisible(p, activeLayoutId)
  )?.config;

  if (!videoDurationConfig || videoDurationConfig.forbidden_display) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 whitespace-nowrap"
              >
                <Image src={Timer} alt="" width={14} height={14} className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap text-xs">
                  {formData.video_duration?.duration || 5}s
                </span>
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none z-50"
          >
            视频时长
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent className="w-[80px] p-3 rounded-2xl shadow-xl border-white/10 bg-black text-white">
        <VideoDurationWidget
          schema={videoDurationConfig}
          value={formData.video_duration?.duration}
          onChange={dur => {
            setVideoDuration(dur);
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
