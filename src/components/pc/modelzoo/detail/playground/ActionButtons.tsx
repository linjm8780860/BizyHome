'use client';

import React from 'react';
import { RotateCcw, Info } from 'lucide-react';
import { CoinIcon } from '@/components/playground/components/CoinIcon';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import LoadingSpinner from '@/components/common/ui/LoadingSpinner';

interface ActionButtonsProps {
  isRunning: boolean;
  price: string;
  coinType: number;
  hasErrors: boolean;
  missingFields?: string[];
  billingUnit?: string;
  onRun: () => void;
  onReset: () => void;
  onViewPrice: () => void;
}

function PriceDisplay({
  price,
  coinType,
  billingUnit,
}: {
  price: string;
  coinType: number;
  billingUnit?: string;
}) {
  const isFree = coinType === 0 && (price === '0' || !price);
  const shouldShowPerUseUnit = billingUnit?.toLowerCase() === 'second';

  if (isFree) {
    return <span className="text-[15px] font-bold leading-none tabular-nums">运行</span>;
  }

  return (
    <div className="flex items-center gap-[4px]">
      <span className="text-[15px] font-bold leading-none">运行</span>
      {coinType === 3 ? (
        <TooltipProvider>
          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <div className="cursor-help">
                <CoinIcon type={coinType} size={14} />
              </div>
            </TooltipTrigger>
            <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50 max-w-[200px]">
              混合币：优先扣除银币，不足部分由金币对应抵扣。
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : (
        <CoinIcon type={coinType} size={14} />
      )}
      <span className="text-[15px] font-bold leading-none tabular-nums">
        {price}
        {shouldShowPerUseUnit && <span className="ml-[2px]">/秒</span>}
      </span>
    </div>
  );
}

export default function ActionButtons({
  isRunning,
  price,
  coinType,
  hasErrors,
  missingFields,
  billingUnit,
  onRun,
  onReset,
  onViewPrice,
}: ActionButtonsProps) {
  const displayPrice = price;
  const displayCoinType = coinType;
  const normalizedBillingUnit = billingUnit?.toLowerCase();

  return (
    <div className="flex items-center gap-[10px]">
      <button
        onClick={onReset}
        disabled={isRunning}
        className="flex items-center justify-center gap-[4px] h-[40px] px-[16px] rounded-full bg-slate-950 border border-[#8C8C8C]/50 text-slate-100 text-[16px] font-medium hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <RotateCcw className="w-[14px] h-[14px]" />
        重置
      </button>

      <TooltipProvider>
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <div className={`flex-1 flex ${isRunning || hasErrors ? 'cursor-not-allowed' : ''}`}>
              <button
                onClick={onRun}
                disabled={isRunning || hasErrors}
                className={`flex-1 flex items-center justify-center gap-[8px] h-[40px] rounded-full bg-[#6E29F6] text-slate-100 text-[16px] font-bold transition-colors ${
                  isRunning || hasErrors
                    ? 'opacity-50 pointer-events-none'
                    : 'hover:bg-[#6E29F6]/90'
                }`}
              >
                {isRunning ? (
                  <>
                    <LoadingSpinner size={16} />
                    运行中
                  </>
                ) : (
                  <>
                    <PriceDisplay
                      price={displayPrice}
                      coinType={displayCoinType}
                      billingUnit={normalizedBillingUnit}
                    />
                    {normalizedBillingUnit === 'mtoken' && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              role="button"
                              onClick={e => {
                                e.stopPropagation();
                                onViewPrice();
                              }}
                              className="flex items-center justify-center cursor-pointer"
                            >
                              <Info className="w-[14px] h-[14px] opacity-70 hover:opacity-100 transition-opacity" />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
                            查看价格
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </>
                )}
              </button>
            </div>
          </TooltipTrigger>
          {hasErrors && missingFields && missingFields.length > 0 && !isRunning && (
            <TooltipContent
              side="top"
              align="center"
              className="bg-slate-800 rounded-[8px] text-white border border-slate-700 shadow-xl px-[12px] py-[8px] text-[13px] z-50 max-w-[240px]"
            >
              <p className="font-medium text-slate-200 mb-[4px]">请完善以下表单项：</p>
              <ul className="list-disc pl-[16px] text-slate-400 space-y-[2px]">
                {missingFields.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </TooltipContent>
          )}
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
