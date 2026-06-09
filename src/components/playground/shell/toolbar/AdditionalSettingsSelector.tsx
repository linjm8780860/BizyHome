'use client';

import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, ChevronDown, Info } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { isComponentVisible } from '../../utils/materials';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';

const FIELD_LABELS: Record<string, string> = {
  frames: '帧数',
  fps: '帧率',
  aspect_ratio: '比例',
  web_search: '联网查询',
  seed: 'Seed',
};

interface SeedFieldProps {
  name: string;
  config: any;
  value: number;
  onChange: (val: number) => void;
}

const SeedField: React.FC<SeedFieldProps> = ({ config, value, onChange }) => {
  const min = config.min ?? 0;
  const max = config.max ?? 10000000;
  const step = config.step ?? 1;

  const [localVal, setLocalVal] = useState(value === -1 ? 'random' : String(value));

  useEffect(() => {
    setLocalVal(value === -1 ? 'random' : String(value));
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.trim();
    setLocalVal(rawVal);

    if (rawVal === '' || rawVal === '-1' || rawVal.toLowerCase() === 'random') {
      onChange(-1);
    } else {
      const num = parseInt(rawVal, 10);
      if (!isNaN(num)) {
        let val = num;
        if (val < min) val = min;
        if (val > max) val = max;
        onChange(val);
      }
    }
  };

  const handleBlur = () => {
    if (localVal === '' || isNaN(parseInt(localVal, 10))) {
      onChange(-1);
    }
  };

  const handleSliderChange = (vals: number[]) => {
    onChange(vals[0]);
  };

  const sliderValue = value === -1 ? min : value;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <span className="flex items-center gap-1 text-xs font-semibold text-slate-400">
        Seed
        <TooltipProvider delayDuration={100}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="w-3.5 h-3.5 text-slate-500 cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50">
              输入种子数，-1 表示随机种子
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </span>
      <div className="flex items-center gap-3 w-full">
        {/* Slider */}
        <div className="flex-1 min-w-0 py-2">
          <Slider
            value={[sliderValue]}
            min={min}
            max={max}
            step={step}
            onValueChange={handleSliderChange}
            className="w-full animate-none"
          />
        </div>

        {/* Display value input */}
        <input
          type="text"
          value={localVal}
          onChange={handleInputChange}
          onBlur={handleBlur}
          className="bg-slate-900 border border-white/10 rounded-lg text-white text-xs h-9 w-16 text-center focus:outline-none focus:border-purple-500 transition-colors shrink-0"
        />

        {/* Reset / Broom Button */}
        <button
          type="button"
          onClick={() => onChange(-1)}
          className="flex items-center justify-center bg-slate-900 border border-white/10 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white h-9 w-9 shrink-0 transition-colors"
          title="随机种子"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const AdditionalSettingsSelector: React.FC = () => {
  const { schema, formData, setEnumField, setSwitchField, uiState } = usePlaygroundStore();
  const [isOpen, setIsOpen] = useState(false);

  const activeLayoutId = uiState.activeLayoutId;
  const additionalSettingsPayload = schema?.payloads?.find(
    (p: any) => p.component === 'additional_settings' && isComponentVisible(p, activeLayoutId)
  );
  const additionalSettingsConfig = additionalSettingsPayload?.config;

  if (!additionalSettingsConfig || additionalSettingsConfig.forbidden_display) return null;

  const components = additionalSettingsConfig.components || [];
  const visibleComponents = components.filter(
    (comp: any) => comp?.config && !comp.config.forbidden_display
  );

  if (visibleComponents.length === 0) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-2 px-4 h-[38px] rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 whitespace-nowrap">
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-slate-500" />
          <span className="leading-none truncate text-xs">高级选项</span>
          <ChevronDown className="w-4 h-4 opacity-50 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-4 rounded-2xl bg-black border border-white/20 shadow-2xl z-50 text-white flex flex-col gap-4">
        {visibleComponents.map((comp: any) => {
          const label =
            comp.label ||
            comp.config?.label ||
            comp.config?.display_name ||
            FIELD_LABELS[comp.name] ||
            comp.name;
          const currentVal = (formData as any)[comp.name]?.value ?? comp.config.default_value;

          if (comp.type === 'enums') {
            const options = comp.config.options || [];
            return (
              <div key={comp.name} className="flex flex-col gap-1.5 w-full">
                <span className="text-xs font-semibold text-slate-400">{label}</span>
                <Select
                  value={String(currentVal)}
                  onValueChange={val => {
                    const parsed =
                      comp.config.data_type === 'int'
                        ? parseInt(val, 10)
                        : comp.config.data_type === 'double'
                          ? parseFloat(val)
                          : val;
                    setEnumField(comp.name, parsed);
                  }}
                >
                  <SelectTrigger className="w-full bg-slate-900 border-white/10 text-white text-xs rounded-lg h-9">
                    <SelectValue placeholder="请选择" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white text-xs">
                    {options.map((opt: any) => (
                      <SelectItem key={String(opt)} value={String(opt)}>
                        {String(opt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          if (comp.type === 'switch') {
            return (
              <div key={comp.name} className="flex items-center justify-between py-1 w-full">
                <span className="flex items-center gap-1 text-xs font-semibold text-slate-400">
                  {label}
                  {comp.config.tooltip && (
                    <TooltipProvider delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-slate-500 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="bg-slate-800 text-white rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50">
                          {comp.config.tooltip}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setSwitchField(comp.name, !currentVal)}
                  className={`relative w-[36px] h-[20px] rounded-full transition-colors shrink-0 ${
                    currentVal ? 'bg-purple-600' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-[2px] w-[16px] h-[16px] rounded-full bg-white transition-transform ${
                      currentVal ? 'left-[18px]' : 'left-[2px]'
                    }`}
                  />
                </button>
              </div>
            );
          }

          if (comp.type === 'seed') {
            return (
              <SeedField
                key={comp.name}
                name={comp.name}
                config={comp.config}
                value={Number(currentVal)}
                onChange={val => setEnumField(comp.name, val)}
              />
            );
          }

          return null;
        })}
      </PopoverContent>
    </Popover>
  );
};
