'use client';

import React from 'react';

interface TextWidgetProps {
  value: any; // 接受任何类型的值
  onChange?: (value: string) => void;
  disabled?: boolean;
  options?: any;
  className?: string;
}

export function TextWidget({
  value = '',
  onChange,
  disabled = false,
  className = '',
}: TextWidgetProps) {
  // 将任何类型的值转换为字符串
  const formatValue = (val: any): string => {
    if (val === undefined || val === null) return '';
    return String(val);
  };

  const textValue = formatValue(value);

  // 处理输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;

    const newValue = e.target.value;
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div
      className={`flex items-center bg-gray-850 border border-gray-700 rounded h-8 ${className} ${disabled ? 'opacity-60' : ''}`}
    >
      <input
        type="text"
        className="flex-1 bg-transparent border-none text-gray-300 text-sm px-3 py-1.5 focus:outline-none"
        value={textValue}
        onChange={handleInputChange}
        disabled={disabled}
        maxLength={32768}
      />
    </div>
  );
}

export default TextWidget;
