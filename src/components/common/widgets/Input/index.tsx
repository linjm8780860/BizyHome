'use client';

import { useState, useEffect } from 'react';
import { Input as ShadcnInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface InputWidgetProps {
  value: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  className?: string;
}

const InputWidget = ({
  value = '',
  label,
  placeholder = '请输入',
  disabled = false,
  onChange,
  className = '',
}: InputWidgetProps) => {
  // 本地状态用于控制输入值
  const [inputValue, setInputValue] = useState(value);

  // 当外部value变化时更新本地状态
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // 处理值变更
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // 如果提供了onChange回调则调用
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div className="space-y-2">
      {label && <Label className="text-sm font-medium text-gray-200">{label}</Label>}
      <ShadcnInput
        type="text"
        value={inputValue}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`bg-gray-950 border-gray-700 text-gray-200 focus:border-purple-500 ${className}`}
      />
    </div>
  );
};

export default InputWidget;
