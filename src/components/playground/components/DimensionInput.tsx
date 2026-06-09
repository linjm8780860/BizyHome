'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export function DimensionInput({
  label,
  dimension,
  value,
  otherValue,
  disabled,
  min,
  max,
  customizerRules,
  applyClampOnBlur,
  isLockedWithRatio,
  onLockedDimensionChange,
  onCustomSizeChange,
}: {
  label: 'W' | 'H';
  dimension: 'w' | 'h';
  value: number | string;
  otherValue: number | string;
  disabled: boolean;
  min?: number;
  max?: number;
  customizerRules: {
    min_width: number;
    max_width: number;
    min_height: number;
    max_height: number;
  } | null;
  applyClampOnBlur: (changed: 'w' | 'h', rawVal: number) => { w: number; h: number } | null;
  isLockedWithRatio: boolean;
  onLockedDimensionChange?: (w: number | string, h: number | string) => void;
  onCustomSizeChange?: (w: number | string, h: number | string) => void;
}) {
  const onChange = (v: number | string) => {
    const handler = isLockedWithRatio ? onLockedDimensionChange : onCustomSizeChange;
    if (dimension === 'w') {
      handler?.(v, otherValue);
    } else {
      handler?.(otherValue, v);
    }
  };
  const onBlur = (raw: number) => {
    if (!Number.isNaN(raw) && customizerRules) {
      const clamped = applyClampOnBlur(dimension, raw);
      if (clamped) {
        if (isLockedWithRatio) {
          onLockedDimensionChange?.(clamped.w, clamped.h);
        } else {
          onCustomSizeChange?.(clamped.w, clamped.h);
        }
      }
    }
  };
  return (
    <div
      className={cn(
        'flex items-center rounded-xl border overflow-hidden px-[8px] py-[10px] min-w-0 w-fill',
        disabled
          ? 'bg-slate-100 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-60'
          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
      )}
    >
      <span className="text-xs text-slate-400 font-mono w-4 shrink-0">{label}</span>
      <input
        type="number"
        disabled={disabled}
        value={value}
        min={min}
        max={max}
        onChange={e => onChange(Number(e.target.value) || e.target.value)}
        onBlur={e => onBlur(Number(e.target.value))}
        className={cn(
          'min-w-[30px] max-w-full bg-transparent text-xs text-right focus:outline-none font-mono tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
          disabled
            ? 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
            : 'text-slate-800 dark:text-slate-300'
        )}
      />
    </div>
  );
}
