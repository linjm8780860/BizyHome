'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { FieldProps } from './types';

function generateSeed(max: number): number {
  return Math.floor(Math.random() * max) + 1;
}

export default function SeedField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_tooltip, field_value, field_options } = param;
  const min = field_options?.min ?? 1;
  const max = field_options?.max ?? 2147483647;
  const step = field_options?.step ?? 1;
  const defaultValue = field_value ?? -1;

  const clampValue = (val: number): number => {
    return Math.max(min, Math.min(max, val));
  };

  const parseValue = (val: any): number => {
    if (val === undefined || val === null || val === '') return -1;
    const parsed = typeof val === 'string' ? parseInt(val, 10) : Number(val);
    return isNaN(parsed) ? -1 : parsed;
  };

  const currentValue = parseValue(value ?? defaultValue);
  const [inputValue, setInputValue] = useState(String(currentValue));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(String(parseValue(value)));
  }, [value]);

  const commitChange = useCallback(
    (newVal: number) => {
      onChange(variable_name, newVal);
      onError(variable_name, '');
    },
    [variable_name, onChange, onError]
  );

  const incrementValue = useCallback(
    (amount: number) => {
      const newVal = currentValue + amount;
      setInputValue(String(newVal));
      commitChange(newVal);
    },
    [currentValue, commitChange]
  );

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, []);

  const handleInputBlur = useCallback(() => {
    let parsed = parseInt(inputValue, 10);
    if (isNaN(parsed)) parsed = -1;
    if (parsed !== -1) {
      parsed = clampValue(parsed);
    }
    setInputValue(String(parsed));
    commitChange(parsed);
  }, [inputValue, commitChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        handleInputBlur();
        e.currentTarget.blur();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        incrementValue(step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        incrementValue(-step);
      }
    },
    [handleInputBlur, incrementValue, step]
  );

  const handleRandomize = useCallback(() => {
    const seed = generateSeed(max);
    setInputValue(String(seed));
    commitChange(seed);
  }, [max, commitChange]);

  return (
    <div className="bg-slate-900 rounded-[8px] p-[8px] flex flex-col gap-[4px]">
      <div className="flex items-center px-[4px] h-[24px]">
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
      <div className="flex items-center gap-[4px] px-[4px]">
        <div className="flex-1 relative flex items-center bg-slate-950 border border-slate-700 rounded h-[32px]">
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none text-slate-200 text-[15px] px-[8px] py-[4px] focus:outline-none min-w-0"
            value={inputValue}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
            placeholder="-1 为随机"
          />
          <div className="flex flex-col border-l border-slate-700 h-full">
            <button
              className="flex-1 px-1 hover:bg-slate-700 text-slate-400 hover:text-white focus:outline-none rounded-tr"
              onClick={() => incrementValue(step)}
            >
              <ChevronUp size={12} />
            </button>
            <div className="w-full h-px bg-slate-700" />
            <button
              className="flex-1 px-1 hover:bg-slate-700 text-slate-400 hover:text-white focus:outline-none rounded-br"
              onClick={() => incrementValue(-step)}
            >
              <ChevronDown size={12} />
            </button>
          </div>
        </div>
        <TooltipProvider>
          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <button
                onClick={handleRandomize}
                className="flex items-center justify-center flex-shrink-0 w-[32px] h-[32px] rounded bg-slate-950 border border-slate-700 text-slate-400 hover:text-slate-100 hover:border-slate-500 transition-colors"
              >
                <RefreshCw className="w-[14px] h-[14px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
              自动随机
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
