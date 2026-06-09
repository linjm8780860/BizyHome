'use client';

import React from 'react';
import { Proportions } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { SizeCustomizerWidget } from '../../widgets/SizeCustomizerWidget';
import { isComponentVisible } from '../../utils/materials';

export const SizeCustomizerSelector: React.FC = () => {
  const { schema, formData, setSizeCustomizer, uiState } = usePlaygroundStore();
  const activeLayoutId = uiState.activeLayoutId;

  const sizeCustomizerConfig = schema?.payloads?.find(
    (p: any) => p.component === 'size_customizer' && isComponentVisible(p, activeLayoutId)
  )?.config;

  if (!sizeCustomizerConfig || sizeCustomizerConfig.forbidden_display) return null;

  const sc = formData.size_customizer;

  return (
    <Popover>
      <TooltipProvider delayDuration={100}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 whitespace-nowrap"
              >
                <Proportions className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span>
                  {sc?.width ?? 'W'}×{sc?.height ?? 'H'}
                </span>
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="center"
            className="bg-slate-800 text-white dark:bg-slate-700 rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
          >
            自定义尺寸
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700" />
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent
        align="start"
        className="p-4 rounded-2xl shadow-xl w-auto bg-black border border-white/20 z-50"
        onOpenAutoFocus={e => e.preventDefault()}
      >
        <SizeCustomizerWidget
          schema={sizeCustomizerConfig}
          width={sc?.width}
          height={sc?.height}
          onChange={(w, h) => setSizeCustomizer(w, h)}
        />
      </PopoverContent>
    </Popover>
  );
};
