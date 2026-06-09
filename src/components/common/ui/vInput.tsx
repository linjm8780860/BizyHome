'use client';

import React, { useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value?: string | number;
  onChange?: (value: any) => void;
  startContent?: React.ReactNode;
  endContent?: React.ReactNode;
  numberControls?: boolean; // 是否显示数字增减控制器
  className?: string;
  wrapperClassName?: string;
}

export const VInput = React.forwardRef<HTMLInputElement, VInputProps>(
  (
    {
      className,
      wrapperClassName,
      type = 'text',
      value,
      onChange,
      startContent,
      endContent,
      numberControls = false,
      disabled,
      step = 1,
      min,
      max,
      ...props
    },
    ref
  ) => {
    const innerRef = useRef<HTMLInputElement>(null);
    const inputRef = (ref as React.RefObject<HTMLInputElement>) || innerRef;

    // 处理输入变化
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;

      const newValue = e.target.value;

      // 如果是数字类型，可以做一些预处理，但为了灵活性，主要还是透传
      if (type === 'number') {
        // 允许空字符串
        if (newValue === '') {
          onChange?.('');
          return;
        }
        // 允许单独的负号，以便输入负数
        if (newValue === '-') {
          onChange?.('-');
          return;
        }
        // 尝试解析
        const parsed = parseFloat(newValue);
        onChange?.(isNaN(parsed) ? newValue : parsed);
      } else {
        onChange?.(newValue);
      }
    };

    // 处理数字增减
    const handleStep = (direction: 'up' | 'down') => {
      if (disabled) return;

      const currentVal = Number(value) || 0;
      const stepVal = Number(step);
      let newVal = direction === 'up' ? currentVal + stepVal : currentVal - stepVal;

      // 精度处理，避免 0.1 + 0.2 = 0.300000004
      const stepStr = step.toString();
      if (stepStr.includes('.')) {
        const precision = stepStr.split('.')[1].length;
        newVal = Number(newVal.toFixed(precision));
      }

      // 范围限制
      if (typeof min === 'number' && newVal < min) newVal = min;
      if (typeof max === 'number' && newVal > max) newVal = max;

      onChange?.(newVal);
    };

    return (
      <div
        className={cn(
          'relative flex items-center bg-gray-950 border border-gray-700 rounded h-8 transition-colors focus-within:border-gray-600',
          disabled && 'opacity-60 cursor-not-allowed',
          wrapperClassName
        )}
      >
        {startContent && <div className="pl-3 text-gray-400">{startContent}</div>}

        <input
          ref={inputRef}
          type={type}
          className={cn(
            'flex-1 bg-transparent border-none text-gray-300 text-sm px-3 py-1.5 focus:outline-none w-full min-w-0 placeholder:text-gray-600',
            // 移除原生 number 类型的箭头
            type === 'number' &&
              '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
            className
          )}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          {...props}
        />

        {endContent && <div className="pr-3 text-gray-400">{endContent}</div>}

        {/* 数字控制器 */}
        {type === 'number' && numberControls && !disabled && (
          <div className="flex flex-col border-l border-gray-700 h-full shrink-0">
            <button
              type="button"
              className="flex-1 px-1.5 hover:bg-gray-800 text-gray-400 hover:text-white focus:outline-none transition-colors flex items-center justify-center"
              onClick={() => handleStep('up')}
              tabIndex={-1}
            >
              <ChevronUp size={10} />
            </button>
            <div className="w-full h-px bg-gray-700" />
            <button
              type="button"
              className="flex-1 px-1.5 hover:bg-gray-800 text-gray-400 hover:text-white focus:outline-none transition-colors flex items-center justify-center"
              onClick={() => handleStep('down')}
              tabIndex={-1}
            >
              <ChevronDown size={10} />
            </button>
          </div>
        )}
      </div>
    );
  }
);

VInput.displayName = 'VInput';
