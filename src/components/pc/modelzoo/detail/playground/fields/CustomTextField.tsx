'use client';

import React, { useCallback, useRef, useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { FieldProps } from './types';

/** 根据 value 内容计算 textarea 应有高度（最少 2 行，最多 20 行） */
function calcRows(val: string): number {
  const lines = (val || '').split('\n').length;
  return Math.max(2, Math.min(lines + 1, 20));
}

/**
 * 将字面量转义序列（\\n \\t \\r）转为真正的换行/制表符，
 * 以便 textarea 正确渲染。
 */
function unescapeLiteral(str: string): string {
  return str.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r');
}

export default function CustomTextField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_options, field_tooltip, required } = param;
  const maxLength = field_options?.max_length;
  const placeholder = field_options?.placeholder || `请输入${field_label}`;
  const rawValue =
    typeof value === 'string' ? value : value != null ? JSON.stringify(value, null, 2) : '';
  const displayValue = unescapeLiteral(rawValue);
  const currentLength = rawValue.length;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 内容变化时自动调整 textarea 高度（textarea 自身不限制高度，由外层 div 限高）
  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }, []);

  useEffect(() => {
    autoResize();
  }, [displayValue, autoResize]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const val = e.target.value;
      onChange(variable_name, val);
      if (maxLength && val.length > maxLength) {
        onError(variable_name, `最大长度为 ${maxLength}`);
      } else if (required && !val.trim()) {
        onError(variable_name, '此字段为必填');
      } else {
        onError(variable_name, '');
      }
    },
    [variable_name, maxLength, required, onChange, onError]
  );

  const rows = calcRows(displayValue);

  return (
    <div className="bg-slate-900 rounded-[8px] p-[8px] flex flex-col gap-[8px]">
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
        {maxLength && (
          <span
            className={`text-[11px] ${currentLength > maxLength ? 'text-red-400' : 'text-slate-500'}`}
          >
            {currentLength}/{maxLength}
          </span>
        )}
      </div>
      <div className="max-h-[60vh] overflow-y-auto rounded-[6px] border border-slate-700 bg-slate-950 shadow-sm">
        <Textarea
          ref={textareaRef}
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          maxLength={maxLength || undefined}
          rows={rows}
          resize="none"
          style={{ tabSize: 4 }}
          className="min-h-[60px] border-0 bg-transparent text-slate-200 text-[14px] leading-[20px] placeholder:text-slate-400 focus-visible:ring-0 focus-visible:ring-offset-0"
        />
      </div>
      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
