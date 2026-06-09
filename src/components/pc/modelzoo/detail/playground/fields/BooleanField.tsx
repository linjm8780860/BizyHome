'use client';

import React, { useCallback } from 'react';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { FieldProps } from './types';

export default function BooleanField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_tooltip } = param;
  const checked = !!value;

  const handleToggle = useCallback(() => {
    onChange(variable_name, !checked);
    onError(variable_name, '');
  }, [variable_name, checked, onChange, onError]);

  return (
    <div className="bg-slate-900 rounded-[8px] p-[8px] flex items-center justify-between">
      <div className="flex items-center">
        <label className="text-[14px] font-semibold text-slate-100">{field_label}</label>
        {field_tooltip && (
          <TooltipProvider>
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <Info className="w-[14px] h-[14px] text-slate-400 ml-1 cursor-help" />
              </TooltipTrigger>
              <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
                {field_tooltip}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {param.billing_dim && <BillingDimIcon />}
      </div>
      <button
        onClick={handleToggle}
        className={`relative w-[36px] h-[20px] rounded-full transition-colors ${
          checked ? 'bg-purple-600' : 'bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-[2px] w-[16px] h-[16px] rounded-full bg-white transition-transform ${
            checked ? 'left-[18px]' : 'left-[2px]'
          }`}
        />
      </button>
      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
