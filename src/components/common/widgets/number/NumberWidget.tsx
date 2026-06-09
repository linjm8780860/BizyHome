'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface NumberWidgetProps {
  value: any; // 接受任何类型的值
  onChange?: (value: number) => void;
  disabled?: boolean;
  options?: any; // 接受任何类型的选项
  className?: string;
}

export function NumberWidget({
  value: initialValue = 0,
  onChange,
  disabled = false,
  options = {},
  className = '',
}: NumberWidgetProps) {
  // 安全地解析传入的值为数字
  const parseInitialValue = () => {
    if (initialValue === undefined || initialValue === null) return 0;
    // 处理空字符串的情况
    if (initialValue === '') return 0;
    const parsed =
      typeof initialValue === 'string' ? parseFloat(initialValue) : Number(initialValue);
    return isNaN(parsed) ? 0 : parsed;
  };

  // 从options中安全提取配置参数
  const getOption = (key: string, defaultValue: any) => {
    if (!options) return defaultValue;
    return options[key] !== undefined ? options[key] : defaultValue;
  };

  // 提取所有可能的选项参数，设置默认值
  const min = getOption('min', Number.MIN_SAFE_INTEGER);
  const max = getOption('max', Number.MAX_SAFE_INTEGER);
  const step = getOption('step', 1);
  const step2 = getOption('step2', 0.1);
  const precision = getOption('precision', 0);
  const round = getOption('round', undefined);
  const rounded = Math.round(round * 1e5) / 1e5;
  const MIN_ROUND = 0.00001;
  const effectiveRound =
    rounded !== undefined && isFinite(rounded) && rounded > 0
      ? Math.max(rounded, MIN_ROUND)
      : undefined;
  const [value, setValue] = useState<number>(parseInitialValue());
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startValue, setStartValue] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // 当传入的值变化时更新内部状态
  useEffect(() => {
    const parsedValue = parseInitialValue();
    setValue(parsedValue);
    setInputValue(formatValue(parsedValue));

    // 如果传入的是空字符串，通过onChange回调返回0
    if (initialValue === '' && onChange) {
      onChange(0);
    }
  }, [initialValue, onChange]);

  // 根据precision格式化显示值
  const formatValue = (val: number): string => {
    // 如果精度是0，返回整数
    if (precision === 0) {
      return Math.round(val).toString();
    }

    return val.toFixed(precision);
  };

  // 将用户输入的字符串转换为受限制的数字
  const parseAndConstrainValue = (inputStr: string): number => {
    let parsedValue = parseFloat(inputStr);

    // 处理NaN
    if (isNaN(parsedValue)) {
      return value;
    }

    // 应用限制
    parsedValue = Math.max(min, Math.min(max, parsedValue));

    // 如果有round选项，应用取整（对过高精度进行阈值限制）
    if (effectiveRound !== undefined) {
      parsedValue = Math.round(parsedValue / effectiveRound) * effectiveRound;
    }

    return parsedValue;
  };

  // 处理输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newInputValue = e.target.value;
    setInputValue(newInputValue);
  };

  // 处理输入框失焦或按下回车
  const handleInputBlur = () => {
    const newValue = parseAndConstrainValue(inputValue);
    setValue(newValue);
    setInputValue(formatValue(newValue));

    if (onChange && newValue !== value) {
      onChange(newValue);
    }
  };

  // 处理按键事件
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleInputBlur();
      e.currentTarget.blur();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      incrementValue(step2);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      incrementValue(-step2);
    }
  };

  // 处理鼠标按下事件
  const handleMouseDown = (e: React.MouseEvent) => {
    if (disabled) return;

    setIsDragging(true);
    setStartX(e.clientX);
    setStartValue(value);

    // 添加全局事件监听
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    // 防止默认行为和事件冒泡
    e.preventDefault();
    e.stopPropagation();
  };

  // 处理鼠标移动事件
  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;

    // 计算移动距离和值变化
    const deltaX = e.clientX - startX;
    const deltaValue = deltaX * step * 0.1; // 按照需求，实际步长是step的0.1倍

    let newValue = startValue + deltaValue;

    // 应用限制
    newValue = Math.max(min, Math.min(max, newValue));

    // 如果有round选项，应用取整（对过高精度进行阈值限制）
    if (effectiveRound !== undefined) {
      newValue = Math.round(newValue / effectiveRound) * effectiveRound;
    }

    setValue(newValue);
    setInputValue(formatValue(newValue));

    if (onChange) {
      onChange(newValue);
    }
  };

  // 处理鼠标抬起事件
  const handleMouseUp = () => {
    setIsDragging(false);

    // 移除全局事件监听
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  // 增加或减少值
  const incrementValue = (amount: number) => {
    if (disabled) return;

    let newValue = value + amount;

    // 应用限制
    newValue = Math.max(min, Math.min(max, newValue));

    // 如果有round选项，应用取整（对过高精度进行阈值限制）
    if (effectiveRound !== undefined) {
      newValue = Math.round(newValue / effectiveRound) * effectiveRound;
    }

    setValue(newValue);
    setInputValue(formatValue(newValue));

    if (onChange) {
      onChange(newValue);
    }
  };

  // 点击加号按钮
  const handleIncrement = () => {
    incrementValue(step2);
  };

  // 点击减号按钮
  const handleDecrement = () => {
    incrementValue(-step2);
  };

  // // 鼠标滚轮事件
  // const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
  //   if (disabled) return;

  //   // 防止页面滚动
  //   e.preventDefault();

  //   // 根据滚轮方向增加或减少值
  //   const amount = e.deltaY < 0 ? step2 : -step2;
  //   incrementValue(amount);
  // };

  return (
    <div
      className={`relative flex items-center bg-gray-950 border border-gray-700 rounded h-8 ${className} ${disabled ? 'opacity-60' : ''}`}
      // onWheel={handleWheel}
    >
      {/* 数值输入框 */}
      <input
        ref={inputRef}
        type="text"
        className="flex-1 bg-transparent border-none text-gray-300 text-sm px-3 py-1.5 focus:outline-none"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={handleKeyDown}
        disabled={disabled}
      />

      {/* 拖拽区域 */}
      <div
        className="absolute inset-0 cursor-ew-resize"
        onMouseDown={handleMouseDown}
        style={{ pointerEvents: isDragging ? 'all' : 'none' }}
      />

      {/* 上下箭头 */}
      {!disabled && (
        <div className="flex flex-col border-l border-gray-700 h-full">
          <button
            className="flex-1 px-1 hover:bg-gray-700 text-gray-400 hover:text-white focus:outline-none"
            onClick={handleIncrement}
          >
            <ChevronUp size={14} />
          </button>
          <div className="w-full h-px bg-gray-700" />
          <button
            className="flex-1 px-1 hover:bg-gray-700 text-gray-400 hover:text-white focus:outline-none"
            onClick={handleDecrement}
          >
            <ChevronDown size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

export default NumberWidget;
