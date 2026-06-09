'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { FieldProps } from './types';

function isEmptyValue(val: any): boolean {
  return val === undefined || val === null || val === '';
}

export default function NumberField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_options, field_tooltip, required, field_value } = param;
  const min = field_options?.min;
  const max = field_options?.max;
  const step = field_options?.step ?? 1;
  const hasDefaultValue = field_value !== undefined && field_value !== null && field_value !== '';
  const defaultValue = hasDefaultValue ? field_value : required ? (min ?? 0) : '';

  const hasMin = min !== undefined;
  const hasMax = max !== undefined;

  // 根据步长推断小数精度
  const precision =
    field_options?.precision ??
    (() => {
      if (step >= 1) return 0;
      const decimals = step.toString().split('.')[1]?.length ?? 0;
      return decimals;
    })();

  const parseValue = useCallback(
    (val: any): number => {
      if (isEmptyValue(val)) return min ?? 0;
      const parsed = typeof val === 'string' ? parseFloat(val) : Number(val);
      return isNaN(parsed) ? (min ?? 0) : parsed;
    },
    [min]
  );

  const formatValue = useCallback(
    (val: number): string => {
      if (precision === 0) return Math.round(val).toString();
      return val.toFixed(precision);
    },
    [precision]
  );

  const clampValue = useCallback(
    (val: number): number => {
      let result = val;
      if (hasMin) result = Math.max(min!, result);
      if (hasMax) result = Math.min(max!, result);
      return result;
    },
    [hasMin, hasMax, min, max]
  );

  const displaySource = !isEmptyValue(value) ? value : defaultValue;
  const hasDisplayValue = !isEmptyValue(displaySource);
  const currentValue = hasDisplayValue ? clampValue(parseValue(displaySource)) : (min ?? 0);
  const [inputValue, setInputValue] = useState(() =>
    hasDisplayValue ? formatValue(currentValue) : ''
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEmptyValue(value)) {
      setInputValue(isEmptyValue(defaultValue) ? '' : formatValue(parseValue(defaultValue)));
      return;
    }
    setInputValue(formatValue(parseValue(value)));
  }, [value, defaultValue, parseValue, formatValue]);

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

  const incrementValue = useCallback(
    (amount: number) => {
      const newVal = clampValue(currentValue + amount);
      setInputValue(formatValue(newVal));
      commitChange(newVal);
    },
    [currentValue, commitChange, clampValue, formatValue]
  );

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, []);

  const handleInputBlur = useCallback(() => {
    if (inputValue.trim() === '') {
      if (!isEmptyValue(defaultValue)) {
        const val = parseValue(defaultValue);
        const clamped = clampValue(val);
        setInputValue(formatValue(clamped));
        commitChange(clamped);
        return;
      }
      setInputValue('');
      onChange(variable_name, '');
      onError(variable_name, required ? '此字段为必填' : '');
      return;
    }
    let parsed = parseFloat(inputValue);
    if (isNaN(parsed)) parsed = min ?? 0;
    const clamped = clampValue(parsed);
    setInputValue(formatValue(clamped));
    commitChange(clamped);
  }, [
    inputValue,
    defaultValue,
    variable_name,
    required,
    min,
    onChange,
    onError,
    parseValue,
    commitChange,
    clampValue,
    formatValue,
  ]);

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

  const handleReset = useCallback(() => {
    if (isEmptyValue(defaultValue)) {
      setInputValue('');
      onChange(variable_name, '');
      onError(variable_name, '');
      return;
    }
    const val = parseValue(defaultValue);
    const clamped = clampValue(val);
    setInputValue(formatValue(clamped));
    onChange(variable_name, clamped);
    onError(variable_name, '');
  }, [variable_name, defaultValue, onChange, onError, parseValue, clampValue, formatValue]);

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

      <div className="flex items-center px-[4px]">
        <div className="flex-1 relative flex items-center bg-slate-950 border border-slate-700 rounded h-[32px]">
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none text-slate-200 text-[15px] px-[8px] py-[4px] focus:outline-none min-w-0"
            value={inputValue}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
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
      </div>

      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
