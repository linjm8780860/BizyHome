import React from 'react';
import { WandSparkles } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { cn } from '@/lib/utils';
import { isComponentVisible } from '../../utils/materials';

export const PromptOptimizerWidget: React.FC = () => {
  const { schema, formData, setOptimizePrompt, uiState } = usePlaygroundStore();

  const activeLayoutId = uiState.activeLayoutId;
  const config = schema?.payloads?.find(
    (p: any) => p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
  )?.config?.advanced_config?.optimizer;
  if (!config?.enable) return null;

  const isEnabled = !!formData.optimize_prompt;

  return (
    <TooltipProvider>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => setOptimizePrompt(!isEnabled)}
            className={cn(
              'flex items-center justify-center w-[38px] h-[38px] rounded-xl border transition-all duration-200',
              isEnabled
                ? 'border-[#05888C] bg-[#072E35]/85 text-[#02F6F7]/75'
                : 'bg-[#1c222b] border-[#2a313d] hover:bg-[#252c38]'
            )}
          >
            <WandSparkles
              className={cn('size-4 transition-all', isEnabled ? 'opacity-100' : 'opacity-85')}
            />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="center"
          className="bg-slate-800 text-white dark:bg-slate-700 rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
        >
          优化提示词
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700" />
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
