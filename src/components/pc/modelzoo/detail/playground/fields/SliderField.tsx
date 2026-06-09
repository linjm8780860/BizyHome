'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { RotateCcw, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { FieldProps } from './types';

export default function SliderField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_options, field_tooltip, required, field_value } = param;
  const min = field_options?.min ?? 0;
  const max = field_options?.max ?? 100;
  const step = field_options?.step ?? 1;
  const defaultValue =
    field_value === undefined || field_value === null || field_value === '' ? min : field_value;

  // 根据步长推断小数精度
  const precision =
    field_options?.precision ??
    (() => {
      if (step >= 1) return 0;
      const decimals = step.toString().split('.')[1]?.length ?? 0;
      return decimals;
    })();

  const formatValue = useCallback(
    (val: number): string => {
      if (precision === 0) return Math.round(val).toString();
      return val.toFixed(precision);
    },
    [precision]
  );

  const clampValue = useCallback(
    (val: number): number => {
      return Math.max(min, Math.min(max, val));
    },
    [min, max]
  );

  const parseValue = useCallback(
    (val: any): number => {
      if (val === undefined || val === null || val === '') return min;
      const parsed = typeof val === 'string' ? parseFloat(val) : Number(val);
      return isNaN(parsed) ? min : parsed;
    },
    [min]
  );

  const currentValue = clampValue(parseValue(value ?? defaultValue));
  const [displayValue, setDisplayValue] = useState(formatValue(currentValue));

  useEffect(() => {
    setDisplayValue(formatValue(clampValue(parseValue(value))));
  }, [value, clampValue, formatValue, parseValue]);

  const commitChange = useCallback(
    (newVal: number) => {
      const clamped = clampValue(newVal);
      onChange(variable_name, clamped);
      if (required && isNaN(newVal)) {
        onError(variable_name, '此字段为必填');
      } else {
        onError(variable_name, '');
      }
    },
    [variable_name, required, onChange, onError, clampValue]
  );

  const handleSliderChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newVal = parseFloat(e.target.value);
      const snapped = Math.round(newVal / step) * step;
      const clamped = clampValue(snapped);
      setDisplayValue(formatValue(clamped));
      commitChange(clamped);
    },
    [step, commitChange, clampValue, formatValue]
  );

  const handleReset = useCallback(() => {
    const val = parseValue(defaultValue);
    const clamped = clampValue(val);
    setDisplayValue(formatValue(clamped));
    onChange(variable_name, clamped);
    onError(variable_name, '');
  }, [variable_name, defaultValue, onChange, onError, clampValue, formatValue, parseValue]);

  return (
    <div className="bg-slate-900 rounded-[8px] p-[8px] flex flex-col gap-[4px]">
      <div className="flex items-center justify-between px-[4px] h-[24px]">
        <div className="flex items-center">
          <label className="text-[14px] font-semibold text-slate-100">
            {field_label}
            {required && <span className="text-[#FF4D4F]">*</span>}
          </label>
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
          <span className="text-[13px] text-slate-300 font-medium ml-2">{displayValue}</span>
        </div>
        <TooltipProvider>
          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <button
                onClick={handleReset}
                className="flex items-center justify-center w-[20px] h-[20px] rounded-[4px] text-slate-500 hover:text-slate-200 transition-colors"
              >
                <RotateCcw className="w-[12px] h-[12px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
              恢复默认值
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="flex items-center gap-[8px] px-[4px]">
        <span className="text-[12px] font-medium text-slate-400 shrink-0">{min}</span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={currentValue}
          onChange={handleSliderChange}
          className="flex-1 h-[6px] appearance-none bg-slate-700 rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[16px] [&::-webkit-slider-thumb]:h-[16px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white cursor-pointer"
        />
        <span className="text-[12px] font-medium text-slate-400 shrink-0">{max}</span>
      </div>

      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
