'use client';

import React, { useState } from 'react';
import { Monitor, ChevronDown } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export const LayoutSelector: React.FC = () => {
  const { schema, uiState, setActiveLayoutId } = usePlaygroundStore();
  const [isOpen, setIsOpen] = useState(false);

  const activeLayoutId = uiState.activeLayoutId;
  const inputMaterialsConfig = schema?.payloads?.find(
    (p: any) => p.component === 'input_materials'
  )?.config;
  const materials = inputMaterialsConfig?.supported_materials || [];

  if (materials.length <= 1) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 px-4 h-[38px] rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 whitespace-nowrap">
          <Monitor className="w-3.5 h-3.5 shrink-0 text-slate-500" />
          <span className="leading-none truncate text-xs">
            {materials.find((m: any) => m.widget_id === activeLayoutId)?.label || '布局'}
          </span>
          <ChevronDown className="w-4 h-4 opacity-50 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-36 p-1.5 rounded-xl bg-black border border-white/20 shadow-2xl">
        <div className="flex flex-col gap-1.5">
          {materials.map((m: any) => (
            <button
              key={m.widget_id}
              onClick={() => {
                setActiveLayoutId(m.widget_id);
                setIsOpen(false);
              }}
              className={cn(
                'w-full text-left px-3 py-2 rounded-lg text-xs transition-colors',
                activeLayoutId === m.widget_id
                  ? 'bg-purple-500/20 text-purple-400 font-medium'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};
