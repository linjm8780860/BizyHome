'use client';

import { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface InputWidgetProps {
  value: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange?: (value: any) => void;
  options: any;
  className?: string;
  mobileMode?: boolean;
}

const SelectWidget = ({
  value = '',
  label,
  placeholder = '请选择',
  disabled = false,
  onChange,
  options,
  className = '',
  mobileMode = false,
}: InputWidgetProps) => {
  // 标准化处理函数 - 确保值始终是字符串
  const normalizeValue = (val: any): string => {
    if (val === null || val === undefined) return '';
    let cleanValue = val;
    // 处理双重引号问题
    if (typeof cleanValue === 'string' && cleanValue.startsWith('"') && cleanValue.endsWith('"')) {
      cleanValue = cleanValue.slice(1, -1);
    }
    return String(cleanValue);
  };

  // 本地状态用于控制输入值 - 初始化时就确保是字符串
  const [inputValue, setInputValue] = useState(() => normalizeValue(value));
  const [selectOptions, setSelectOptions] = useState<string[]>([]);
  // 保存原始选项用于类型恢复
  const [originalOptions, setOriginalOptions] = useState<any[]>([]);

  // 当外部value变化时更新本地状态
  useEffect(() => {
    const cleanValue = normalizeValue(value);
    setInputValue(cleanValue);

    if (options?.values) {
      // 保存原始选项
      setOriginalOptions(options.values);
      // 转换为字符串用于UI显示
      setSelectOptions(options.values.map((v: any) => String(v)));
    }
  }, [value, options]);

  const resolvedOptions = (selectOptions.length > 0 ? selectOptions : [inputValue]).filter(
    (option: any) => option !== '' && option !== null && option !== undefined
  );

  const handleValueChange = (nextValue: string) => {
    if (disabled) return;
    setInputValue(nextValue);
    if (onChange) {
      const index = selectOptions.indexOf(nextValue);
      const originalValue =
        index !== -1 && originalOptions[index] !== undefined ? originalOptions[index] : nextValue;
      onChange(originalValue);
    }
  };

  if (mobileMode) {
    return (
      <div className="space-y-2">
        {label && <Label className="text-sm font-medium text-gray-200">{label}</Label>}
        <div className="relative">
          <select
            value={inputValue}
            disabled={disabled}
            onChange={event => handleValueChange(event.target.value)}
            className={`h-12 w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 px-4 pr-10 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
          >
            {inputValue === '' && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {resolvedOptions.map((option: any, index: number) => (
              <option key={index} value={String(option)}>
                {option}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {label && <Label className="text-sm font-medium text-gray-200">{label}</Label>}
      <Select value={inputValue} disabled={disabled} onValueChange={handleValueChange}>
        <SelectTrigger
          disabled={disabled}
          className={`bg-gray-950 border-gray-700 text-gray-200 focus:border-purple-500 ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {resolvedOptions.map((option: any, index: number) => (
            <SelectItem key={index} value={String(option)}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default SelectWidget;
