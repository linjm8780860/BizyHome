'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RefreshCw } from 'lucide-react';

interface RandomWidgetProps {
  value: number | string;
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange?: (value: number | string) => void;
  className?: string;
  type?: 'number' | 'string'; // 随机值类型
  length?: number; // 字符串长度
}

const RandomWidget = ({
  value,
  label,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  onChange,
  // className = '',
  type = 'number',
  length = 8,
}: RandomWidgetProps) => {
  // 本地状态用于控制随机值
  const [randomValue, setRandomValue] = useState<number | string>(value);

  // 当外部value变化时更新本地状态
  useEffect(() => {
    setRandomValue(value);
  }, [value]);

  // 生成随机数字
  const generateRandomNumber = () => {
    const random = min + Math.floor((Math.random() * (max - min + 1)) / step) * step;
    const formattedRandom = Number.isInteger(step)
      ? Math.floor(random)
      : parseFloat(random.toFixed(2));
    return formattedRandom;
  };

  // 生成随机字符串
  const generateRandomString = (length: number) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // 生成新的随机值
  const generateRandom = () => {
    const newValue = type === 'number' ? generateRandomNumber() : generateRandomString(length);

    setRandomValue(newValue);

    // 如果提供了onChange回调则调用
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div className="space-y-2">
      {label && <Label className="text-sm font-medium text-gray-200">{label}</Label>}
      <div className="flex">
        <Input
          type={type === 'number' ? 'number' : 'text'}
          value={randomValue.toString()}
          readOnly
          disabled={disabled}
          className="bg-gray-950 border-gray-700 text-gray-200 rounded-r-none flex-1"
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={generateRandom}
          className="border-gray-700 bg-gray-950 hover:bg-gray-700 border-l-0 rounded-l-none"
        >
          <RefreshCw size={16} />
        </Button>
      </div>
    </div>
  );
};

export default RandomWidget;
