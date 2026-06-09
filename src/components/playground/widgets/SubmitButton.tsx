import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { usePlaygroundStore } from '../store';
import { usePlaygroundValidation } from '../hooks/useWidgetBase';
import { playgroundService } from '@/services/playgroundService';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Loader2, Play } from 'lucide-react';
import { CoinIcon } from '../components/CoinIcon';

export const SubmitButton: React.FC = () => {
  const { formData, getSubmitPayload, schema, assets, uiState } = usePlaygroundStore();
  const { validateAll } = usePlaygroundValidation();
  const isSubmitting = uiState.isSubmitting;

  const allValidResult = validateAll();
  const isEnabled = allValidResult.valid;
  const invalidMessage = allValidResult.message;

  const [price, setPrice] = useState<{ result: string; coin_type: number } | null>(null);
  // const [loadingPrice, setLoadingPrice] = useState(false);

  // 计算仅用于判定价格是否该重新获取的 payload 字符串
  const payloadStrForFetch = React.useMemo(() => {
    let p: any = {};
    try {
      p = getSubmitPayload();
    } catch (e) {
      console.error(e);
    }
    const pForPrice = { ...p };
    if (pForPrice.prompter) {
      pForPrice.prompter = { ...pForPrice.prompter };
      const textOnly = (pForPrice.prompter.prompt || '').replace(/<[^>]*>?/gm, '').trim();
      pForPrice.prompter.hasContent = textOnly.length > 0;
      delete pForPrice.prompter.prompt;
    }
    return JSON.stringify(pForPrice);
  }, [formData, schema, assets, getSubmitPayload]);

  useEffect(() => {
    let isMounted = true;
    // setLoadingPrice(true);

    let actualPayload: any = {};
    try {
      actualPayload = getSubmitPayload();
    } catch (e) {
      console.error(e);
    }

    playgroundService
      .getIndicativePrice(actualPayload)
      .then(res => {
        if (isMounted) {
          setPrice(res);
          // setLoadingPrice(false);
        }
      })
      .catch(err => {
        console.error('Failed to get indicative price', err);
        if (isMounted) {
          // setLoadingPrice(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [payloadStrForFetch, getSubmitPayload]);

  const handleSubmit = async () => {
    if (!isEnabled || isSubmitting) return;

    try {
      await usePlaygroundStore.getState().triggerSubmit();
    } catch (err: any) {
      console.error('Failed to submit task', err);
    }
  };

  const buttonContent = (
    <motion.button
      whileHover={isEnabled ? { scale: 1.02 } : {}}
      whileTap={isEnabled ? { scale: 0.98 } : {}}
      onClick={handleSubmit}
      disabled={!isEnabled}
      className={cn(
        'w-[104px] h-8 rounded-lg transition-all shadow-lg font-medium text-[13px] whitespace-nowrap shrink-0 flex items-center justify-center',
        isEnabled
          ? 'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white cursor-pointer'
          : 'bg-slate-700/50 text-slate-400 cursor-not-allowed border border-white/5'
      )}
    >
      {isSubmitting ? (
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          {/* <span>正在发送...</span> */}
        </div>
      ) : price ? (
        <div className="flex items-center gap-1.5">
          {price.coin_type === 3 ? (
            <TooltipProvider>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <div className="cursor-help">
                    <CoinIcon type={price.coin_type} />
                  </div>
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50 max-w-[200px]">
                  混合币：优先扣除银币，不足部分由金币对应抵扣。
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <CoinIcon type={price.coin_type} />
          )}
          <span className="text-[15px] font-bold leading-none tabular-nums">
            {price.coin_type === 0 && (price.result === '0' || !price.result)
              ? '免费'
              : price.result}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>生成</span>
        </div>
      )}
    </motion.button>
  );

  if (!isEnabled && invalidMessage) {
    return (
      <TooltipProvider>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <div className="cursor-not-allowed shrink-0">{buttonContent}</div>
          </TooltipTrigger>
          <TooltipContent className="bg-slate-800 dark:bg-slate-700 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
            {invalidMessage}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return buttonContent;
};
