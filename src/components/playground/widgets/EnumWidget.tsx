import React from 'react';
import { EnumSchema } from '../types';
import { cn } from '@/lib/utils';
import { useWidgetBase } from '../hooks/useWidgetBase';

export interface EnumWidgetProps<T extends string | number> {
  schema: EnumSchema<T>;
  value?: T;
  onChange: (val: T) => void;
  title?: React.ReactNode;
  className?: string;
  /**
   * 渲染成 radio 按钮组或原生的 select，这里默认用平铺的按钮组实现精美 UI
   */
  variant?: 'buttons' | 'select';
  widgetId: string;
}

export function EnumWidget<T extends string | number>({
  schema,
  value,
  onChange,
  title,
  className,
  variant = 'buttons',
  widgetId,
}: EnumWidgetProps<T>) {
  const { options, default_value } = schema;
  const currentVal = value ?? default_value;

  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => true, // 枚举总是有值
      isValid: () => {
        if (!options.includes(currentVal)) {
          return { valid: false, message: '选择的值不在可用范围内' };
        }
        return { valid: true };
      },
    },
    [currentVal, options]
  );

  if (schema.forbidden_display) {
    return null;
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {title && (
        <label className="text-sm font-medium text-slate-800 dark:text-slate-200">{title}</label>
      )}

      {variant === 'buttons' ? (
        <div className="flex flex-wrap items-center gap-2">
          {options.map(opt => {
            const isSelected = currentVal === opt;
            return (
              <button
                key={`enum-opt-${opt}`}
                type="button"
                onClick={() => onChange(opt)}
                className={cn(
                  'flex h-9 min-w-[3rem] px-4 items-center justify-center rounded-lg border text-sm font-medium transition-all duration-200 block',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                  isSelected
                    ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm dark:border-blue-500 dark:bg-blue-500/10 dark:text-blue-400'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                )}
                aria-pressed={isSelected}
              >
                {opt}
              </button>
            );
          })}
        </div>
      ) : (
        <select
          value={currentVal}
          onChange={e => {
            // 简单的类型转换回填
            const val = e.target.value;
            const parsed =
              schema.data_type === 'int' || schema.data_type === 'double' ? Number(val) : val;
            onChange(parsed as T);
          }}
          className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950"
        >
          {options.map(opt => (
            <option key={`opt-select-${opt}`} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
