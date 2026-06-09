'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { useWidgetBase } from '../hooks/useWidgetBase';
import type { SizeCustomizerSchema } from '../types';

export interface SizeCustomizerWidgetProps {
  schema: SizeCustomizerSchema;
  width?: number | string;
  height?: number | string;
  onChange: (width: number, height: number) => void;
  className?: string;
  widgetId?: string;
}

export const SizeCustomizerWidget: React.FC<SizeCustomizerWidgetProps> = ({
  schema,
  width = '',
  height = '',
  onChange,
  className,
  widgetId = 'size_customizer',
}) => {
  const { width: wSchema, height: hSchema, max_pixel_num } = schema;

  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => true,
      isValid: () => {
        const wNum = Number(width);
        const hNum = Number(height);
        if (!wNum || !hNum) return { valid: false, message: '请填写画面宽高' };
        if (wNum < wSchema.min) return { valid: false, message: `宽度不能小于 ${wSchema.min}` };
        if (wNum > wSchema.max) return { valid: false, message: `宽度不能大于 ${wSchema.max}` };
        if (hNum < hSchema.min) return { valid: false, message: `高度不能小于 ${hSchema.min}` };
        if (hNum > hSchema.max) return { valid: false, message: `高度不能大于 ${hSchema.max}` };
        if (max_pixel_num && wNum * hNum > max_pixel_num)
          return { valid: false, message: '画面总像素数超出允许的最大值' };
        return { valid: true };
      },
    },
    [width, height, wSchema, hSchema, max_pixel_num]
  );

  if (schema.forbidden_display) return null;

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const handleBlur = (dim: 'w' | 'h', raw: number) => {
    if (Number.isNaN(raw)) return;
    const wNum = Number(width);
    const hNum = Number(height);
    if (dim === 'w') {
      const clampedW = clamp(raw, wSchema.min, wSchema.max);
      onChange(clampedW, hNum);
    } else {
      const clampedH = clamp(raw, hSchema.min, hSchema.max);
      onChange(wNum, clampedH);
    }
  };

  const fieldTitleClass = 'text-xs font-medium text-slate-500 dark:text-slate-400 mb-2';

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div className="space-y-4">
        <div>
          <div className={fieldTitleClass}>自定义尺寸</div>
          <div className="flex items-center gap-1 w-full">
            <div className="flex-1 min-w-0">
              <div className="flex items-center rounded-xl border overflow-hidden px-2 py-2.5 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-400 font-mono w-4 shrink-0">W</span>
                <input
                  type="number"
                  value={width}
                  min={wSchema.min}
                  max={wSchema.max}
                  onChange={e => onChange(Number(e.target.value) || 0, Number(height) || 0)}
                  onBlur={e => handleBlur('w', Number(e.target.value))}
                  className="min-w-[30px] max-w-full bg-transparent text-xs text-right focus:outline-none font-mono tabular-nums text-slate-800 dark:text-slate-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>
            <span className="text-xs text-slate-400 font-mono">×</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center rounded-xl border overflow-hidden px-2 py-2.5 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-400 font-mono w-4 shrink-0">H</span>
                <input
                  type="number"
                  value={height}
                  min={hSchema.min}
                  max={hSchema.max}
                  onChange={e => onChange(Number(width) || 0, Number(e.target.value) || 0)}
                  onBlur={e => handleBlur('h', Number(e.target.value))}
                  className="min-w-[30px] max-w-full bg-transparent text-xs text-right focus:outline-none font-mono tabular-nums text-slate-800 dark:text-slate-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>
            <span className="text-xs text-slate-400 font-mono">PX</span>
          </div>
          <div className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-500">
            {wSchema.min}–{wSchema.max} × {hSchema.min}–{hSchema.max}
          </div>
        </div>
      </div>
    </div>
  );
};
