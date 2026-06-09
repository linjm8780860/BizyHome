'use client';

import React, { useState } from 'react';
import { AtSign } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { insertMentionFromOutside } from '../../widgets/prompter/editorBridge';
import { RefMentionList } from '../../components/RefMentionList';
import { isComponentVisible } from '../../utils/materials';

export const RefSelector: React.FC = () => {
  const { schema, uiState } = usePlaygroundStore();
  const [isOpen, setIsOpen] = useState(false);

  const activeLayoutId = uiState.activeLayoutId;
  const prompterConfig = schema?.payloads?.find(
    (p: any) => p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
  )?.config;
  const isSupported = !!prompterConfig?.advanced_config?.reference_selector?.enable;

  if (!isSupported) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider delayDuration={100}>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <span className="inline-flex">
                <button
                  type="button"
                  className="group relative flex items-center justify-center w-[38px] h-[38px] rounded-xl bg-black border border-white/20 hover:bg-slate-800 transition-all text-slate-400"
                >
                  <AtSign className="w-4 h-4" />
                </button>
              </span>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="center"
            className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
          >
            引用参考
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent className="p-0 rounded-xl shadow-2xl bg-transparent border-none w-auto z-50">
        <RefMentionList
          onSelect={item => {
            insertMentionFromOutside(item.id, item.refId);
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
