import React from 'react';
import { VideoDurationSchema } from '../types';
import { cn } from '@/lib/utils';
import { useWidgetBase } from '../hooks/useWidgetBase';

export interface VideoDurationWidgetProps {
  schema: VideoDurationSchema;
  value?: number;
  onChange: (val: number) => void;
  className?: string;
  widgetId?: string;
}

export const VideoDurationWidget: React.FC<VideoDurationWidgetProps> = ({
  schema,
  value,
  onChange,
  className,
  widgetId = 'video_duration',
}) => {
  const { default_value, options, short_unit = 's' } = schema;
  const currentVal = value ?? default_value;

  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => true,
      isValid: () => {
        if (!options.includes(currentVal)) return { valid: false, message: '选择的视频时长无效' };
        return { valid: true };
      },
    },
    [currentVal, options]
  );

  if (schema.forbidden_display) return null;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-col gap-2 items-start">
        {options.map(opt => {
          const isSelected = currentVal === opt;
          return (
            <button
              key={`duration-${opt}`}
              type="button"
              onClick={() => onChange(opt)}
              className={cn(
                'min-w-14 h-8 px-2 items-center justify-center rounded-lg text-[11px] font-medium transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                isSelected
                  ? 'dark:bg-slate-800 transition-colors bg-blue-50 shadow-sm'
                  : 'hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 '
              )}
            >
              {opt}
              {short_unit}
            </button>
          );
        })}
      </div>
    </div>
  );
};
