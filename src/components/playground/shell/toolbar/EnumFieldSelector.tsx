'use client';

import React, { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { EnumWidget } from '../../widgets/EnumWidget';
import {
  PLAYGROUND_ENUM_FIELDS,
  PLAYGROUND_ENUM_META,
  type PlaygroundEnumFieldKey,
} from '../../constants';
import { isComponentVisible } from '../../utils/materials';

export const EnumFieldSelectors: React.FC = () => {
  const { schema, formData, setEnumField, uiState } = usePlaygroundStore();
  const [openEnums, setOpenEnums] = useState<Record<string, boolean>>({});

  if (!schema) return null;

  const activeLayoutId = uiState.activeLayoutId;

  return (
    <>
      {schema.payloads
        ?.filter(
          (p: any) =>
            PLAYGROUND_ENUM_FIELDS.includes(p.component) && isComponentVisible(p, activeLayoutId)
        )
        .map((p: any) => {
          const enumConfig = p.config;
          const enumKey = p.component as PlaygroundEnumFieldKey;
          if (!enumConfig || enumConfig.forbidden_display) return null;

          const currentVal = (formData[enumKey] as any) ?? enumConfig.default_value;
          const isOpen = !!openEnums[enumKey];
          const enumMeta = PLAYGROUND_ENUM_META[enumKey];

          // aspect_ratio 按比例值从宽到窄排序
          const sortedEnumConfig =
            enumKey === 'aspect_ratio'
              ? {
                  ...enumConfig,
                  options: [...enumConfig.options].sort(
                    (a: string | number, b: string | number) => {
                      const parseR = (v: string | number): number => {
                        const s = String(v);
                        if (s.includes(':')) {
                          const [w, h] = s.split(':').map(Number);
                          return w > 0 && h > 0 ? w / h : 0;
                        }
                        return Number(s) || 0;
                      };
                      return parseR(b) - parseR(a);
                    }
                  ),
                }
              : enumConfig;

          return (
            <Popover
              key={enumKey}
              open={isOpen}
              onOpenChange={(v: any) => setOpenEnums(prev => ({ ...prev, [enumKey]: v }))}
            >
              <TooltipProvider delayDuration={100}>
                <Tooltip delayDuration={100}>
                  <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
                      >
                        <Settings2 className="w-4 h-4 text-slate-500" />{' '}
                        <span>{enumMeta.label}:</span>{' '}
                        <span>{String(currentVal?.value || currentVal)}</span>
                      </button>
                    </PopoverTrigger>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    align="center"
                    className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
                  >
                    {enumMeta.tooltip}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <PopoverContent className="w-auto p-4 rounded-2xl shadow-xl bg-black border-white/20 z-50">
                <EnumWidget
                  schema={sortedEnumConfig}
                  value={currentVal as any}
                  widgetId={enumKey}
                  title={enumMeta.label}
                  onChange={val => {
                    setEnumField(enumKey, val);
                    setOpenEnums(prev => ({ ...prev, [enumKey]: false }));
                  }}
                />
              </PopoverContent>
            </Popover>
          );
        })}
    </>
  );
};
