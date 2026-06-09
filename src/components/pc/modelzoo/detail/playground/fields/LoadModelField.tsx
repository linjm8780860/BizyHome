'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { TrdApiInputParam } from '@/services/modelzooService';
import { X, Plus, Box, Info, Loader2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import BillingDimIcon from './BillingDimIcon';
import SelectDialog from '@/components/pc/dialog/SelectDialog';
import { LoadModelSelectConfig } from '@/components/pc/dialog/configs/LoadModelSelectConfig';
import { ActionType } from '@/components/pc/dialog/configs/BaseConfig';
import { clientFetch } from '@/utils/clientFetch';
import { getResourceTagStyle } from '@/utils/enums';
import VTooltip from '@/components/pc/models/vTooltip';

interface FieldProps {
  param: TrdApiInputParam;
  value: any;
  error: string | undefined;
  onChange: (name: string, value: any) => void;
  onError: (name: string, error: string) => void;
}

interface ModelItem {
  id: number;
  name: string;
  cover_url: string;
  base_model: string;
  categoryType: string;
  version: string;
}

export default function LoadModelField({ param, value, error, onChange, onError }: FieldProps) {
  const { variable_name, field_label, field_options, field_tooltip, required } = param;

  const minModels = Number(field_options?.min_models || 0);
  const maxModels = Number(field_options?.max_models || 99);
  const allowedModelTypes = field_options?.allowed_model_types || [];
  const allowedBaseModels = field_options?.allowed_base_models || [];

  const [selectedModels, setSelectedModels] = useState<ModelItem[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPreloading, setIsPreloading] = useState(false);

  const modelConfig = useMemo(() => {
    const config = new LoadModelSelectConfig();
    config.setConstraints(allowedModelTypes, allowedBaseModels);
    return config;
  }, [allowedModelTypes, allowedBaseModels]);

  // Sync value (modelVersionId array) to rich details
  useEffect(() => {
    const rawIds = Array.isArray(value) ? value : value ? [value] : [];
    const modelVersionIds = rawIds.map(Number).filter(id => !isNaN(id));

    if (modelVersionIds.length === 0) {
      setSelectedModels([]);
      return;
    }

    const currentIds = selectedModels.map(m => m.id);
    const isMatching =
      modelVersionIds.every(id => currentIds.includes(id)) &&
      selectedModels.length === modelVersionIds.length;

    if (isMatching) return;

    // Fetch details for missing models
    const preloadModelDetails = async () => {
      setIsPreloading(true);
      try {
        const promises = modelVersionIds.map(async (id: number) => {
          const cached = selectedModels.find(m => m.id === id);
          if (cached) return cached;

          const res = await clientFetch(`/x/v1/bizy_models/versions/${id}`);
          if (res?.data) {
            const version = res.data;
            const modelName = version.bizy_model?.name || '未命名模型';
            return {
              id: Number(version.id),
              name: version.file_name || modelName,
              cover_url:
                version.cover_image || version.thumbnail || version.bizy_model?.cover_url || '',
              base_model: version.base_model || version.bizy_model?.base_model || '',
              categoryType: version.bizy_model?.type || 'Other',
              version: version.version_name || version.name || 'v1.0',
            };
          }
          return null;
        });

        const results = await Promise.all(promises);
        const validResults = results.filter(Boolean) as ModelItem[];
        setSelectedModels(validResults);
      } catch (e) {
        console.error('Failed to preload model version details:', e);
      } finally {
        setIsPreloading(false);
      }
    };

    preloadModelDetails();
  }, [value]);

  const updateValue = useCallback(
    (nextModels: ModelItem[]) => {
      const nextIds = nextModels.map(m => m.id);
      onChange(variable_name, nextIds);

      // Validate constraints
      if (required && nextIds.length === 0) {
        onError(variable_name, '此字段为必填');
      } else if (minModels > 0 && nextIds.length < minModels) {
        onError(variable_name, `至少选择 ${minModels} 个模型`);
      } else if (maxModels > 0 && nextIds.length > maxModels) {
        onError(variable_name, `最多选择 ${maxModels} 个模型`);
      } else {
        onError(variable_name, '');
      }
    },
    [variable_name, required, minModels, maxModels, onChange, onError]
  );

  const openDialog = async () => {
    if (isLoading || isPreloading) return;
    setIsLoading(true);
    try {
      // 约束已通过 setConstraints 存储在子类私有字段中，
      // 此处 initialize 传空对象即可（不影响约束）
      await modelConfig.initialize({});
      setDialogOpen(true);
    } catch (e) {
      console.error('Failed to initialize model select configuration:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (result: any) => {
    if (result.actionType === ActionType.APPLY_WIDGET) {
      const modelName = result.data?.model;
      const modelVersionId = result.data?.version?.id ? Number(result.data.version.id) : undefined;
      const thumbnail =
        result.data?.version?.thumbnail ||
        result.data?.thumbnail ||
        result.data?.version?.cover_image ||
        result.data?.cover_image ||
        result.data?.version?.cover_urls?.[0];

      const modelInfo = result.data?.model_info;

      if (modelVersionId !== undefined && !isNaN(modelVersionId)) {
        // Prevent duplicate versions selection
        const isDuplicate = selectedModels.some(m => m.id === modelVersionId);
        if (isDuplicate) {
          onError(variable_name, '请勿重复添加相同的模型');
          setDialogOpen(false);
          return;
        }

        const newModel: ModelItem = {
          id: modelVersionId,
          name: result.data?.version?.file_name || modelName || '未命名模型',
          cover_url: thumbnail || '',
          base_model:
            modelInfo?.base_model || result.data?.version?.base_model || modelInfo?.tags?.[0] || '',
          categoryType: modelInfo?.type || 'Other',
          version: result.data?.version?.version_name || result.data?.version?.name || 'v1.0',
        };

        const nextModels = [...selectedModels, newModel];
        setSelectedModels(nextModels);
        updateValue(nextModels);
      }
    }
    setDialogOpen(false);
  };

  const handleRemove = (id: number) => {
    const nextModels = selectedModels.filter(m => m.id !== id);
    setSelectedModels(nextModels);
    updateValue(nextModels);
  };

  const canAddMore = selectedModels.length < maxModels;

  return (
    <div className="relative bg-slate-900 rounded-[8px] p-[16px_12px] flex flex-col gap-[16px] border border-transparent">
      {/* Title Header */}
      <div className="flex items-center gap-[10px] h-[24px] px-[4px]">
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

        {isPreloading && <Loader2 className="w-[14px] h-[14px] text-slate-400 animate-spin ml-2" />}
      </div>

      {/* Selected Models List with custom scrollbar */}
      {selectedModels.length > 0 && (
        <div className="max-h-[300px] overflow-y-auto scrollbar-custom pr-1 flex flex-col gap-3">
          {selectedModels.map(model => {
            const tagStyle = getResourceTagStyle(model.categoryType);
            return (
              <div
                key={model.id}
                className="group relative bg-[#0f172a] border border-[#334155] p-3 rounded-xl flex items-center justify-between transition-all hover:bg-[#1e293b] hover:border-[#475569]"
              >
                <div className="flex gap-4 items-center min-w-0 flex-1">
                  <div className="w-14 h-14 rounded-lg bg-white/5 flex-shrink-0 overflow-hidden relative border border-white/5">
                    {model.cover_url ? (
                      <img
                        src={model.cover_url}
                        alt={model.name}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <Box className="w-6 h-6 text-white/20 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  <div className="flex flex-col justify-center min-w-0 pr-[40px]">
                    <VTooltip content={model.name}>
                      <h4 className="text-sm font-medium text-white truncate mb-1 pr-2">
                        {model.name}
                      </h4>
                    </VTooltip>
                    <div className="flex items-center gap-2">
                      {model.version && (
                        <VTooltip content={model.version}>
                          <span className="text-[10px] bg-[#7c3aed] text-white px-1.5 py-0.5 rounded-sm font-medium max-w-[120px] truncate block">
                            {model.version}
                          </span>
                        </VTooltip>
                      )}
                      {model.base_model && (
                        <VTooltip content={model.base_model}>
                          <span className="text-[10px] bg-[#334155] text-white/70 px-1.5 py-0.5 rounded-sm font-medium max-w-[120px] truncate block">
                            {model.base_model}
                          </span>
                        </VTooltip>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  {model.categoryType && (
                    <div
                      className="text-[10px] px-2.5 py-0.5 rounded-full font-medium text-white"
                      style={tagStyle}
                    >
                      {model.categoryType}
                    </div>
                  )}
                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleRemove(model.id)}
                    className="p-1 rounded bg-[#1e293b] hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors border border-slate-700 hover:border-red-500/30"
                    title="移除模型"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dashed Add Button */}
      {canAddMore && (
        <button
          type="button"
          onClick={openDialog}
          disabled={isLoading || isPreloading}
          className="border-2 border-dashed border-slate-700 hover:border-purple-600 rounded-xl p-4 flex items-center justify-center cursor-pointer text-slate-400 hover:text-white hover:bg-purple-600/5 transition-all text-sm font-medium"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin text-purple-500" />
          ) : (
            <Plus className="w-4 h-4 mr-2 text-slate-500 group-hover:text-white" />
          )}
          点击此处添加模型
        </button>
      )}

      {/* Summary Footer */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-[4px]">
        <div>
          {allowedModelTypes.length > 0 && (
            <span className="block truncate max-w-[300px]">
              限制类型: {allowedModelTypes.join(', ')}
            </span>
          )}
        </div>
        <div>
          <span>
            {selectedModels.length} / {maxModels} (最少: {minModels})
          </span>
        </div>
      </div>

      {/* Error Message */}
      {error && <span className="text-[12px] text-red-400 px-[4px]">{error}</span>}

      {/* Select Dialog Popup */}
      {dialogOpen && (
        <SelectDialog
          open={dialogOpen}
          widgetType="model"
          dialogConfig={{}}
          config={modelConfig}
          onSelect={handleSelect}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </div>
  );
}
