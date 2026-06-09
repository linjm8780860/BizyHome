import React from 'react';
import { ImageResolutionKitSchema, VideoResolutionKitSchema } from '../types';
import { cn } from '@/lib/utils';
import { Info, Link2, Unlink2 } from 'lucide-react';
import { useWidgetBase } from '../hooks/useWidgetBase';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DimensionInput } from '../components/DimensionInput';
import { RatioVisualizer, SparkleIcon } from '../components/RatioVisualizer';

export interface ResolutionKitWidgetProps {
  /**
   * 既可能是 Image 也可能是 Video，取决于有没有 size_customizer 这种配置
   * 作为统一的 kit，可以通过泛型或者any接纳。这里用强类型定义
   */
  schema: ImageResolutionKitSchema | VideoResolutionKitSchema;

  // 受控数据：当前选定的分辨率与比例标识
  resolution?: string;
  ratio?: string; // e.g. "1:1" | "auto" | undefined(如果是完全自定义)

  // 当处于带宽高自定义支持的情景下：
  width?: number | string;
  height?: number | string;
  audioGeneration?: boolean;

  // 回调：rt 为 undefined 表示解锁到自定义模式
  onChangeOption: (res: string, rt: string | undefined) => void;
  onAudioGenerationChange?: (enabled: boolean) => void;
  // 解锁时输入具体宽高
  onCustomSizeChange?: (w: number | string, h: number | string) => void;
  // 锁定时修改 W/H，按比例联动另一边
  onLockedDimensionChange?: (w: number | string, h: number | string) => void;

  className?: string;
  widgetId?: string;
}

export const ResolutionKitWidget: React.FC<ResolutionKitWidgetProps> = ({
  schema,
  resolution,
  ratio,
  width = '',
  height = '',
  audioGeneration,
  onChangeOption,
  onAudioGenerationChange,
  onCustomSizeChange,
  onLockedDimensionChange,
  className,
  widgetId = 'resolution_kit',
}) => {
  const { options, default_values } = schema;
  const currentResolution = resolution ?? default_values.resolution;
  const currentRatio = ratio;

  // 1. 获取当前主辨率选项块 (比如 2K 所有的配置内容)
  const activeOptBucket = options.find(o => o.value === currentResolution) || options[0];

  // 2. 检查这块分辨率下是否支持【尺寸自定义】(通常只有 ImageResolutionOption 才带有这个字段)
  const imageOpt = activeOptBucket as any;
  const isCustomizable = !!imageOpt.size_customizer?.enable;
  const customizerRules = imageOpt.size_customizer || null;

  // 逻辑派生：当前是否处于“自定义锁匙被解开”的模式？
  // 按照文档：“没有 ratio 视为自定义宽高，比例按钮被禁用”
  const isCustomMode = isCustomizable && currentRatio === undefined;

  const rawRatioList = activeOptBucket.ratio_sizes || [];

  const isAutoMode =
    currentRatio != null && !!rawRatioList.find(r => r.value === currentRatio && r.auto);

  //计算单个比例项的“宽/高”数值，用于排序（从大到小）：
  const parseRatioValue = (opt: { value: string; width?: number; height?: number }): number => {
    if (opt.width && opt.height) {
      const w = Number(opt.width);
      const h = Number(opt.height);
      if (w > 0 && h > 0) return w / h;
    }
    // 从 value 字符串解析（如 "2:3" → 2/3）
    if (typeof opt.value === 'string' && opt.value.includes(':')) {
      const [w, h] = opt.value.split(':').map(Number);
      if (w > 0 && h > 0) return w / h;
    }
    return 0;
  };

  const ratioList = [...rawRatioList].sort((a, b) => {
    if (a.auto) return -1;
    if (b.auto) return 1;
    return parseRatioValue(b) - parseRatioValue(a);
  });
  const hasRatioOptions = ratioList.length > 0;
  const singleSegmentWidth = 140;
  const ratioBtnWidth = 57;
  const groupExtraWidth = 4;
  const getSegmentGroupWidth = (buttonWidths: number[]) => {
    if (buttonWidths.length === 0) return 0;
    if (buttonWidths.length === 1) {
      return Math.max(singleSegmentWidth, buttonWidths[0]) + groupExtraWidth;
    }
    return buttonWidths.reduce((total, width) => total + width, 0) + groupExtraWidth;
  };
  const getSegmentGridStyle = (buttonCount: number): React.CSSProperties | undefined => {
    if (buttonCount <= 0) return undefined;
    if (buttonCount === 1) {
      return {
        gridTemplateColumns: `${singleSegmentWidth}px`,
        justifyContent: 'center',
      };
    }
    return {
      gridTemplateColumns: `repeat(${buttonCount}, minmax(0, 1fr))`,
    };
  };
  const ratioGroupWidth = hasRatioOptions
    ? getSegmentGroupWidth(ratioList.map(() => ratioBtnWidth))
    : 0;
  const resolutionButtonWidths = options.map(opt =>
    Math.max(52, String(opt.label || opt.value).length * 14 + 18)
  );
  const resolutionGroupWidth = getSegmentGroupWidth(resolutionButtonWidths);
  const dimensionGroupWidth = isCustomizable ? 248 : 0;
  const videoAudioConfig = (schema as VideoResolutionKitSchema).audio_generation;
  // visiable（后端拼写）为 false 时隐藏该区块，缺省不填默认显示
  const showAudioGeneration = !!videoAudioConfig && videoAudioConfig.visiable !== false;
  const currentAudioGeneration =
    audioGeneration ??
    (schema as VideoResolutionKitSchema).default_values?.audio_generation ??
    false;
  const audioGenerationGroupWidth = showAudioGeneration
    ? getSegmentGroupWidth([singleSegmentWidth, singleSegmentWidth])
    : 0;
  const outerMinWidthPx = Math.max(
    ratioGroupWidth,
    resolutionGroupWidth,
    dimensionGroupWidth,
    audioGenerationGroupWidth
  );
  const firstNonAutoRatio = ratioList.find(r => !r.auto)?.value || '1:1';

  // 锁定时按比例计算另一边
  const calcLinkedDimensions = (
    ratioStr: string,
    newW?: number,
    newH?: number
  ): { w: number; h: number } => {
    const [rw, rh] = ratioStr.split(':').map(Number);
    const aspect = rw / rh;
    if (newW != null && !Number.isNaN(newW)) {
      return { w: newW, h: Math.round(newW / aspect) };
    }
    if (newH != null && !Number.isNaN(newH)) {
      return { w: Math.round(newH * aspect), h: newH };
    }
    return { w: 0, h: 0 };
  };

  const isLockedWithRatio = hasRatioOptions && !isCustomMode && !isAutoMode;
  const inputsDisabled = isAutoMode;

  const applyClampOnBlur = (
    changed: 'w' | 'h',
    rawVal: number
  ): { w: number; h: number } | null => {
    if (!customizerRules) return null;
    const { min_width, max_width, min_height, max_height, min_length, max_length } =
      customizerRules;
    const minW = min_width ?? min_length ?? 0;
    const maxW = max_width ?? max_length ?? Infinity;
    const minH = min_height ?? min_length ?? 0;
    const maxH = max_height ?? max_length ?? Infinity;
    let w: number;
    let h: number;
    if (changed === 'w') {
      w = Math.max(minW, Math.min(maxW, rawVal));
      if (isLockedWithRatio && currentRatio) {
        ({ w, h } = calcLinkedDimensions(currentRatio, w));
        if (h > maxH) {
          h = maxH;
          ({ w } = calcLinkedDimensions(currentRatio, undefined, h));
          w = Math.max(minW, Math.min(maxW, w));
        } else if (h < minH) {
          h = minH;
          ({ w } = calcLinkedDimensions(currentRatio, undefined, h));
          w = Math.max(minW, Math.min(maxW, w));
        }
      } else {
        const hNum = Number(height);
        h = Number.isNaN(hNum) ? minH : Math.max(minH, Math.min(maxH, hNum));
      }
    } else {
      h = Math.max(minH, Math.min(maxH, rawVal));
      if (isLockedWithRatio && currentRatio) {
        ({ w, h } = calcLinkedDimensions(currentRatio, undefined, h));
        if (w > maxW) {
          w = maxW;
          ({ h } = calcLinkedDimensions(currentRatio, w));
          h = Math.max(minH, Math.min(maxH, h));
        } else if (w < minW) {
          w = minW;
          ({ h } = calcLinkedDimensions(currentRatio, w));
          h = Math.max(minH, Math.min(maxH, h));
        }
      } else {
        const wNum = Number(width);
        w = Number.isNaN(wNum) ? minW : Math.max(minW, Math.min(maxW, wNum));
      }
    }
    return { w, h };
  };

  // 需要校验 W/H 的场景：自定义模式 或 无 ratio 配置的自由模式
  const needsSizeValidation = (isCustomMode || !hasRatioOptions) && customizerRules;

  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => true,
      isValid: () => {
        if (needsSizeValidation) {
          const wNum = Number(width);
          const hNum = Number(height);
          if (!wNum || !hNum) return { valid: false, message: '请填写自定义画面宽高' };

          // Width validation
          const minW = customizerRules.min_width ?? customizerRules.min_length;
          const maxW = customizerRules.max_width ?? customizerRules.max_length;
          if (minW && wNum < minW) {
            return {
              valid: false,
              message: `画面宽度不能小于 ${minW}px`,
            };
          }
          if (maxW && wNum > maxW) {
            return {
              valid: false,
              message: `画面宽度不能大于 ${maxW}px`,
            };
          }

          // Height validation
          const minH = customizerRules.min_height ?? customizerRules.min_length;
          const maxH = customizerRules.max_height ?? customizerRules.max_length;
          if (minH && hNum < minH) {
            return {
              valid: false,
              message: `画面高度不能小于 ${minH}px`,
            };
          }
          if (maxH && hNum > maxH) {
            return {
              valid: false,
              message: `画面高度不能大于 ${maxH}px`,
            };
          }

          if (customizerRules.max_pixel_num && wNum * hNum > customizerRules.max_pixel_num) {
            return { valid: false, message: `画面总像素数已经超出允许的最大值` };
          }
        }
        return { valid: true };
      },
    },
    [needsSizeValidation, customizerRules, width, height]
  );

  if (schema.forbidden_display) return null;

  const fieldTitleClass = 'text-xs font-medium text-slate-500 dark:text-slate-400 mb-2';

  return (
    <div
      className={cn('flex flex-col gap-4', className)}
      style={outerMinWidthPx ? { minWidth: outerMinWidthPx } : undefined}
    >
      <div className="space-y-4">
        {/* 1. 选择比例 */}
        {hasRatioOptions && (
          <div>
            <div className={fieldTitleClass}>选择比例</div>
            <div className="flex w-full bg-slate-100/80 p-[1px] rounded-[10px] dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80">
              <div className="grid w-full" style={getSegmentGridStyle(ratioList.length)}>
                {ratioList.map(rat => {
                  const isSel = !isCustomMode && currentRatio === rat.value;
                  const isAuto = !!rat.auto;
                  return (
                    <button
                      key={`ratio-${rat.value}`}
                      type="button"
                      onClick={() => onChangeOption(currentResolution, rat.value)}
                      className={cn(
                        'w-full flex flex-col items-center justify-center py-1.5 px-0.5 rounded-[10px] text-xs font-medium transition-all duration-300 min-w-[47px]',
                        isSel
                          ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                      )}
                    >
                      <span className="h-[20px] flex items-center justify-center shrink-0 mb-0.5">
                        {isAuto ? (
                          <SparkleIcon className="w-4 h-4 text-amber-500" />
                        ) : (
                          <RatioVisualizer ratio={rat.value} active={isSel} />
                        )}
                      </span>
                      <span className={cn('scale-90 truncate', isSel ? 'font-bold' : '')}>
                        {rat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 2. 选择分辨率 */}
        <div>
          <div className={fieldTitleClass}>选择分辨率</div>
          <div className="flex w-full bg-slate-100/80 p-[1px] rounded-[10px] dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80">
            <div className="grid w-full" style={getSegmentGridStyle(options.length)}>
              {options.map(opt => {
                const isSel = currentResolution === opt.value;
                return (
                  <button
                    key={`res-${opt.value}`}
                    type="button"
                    onClick={() => onChangeOption(opt.value, currentRatio)}
                    className={cn(
                      'w-full min-w-0 px-2 py-2 text-xs font-semibold rounded-[10px] transition-all duration-300 truncate',
                      isSel
                        ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {showAudioGeneration && (
          <div>
            <div className="mb-2 flex items-center gap-1.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                同时生成声音
              </div>
              {videoAudioConfig?.tooltip && (
                <TooltipProvider delayDuration={120}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center text-slate-400 hover:text-slate-300"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-slate-800 text-white border-slate-700">
                      {videoAudioConfig.tooltip}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className="flex w-full bg-slate-100/80 p-[1px] rounded-[10px] dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80">
              <div className="grid w-full" style={getSegmentGridStyle(2)}>
                {[
                  { label: '开启', value: true },
                  { label: '关闭', value: false },
                ].map(option => {
                  const isSelected = currentAudioGeneration === option.value;
                  return (
                    <button
                      key={`audio-generation-${String(option.value)}`}
                      type="button"
                      onClick={() => onAudioGenerationChange?.(option.value)}
                      className={cn(
                        'w-full min-w-0 px-2 py-2 text-xs font-semibold rounded-[10px] transition-all duration-300 truncate',
                        isSelected
                          ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.05)] dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. 尺寸（W/H 输入） */}
        {isCustomizable && (
          <div>
            <div className={fieldTitleClass}>尺寸</div>
            <div className="flex flex-nowrap items-center gap-1 w-full">
              <div className="flex-1 min-w-0">
                <DimensionInput
                  label="W"
                  dimension="w"
                  value={width}
                  otherValue={height}
                  disabled={inputsDisabled}
                  min={customizerRules?.min_width}
                  max={customizerRules?.max_width}
                  customizerRules={customizerRules}
                  applyClampOnBlur={applyClampOnBlur}
                  isLockedWithRatio={isLockedWithRatio}
                  onLockedDimensionChange={onLockedDimensionChange}
                  onCustomSizeChange={onCustomSizeChange}
                />
              </div>

              {hasRatioOptions && (
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex shrink-0 self-center">
                        <button
                          type="button"
                          disabled={isAutoMode}
                          onClick={() => {
                            if (isCustomMode) {
                              onChangeOption(currentResolution, firstNonAutoRatio);
                            } else {
                              onChangeOption(currentResolution, undefined);
                            }
                          }}
                          className={cn(
                            'shrink-0 w-8 h-8 rounded-md flex items-center justify-center transition-colors self-center bg-transparent',
                            isAutoMode
                              ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-60'
                              : isCustomMode
                                ? 'text-amber-500 dark:text-amber-400'
                                : 'text-slate-400 dark:hover:text-amber-500'
                          )}
                        >
                          {isCustomMode ? (
                            <Unlink2 className="w-4 h-4" />
                          ) : (
                            <Link2 className="w-4 h-4" />
                          )}
                        </button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-slate-800 text-white border-slate-700">
                      {isAutoMode
                        ? '智能模式下不可切换'
                        : isCustomMode
                          ? '开启自动比例限制'
                          : '解除限制以自定义尺寸'}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}

              <div className="flex-1 min-w-0">
                <DimensionInput
                  label="H"
                  dimension="h"
                  value={height}
                  otherValue={width}
                  disabled={inputsDisabled}
                  min={customizerRules?.min_height}
                  max={customizerRules?.max_height}
                  customizerRules={customizerRules}
                  applyClampOnBlur={applyClampOnBlur}
                  isLockedWithRatio={isLockedWithRatio}
                  onLockedDimensionChange={onLockedDimensionChange}
                  onCustomSizeChange={onCustomSizeChange}
                />
              </div>

              <span className="text-xs text-slate-400 font-mono">PX</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export { RatioVisualizer, SparkleIcon } from '../components/RatioVisualizer';
