'use client';

import React, { useCallback, useMemo } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Info, X } from 'lucide-react';
import BillingDimIcon from './BillingDimIcon';
import { getFilteredValues } from '../validateField';
import { ComboFieldProps } from './types';

export default function ComboField({
  param,
  value,
  error,
  onChange,
  onError,
  allValues,
  allParams,
}: ComboFieldProps) {
  const { variable_name, field_label, field_options, field_tooltip, required } = param;

  const filteredValues = useMemo(
    () =>
      allValues ? getFilteredValues(param, allValues, allParams) : field_options?.values || [],
    [param, allValues, allParams, field_options?.values]
  );

  const handleChange = useCallback(
    (val: string) => {
      onChange(variable_name, val);
      if (required && !val) {
        onError(variable_name, '此字段为必填');
      } else {
        onError(variable_name, '');
      }
    },
    [variable_name, required, onChange, onError]
  );

  const handleClear = useCallback(
    (e: React.MouseEvent | React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      onChange(variable_name, '');
      onError(variable_name, '');
    },
    [variable_name, onChange, onError]
  );

  return (
    <div className="bg-slate-900 rounded-[8px] p-[8px] flex flex-col gap-[8px]">
      <div className="flex items-center px-[4px] h-[24px]">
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
      <Select value={value ?? ''} onValueChange={handleChange}>
        <SelectTrigger
          className="bg-slate-950 border border-slate-700 text-slate-200 text-[14px] rounded-[6px] h-[30px] shadow-sm"
          hideIcon={!required && !!value}
        >
          <SelectValue placeholder={`请选择${field_label}`} />
          {!required && !!value && (
            <X
              className="h-3.5 w-3.5 opacity-50 hover:opacity-100 cursor-pointer shrink-0"
              onClick={handleClear}
              onPointerDown={handleClear}
            />
          )}
        </SelectTrigger>
        <SelectContent className="bg-slate-900 border-slate-700">
          {filteredValues.map((v: string) => (
            <SelectItem
              key={v}
              value={v}
              className="text-slate-100 focus:bg-slate-800 focus:text-slate-100 text-[14px]"
            >
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
