'use client';

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { RotateCcw, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import { FieldProps } from './types';

function parseImageSizeValue(
  val: any,
  fallbackW = 0,
  fallbackH = 0
): { width: number; height: number } {
  if (typeof val === 'string') {
    const parts = val.split('x').map(s => parseInt(s.trim(), 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return { width: parts[0], height: parts[1] };
    }
  }
  return { width: fallbackW, height: fallbackH };
}

function formatImageSize(width: number, height: number): string {
  return `${width}x${height}`;
}

function isEmptyValue(val: any): boolean {
  return val === undefined || val === null || val === '';
}

export default function ImageSizeField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_options, field_tooltip, required, field_value } = param;
  const opts = field_options || {};
  const widthStep = opts.width_step ?? 1;
  const heightStep = opts.height_step ?? 1;
  const safeWidth = opts.min_width || widthStep || 1;
  const safeHeight = opts.min_height || heightStep || 1;
  const hasDefaultValue = !isEmptyValue(field_value);
  const defaultSize = useMemo(
    () =>
      hasDefaultValue || required ? parseImageSizeValue(field_value, safeWidth, safeHeight) : null,
    [field_value, hasDefaultValue, required, safeWidth, safeHeight]
  );

  const getInputSize = useCallback(
    (source: any) => {
      if (isEmptyValue(source)) {
        return defaultSize
          ? { width: String(defaultSize.width), height: String(defaultSize.height) }
          : { width: '', height: '' };
      }
      const parsed = parseImageSizeValue(
        source,
        defaultSize?.width ?? safeWidth,
        defaultSize?.height ?? safeHeight
      );
      return { width: String(parsed.width), height: String(parsed.height) };
    },
    [defaultSize, safeWidth, safeHeight]
  );

  const [widthInput, setWidthInput] = useState(() => {
    return getInputSize(value).width;
  });
  const [heightInput, setHeightInput] = useState(() => {
    return getInputSize(value).height;
  });
  const lastCommittedRef = useRef(value ?? field_value ?? '');

  useEffect(() => {
    const { width, height } = getInputSize(value);
    setWidthInput(width);
    setHeightInput(height);
    lastCommittedRef.current = value ?? '';
  }, [value, getInputSize]);

  const snapToStep = useCallback((val: number, step: number): number => {
    if (step > 0) {
      const snapped = Math.round(val / step) * step;
      return snapped > 0 ? snapped : val;
    }
    return val;
  }, []);

  const commitChange = useCallback(
    (w: number, h: number) => {
      const snappedW = snapToStep(w, widthStep);
      const snappedH = snapToStep(h, heightStep);
      const formatted = formatImageSize(snappedW, snappedH);
      if (formatted !== lastCommittedRef.current) {
        lastCommittedRef.current = formatted;
        onChange(variable_name, formatted);
      }
      onError(variable_name, '');
    },
    [variable_name, onChange, onError, widthStep, heightStep, snapToStep]
  );

  const commitEmpty = useCallback(
    (message = '') => {
      setWidthInput('');
      setHeightInput('');
      if (lastCommittedRef.current !== '') {
        lastCommittedRef.current = '';
        onChange(variable_name, '');
      }
      onError(variable_name, message);
    },
    [variable_name, onChange, onError]
  );

  const commitDefaultSize = useCallback((): boolean => {
    if (!defaultSize) return false;
    const { width, height } = defaultSize;
    setWidthInput(String(width));
    setHeightInput(String(height));
    const formatted = formatImageSize(width, height);
    lastCommittedRef.current = formatted;
    onChange(variable_name, formatted);
    onError(variable_name, '');
    return true;
  }, [variable_name, defaultSize, onChange, onError]);

  const handleWidthBlur = useCallback(() => {
    if (widthInput.trim() === '' && heightInput.trim() === '') {
      if (!commitDefaultSize()) {
        commitEmpty(required ? '此字段为必填' : '');
      }
      return;
    }

    const fallbackWidth = defaultSize?.width ?? safeWidth;
    const fallbackHeight = defaultSize?.height ?? safeHeight;
    const w = parseInt(widthInput, 10);
    if (isNaN(w)) {
      setWidthInput(String(fallbackWidth));
      commitChange(fallbackWidth, parseInt(heightInput, 10) || fallbackHeight);
      return;
    }
    const snapped = snapToStep(w, widthStep);
    setWidthInput(String(snapped));
    commitChange(snapped, parseInt(heightInput, 10) || fallbackHeight);
  }, [
    widthInput,
    heightInput,
    defaultSize,
    safeWidth,
    safeHeight,
    widthStep,
    required,
    snapToStep,
    commitChange,
    commitEmpty,
    commitDefaultSize,
  ]);

  const handleHeightBlur = useCallback(() => {
    if (widthInput.trim() === '' && heightInput.trim() === '') {
      if (!commitDefaultSize()) {
        commitEmpty(required ? '此字段为必填' : '');
      }
      return;
    }

    const fallbackWidth = defaultSize?.width ?? safeWidth;
    const fallbackHeight = defaultSize?.height ?? safeHeight;
    const h = parseInt(heightInput, 10);
    if (isNaN(h)) {
      setHeightInput(String(fallbackHeight));
      commitChange(parseInt(widthInput, 10) || fallbackWidth, fallbackHeight);
      return;
    }
    const snapped = snapToStep(h, heightStep);
    setHeightInput(String(snapped));
    commitChange(parseInt(widthInput, 10) || fallbackWidth, snapped);
  }, [
    widthInput,
    heightInput,
    defaultSize,
    safeWidth,
    safeHeight,
    heightStep,
    required,
    snapToStep,
    commitChange,
    commitEmpty,
    commitDefaultSize,
  ]);

  const handleWidthChange = useCallback((e: React.ChangeEvent) => {
    setWidthInput((e.target as HTMLInputElement).value);
  }, []);

  const handleHeightChange = useCallback((e: React.ChangeEvent) => {
    setHeightInput((e.target as HTMLInputElement).value);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, dimension: 'width' | 'height') => {
      if (e.key === 'Enter') {
        (e.currentTarget as HTMLElement).blur();
        return;
      }
      const step = dimension === 'width' ? widthStep : heightStep;
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const inputVal = dimension === 'width' ? widthInput : heightInput;
      const current = parseInt(inputVal, 10) || 0;
      const delta = e.key === 'ArrowUp' ? step : -step;
      const next = snapToStep(current + delta, step);
      if (dimension === 'width') {
        setWidthInput(String(next));
        commitChange(next, parseInt(heightInput, 10) || defaultSize?.height || safeHeight);
      } else {
        setHeightInput(String(next));
        commitChange(parseInt(widthInput, 10) || defaultSize?.width || safeWidth, next);
      }
    },
    [
      widthInput,
      heightInput,
      widthStep,
      heightStep,
      defaultSize,
      safeWidth,
      safeHeight,
      snapToStep,
      commitChange,
    ]
  );

  const handleReset = useCallback(() => {
    if (!commitDefaultSize()) {
      commitEmpty('');
    }
  }, [commitDefaultSize, commitEmpty]);

  return (
    <div className="bg-slate-900 rounded-[8px] p-[8px] flex flex-col gap-[4px]">
      <div className="flex items-center justify-between px-[4px] h-[24px]">
        <div className="flex items-center">
          <label className="text-[14px] font-semibold text-slate-100">
            {field_label}
            {required && <span className="text-[#FF4D4F]">*</span>}
          </label>
          {field_tooltip && (
            <TooltipProvider>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <Info className="w-[14px] h-[14px] text-slate-400 ml-1 cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
                  {field_tooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {param.billing_dim && <BillingDimIcon />}
        </div>
        <TooltipProvider>
          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <button
                onClick={handleReset}
                className="flex items-center justify-center w-[20px] h-[20px] rounded-[4px] text-slate-500 hover:text-slate-200 transition-colors"
              >
                <RotateCcw className="w-[12px] h-[12px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="bg-slate-800 rounded-lg text-white border-none shadow-xl px-3 py-1.5 text-xs z-50">
              恢复默认值
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <div className="flex items-center gap-[8px] px-[4px]">
        <div className="flex-1 relative flex items-center bg-slate-950 border border-slate-700 rounded h-[32px]">
          <input
            type="text"
            className="w-full bg-transparent border-none text-slate-200 text-[15px] px-[8px] py-[4px] focus:outline-none text-center"
            value={widthInput}
            onChange={handleWidthChange}
            onBlur={handleWidthBlur}
            onKeyDown={e => handleKeyDown(e, 'width')}
            placeholder="宽"
          />
        </div>
        <span className="text-[14px] text-slate-400 font-medium shrink-0 select-none">×</span>
        <div className="flex-1 relative flex items-center bg-slate-950 border border-slate-700 rounded h-[32px]">
          <input
            type="text"
            className="w-full bg-transparent border-none text-slate-200 text-[15px] px-[8px] py-[4px] focus:outline-none text-center"
            value={heightInput}
            onChange={handleHeightChange}
            onBlur={handleHeightBlur}
            onKeyDown={e => handleKeyDown(e, 'height')}
            placeholder="高"
          />
        </div>
      </div>
      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}
    </div>
  );
}
