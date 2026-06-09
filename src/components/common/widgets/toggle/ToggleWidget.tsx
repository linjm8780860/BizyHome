'use client';

import React from 'react';

interface ToggleWidgetProps {
  value: any; // 接受任何类型的值
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  options?: any; // 接受任何类型的选项，暂时未使用
  className?: string;
}

export function ToggleWidget({
  value = false,
  onChange,
  disabled = false,
  className = '',
}: ToggleWidgetProps) {
  // 将任何类型的值转换为布尔值
  const parseValue = (val: any): boolean => {
    if (val === undefined || val === null) return false;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.toLowerCase() === 'true';
    return Boolean(val);
  };

  const isChecked = parseValue(value);

  // 处理切换事件
  const handleToggle = () => {
    if (disabled) return;

    const newValue = !isChecked;
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div
      className={`flex items-center ${className} ${disabled ? 'opacity-60' : ''}`}
      onClick={handleToggle}
    >
      <div
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          isChecked ? 'bg-purple-600' : 'bg-gray-700'
        } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            isChecked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </div>
      <span className="ml-2 text-sm text-gray-300">{isChecked ? 'On' : 'Off'}</span>
    </div>
  );
}

export default ToggleWidget;
