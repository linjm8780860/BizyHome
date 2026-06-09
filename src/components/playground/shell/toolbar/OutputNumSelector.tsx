'use client';

import React, { useState } from 'react';
import { Copy } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { OutputNumWidget } from '../../widgets/OutputNumWidget';
import { isComponentVisible } from '../../utils/materials';

export const OutputNumSelector: React.FC = () => {
  const { schema, formData, setOutputNum, uiState } = usePlaygroundStore();
  const [isOpen, setIsOpen] = useState(false);

  const activeLayoutId = uiState.activeLayoutId;
  const outputNumConfig = schema?.payloads?.find(
    (p: any) => p.component === 'output_num' && isComponentVisible(p, activeLayoutId)
  )?.config;

  if (!outputNumConfig || outputNumConfig.forbidden_display) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent border border-slate-700 hover:bg-slate-800 transition-colors text-[13px] font-medium text-slate-200 whitespace-nowrap shrink-0"
              >
                <Copy className="w-4 h-4 shrink-0" />
                <span>{formData.num ?? outputNumConfig.default_value ?? 1}张</span>
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="center"
            className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
          >
            每次生成的图片张数
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent className="w-auto p-4 rounded-2xl shadow-xl border-white/10">
        <OutputNumWidget
          schema={outputNumConfig}
          value={formData.num}
          onChange={val => {
            setOutputNum(val);
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
