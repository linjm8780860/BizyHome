import React from 'react';
import { SwitchSchema } from '../types';
import { cn } from '@/lib/utils';
import { useWidgetBase } from '../hooks/useWidgetBase';

export interface SwitchWidgetProps {
  schema: SwitchSchema;
  value?: boolean;
  onChange: (value: boolean) => void;
  title?: React.ReactNode;
  icon?: React.ReactNode;
  iconOnly?: boolean;
  className?: string;
  widgetId: string;
}

export const SwitchWidget: React.FC<SwitchWidgetProps> = ({
  schema,
  value,
  onChange,
  title,
  icon,
  iconOnly = false,
  className,
  widgetId,
}) => {
  const currentValue = value ?? schema.default_value;

  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => true,
      isValid: () => ({ valid: true }),
    },
    [currentValue]
  );

  if (schema.forbidden_display) return null;

  return (
    <button
      type="button"
      onClick={() => onChange(!currentValue)}
      aria-pressed={currentValue}
      className={cn(
        'flex h-[38px] items-center justify-center rounded-xl border text-xs font-medium transition-colors whitespace-nowrap',
        iconOnly ? 'w-[38px] px-0' : 'gap-2 px-3',
        currentValue
          ? 'border-[#05888C] bg-[#072E35]/85 text-[#02F6F7]/75'
          : 'bg-[#1c222b] border-[#2a313d] text-slate-400 hover:bg-[#252c38]',
        className
      )}
    >
      {icon ? <span className="flex items-center justify-center">{icon}</span> : null}
      {!iconOnly && title ? <span>{title}</span> : null}
    </button>
  );
};
