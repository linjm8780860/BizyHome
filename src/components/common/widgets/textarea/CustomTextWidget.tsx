'use client';

import React from 'react';
import { Textarea } from '@/components/ui/textarea';

interface CustomTextWidgetProps {
  value: any; // 接受任何类型的值
  onChange?: (value: string) => void;
  disabled?: boolean;
  options?: any; // 接受任何类型的选项，暂时未使用
  className?: string;
  rows?: number;
}

export function CustomTextWidget({
  value = '',
  onChange,
  disabled = false,
  className = '',
  rows = 3,
}: CustomTextWidgetProps) {
  // 将任何类型的值转换为字符串
  const formatValue = (val: any): string => {
    if (val === undefined || val === null) return '';
    return String(val);
  };

  const textValue = formatValue(value);

  // 处理输入变化
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (disabled) return;

    const newValue = e.target.value;
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div className={`${className}`}>
      <Textarea
        value={textValue}
        onChange={handleChange}
        disabled={disabled}
        rows={rows}
        maxLength={32768}
        resize="vertical"
        className={`bg-gray-950 border-gray-700 text-gray-300 resize-none min-h-[80px] ${disabled ? 'opacity-60' : ''}`}
      />
    </div>
  );
}

export default CustomTextWidget;
