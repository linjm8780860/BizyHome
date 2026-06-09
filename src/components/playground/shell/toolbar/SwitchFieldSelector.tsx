'use client';

import React from 'react';
import { Globe2 } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { SwitchWidget } from '../../widgets/SwitchWidget';
import {
  PLAYGROUND_SWITCH_FIELDS,
  PLAYGROUND_SWITCH_META,
  type PlaygroundSwitchFieldKey,
} from '../../constants';
import { isComponentVisible } from '../../utils/materials';

export const SwitchFieldSelectors: React.FC = () => {
  const { schema, formData, setSwitchField, uiState } = usePlaygroundStore();

  if (!schema) return null;

  const activeLayoutId = uiState.activeLayoutId;

  return (
    <>
      {schema.payloads
        ?.filter(
          (p: any) =>
            PLAYGROUND_SWITCH_FIELDS.includes(p.component) && isComponentVisible(p, activeLayoutId)
        )
        .map((p: any) => {
          const switchConfig = p.config;
          const switchKey = p.component as PlaygroundSwitchFieldKey;
          if (!switchConfig || switchConfig.forbidden_display) return null;

          const currentValue = !!(
            (formData[switchKey] as any)?.value ?? switchConfig.default_value
          );
          const switchMeta = PLAYGROUND_SWITCH_META[switchKey];

          return (
            <TooltipProvider delayDuration={100} key={switchKey}>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <SwitchWidget
                      schema={switchConfig}
                      value={currentValue}
                      widgetId={switchKey}
                      icon={<Globe2 className="h-4 w-4" />}
                      iconOnly={true}
                      onChange={val => setSwitchField(switchKey, val)}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  align="center"
                  className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
                >
                  {switchConfig.tooltip || switchMeta.tooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}
    </>
  );
};
