'use client';

import React from 'react';
import { Proportions } from 'lucide-react';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  ResolutionKitWidget,
  RatioVisualizer,
  SparkleIcon,
} from '../../widgets/ResolutionKitWidget';
import type { ImageResolutionOption, RatioSizeOption } from '../../types';
import { isComponentVisible } from '../../utils/materials';

export const ResolutionSelector: React.FC = () => {
  const {
    schema,
    formData,
    setImageResolutionKit,
    setVideoResolutionKit,
    setCustomImageSize,
    setImageDimensionsWithRatio,
    uiState,
  } = usePlaygroundStore();

  const activeLayoutId = uiState.activeLayoutId;

  const imageResKitConfig = schema?.payloads?.find(
    (p: any) => p.component === 'image_resolution_kit' && isComponentVisible(p, activeLayoutId)
  )?.config;
  const videoResKitConfig = schema?.payloads?.find(
    (p: any) => p.component === 'video_resolution_kit' && isComponentVisible(p, activeLayoutId)
  )?.config;
  const resKitConfig = imageResKitConfig || videoResKitConfig;

  if (!resKitConfig || resKitConfig.forbidden_display) return null;

  const opts = resKitConfig.options as ImageResolutionOption[] | undefined;
  const defaults = resKitConfig.default_values;
  const firstOpt = opts?.[0];

  const isCustomMode = imageResKitConfig && formData.image_resolution_kit?.ratio === undefined;
  const resResolutionValue = imageResKitConfig
    ? (formData.image_resolution_kit?.resolution ?? defaults?.resolution ?? firstOpt?.value)
    : (formData.video_resolution_kit?.resolution ?? defaults?.resolution ?? firstOpt?.value);
  const activeBucket = opts?.find((o: any) => o.value === resResolutionValue) ?? firstOpt;
  const resRatioValue = imageResKitConfig
    ? (formData.image_resolution_kit?.ratio ??
      defaults?.ratio ??
      activeBucket?.ratio_sizes?.[0]?.value ??
      '')
    : (formData.video_resolution_kit?.ratio ??
      defaults?.ratio ??
      activeBucket?.ratio_sizes?.[0]?.value ??
      '');
  const resResolutionLabel =
    opts?.find((o: any) => o.value === resResolutionValue)?.label ?? resResolutionValue;
  const resRatioLabel = isCustomMode
    ? `${formData.image_resolution_kit?.width ?? 'W'}:${formData.image_resolution_kit?.height ?? 'H'}`
    : (activeBucket?.ratio_sizes?.find((r: RatioSizeOption) => r.value === resRatioValue)?.label ??
      resRatioValue);
  const resRatioVisual =
    isCustomMode && formData.image_resolution_kit?.width && formData.image_resolution_kit?.height
      ? `${formData.image_resolution_kit.width}:${formData.image_resolution_kit.height}`
      : resRatioValue;

  return (
    <Popover>
      <TooltipProvider delayDuration={120}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 whitespace-nowrap"
              >
                <span className="flex items-center gap-1.5">
                  {isCustomMode ? (
                    <Proportions className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  ) : activeBucket?.ratio_sizes?.find(
                      (r: RatioSizeOption) => r.value === resRatioValue && r.auto
                    ) ? (
                    <SparkleIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  ) : (
                    <RatioVisualizer ratio={resRatioVisual} className="shrink-0" />
                  )}
                  <span className="whitespace-nowrap text-xs">{resRatioLabel}</span>
                  <span className="w-px h-3.5 bg-white/20 shrink-0" />
                  <span className="whitespace-nowrap text-xs">{resResolutionLabel}</span>
                </span>
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="center"
            className="bg-slate-800 text-white dark:bg-slate-700 rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50"
          >
            分辨率
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700" />
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent
        align="start"
        className="p-4 rounded-2xl shadow-xl w-auto bg-black border border-white/20 z-50"
      >
        <ResolutionKitWidget
          schema={resKitConfig}
          resolution={
            imageResKitConfig
              ? formData.image_resolution_kit?.resolution
              : formData.video_resolution_kit?.resolution
          }
          ratio={
            imageResKitConfig
              ? formData.image_resolution_kit?.ratio
              : formData.video_resolution_kit?.ratio
          }
          width={formData.image_resolution_kit?.width}
          height={formData.image_resolution_kit?.height}
          audioGeneration={formData.video_resolution_kit?.audio_generation}
          onChangeOption={(res, rat) => {
            if (imageResKitConfig) setImageResolutionKit(res, rat, imageResKitConfig.options);
            else if (videoResKitConfig) {
              setVideoResolutionKit(
                res,
                rat ?? '1:1',
                formData.video_resolution_kit?.audio_generation
              );
            }
          }}
          onAudioGenerationChange={
            videoResKitConfig
              ? enabled =>
                  setVideoResolutionKit(
                    formData.video_resolution_kit?.resolution ??
                      videoResKitConfig.default_values?.resolution ??
                      videoResKitConfig.options?.[0]?.value ??
                      '',
                    formData.video_resolution_kit?.ratio ??
                      videoResKitConfig.default_values?.ratio ??
                      videoResKitConfig.options?.[0]?.ratio_sizes?.[0]?.value ??
                      '1:1',
                    enabled
                  )
              : undefined
          }
          onCustomSizeChange={setCustomImageSize}
          onLockedDimensionChange={
            imageResKitConfig
              ? (w, h) =>
                  setImageDimensionsWithRatio(
                    formData.image_resolution_kit?.resolution ?? '',
                    formData.image_resolution_kit?.ratio ?? '1:1',
                    w,
                    h
                  )
              : undefined
          }
        />
      </PopoverContent>
    </Popover>
  );
};
