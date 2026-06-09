'use client';

import { useState, useEffect } from 'react';
import { Textarea as ShadcnTextarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import CustomTextWidget from './CustomTextWidget';

interface TextareaWidgetProps {
  value: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  className?: string;
  rows?: number;
}

const TextareaWidget = ({
  value = '',
  label,
  placeholder = '请输入',
  disabled = false,
  onChange,
  className = '',
  rows = 3,
}: TextareaWidgetProps) => {
  // 本地状态用于控制输入值
  const [textValue, setTextValue] = useState(value);

  // 当外部value变化时更新本地状态
  useEffect(() => {
    setTextValue(value);
  }, [value]);

  // 处理值变更
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setTextValue(newValue);

    // 如果提供了onChange回调则调用
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div className="space-y-2">
      {label && <Label className="text-sm font-medium text-gray-200">{label}</Label>}
      <ShadcnTextarea
        value={textValue}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className={`bg-gray-800 border-gray-700 text-gray-200 focus:border-purple-500 resize-none ${className}`}
      />
    </div>
  );
};

export default TextareaWidget;

// 额外导出 CustomTextWidget 组件
export { CustomTextWidget };
