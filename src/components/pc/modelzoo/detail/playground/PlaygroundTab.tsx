'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
  ModelDetail,
  TrdApiInputParam,
  TrdApiRecordOutputs,
  TaskStatus,
} from '@/services/modelzooService';
import { useUserStore } from '@/store/userStore';
import { vConfirm } from '@/components/vConfirm';
import InputForm from './InputForm';
import { validateAll, validateField } from './validateField';
import ActionButtons from './ActionButtons';
import OutputPreview from './OutputPreview';
import { sanitizeFormValues, buildDefaultValues } from './formUtils';
import { usePriceFetch } from './usePriceFetch';

interface PlaygroundTabProps {
  detail: ModelDetail;
  inputParams: TrdApiInputParam[];
  isRunning: boolean;
  taskStatus: TaskStatus | null;
  currentOutputs: TrdApiRecordOutputs | null;
  rawTaskData: TaskStatus | null;
  outputsExample: Record<string, string[]>;
  onRun: (formValues: Record<string, any>) => void;
  onReset: () => void;
  onViewPrice: () => void;
}

export default function PlaygroundTab({
  detail,
  inputParams,
  isRunning,
  taskStatus,
  currentOutputs,
  rawTaskData,
  outputsExample,
  onRun,
  onReset,
  onViewPrice,
}: PlaygroundTabProps) {
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const { price, coinType, fetchPrice } = usePriceFetch(
    detail.endpoint,
    detail.billing_unit,
    inputParams
  );

  // 初始化表单默认值 & 获取初始价格
  useEffect(() => {
    const defaults = buildDefaultValues(inputParams);
    setFormValues(defaults);
    fetchPrice(defaults, true);
  }, [inputParams, fetchPrice]);

  // 表单值变化
  const handleFormChange = useCallback(
    (name: string, value: any) => {
      setFormValues(prev => {
        const next = { ...prev, [name]: value };

        setFormErrors(prevErrors => {
          const updated = { ...prevErrors };
          const changedParam = inputParams.find(p => p.variable_name === name);
          const targets =
            changedParam?.field_options?.dependencies?.map((d: any) => d.variable_name) || [];

          for (const param of inputParams) {
            const isChanged = param.variable_name === name;
            const isTarget = targets.includes(param.variable_name);
            const hasExistingError = !!prevErrors[param.variable_name];

            if (isChanged || isTarget || hasExistingError) {
              const err = validateField(param, next[param.variable_name], next, inputParams);
              if (err) {
                updated[param.variable_name] = err;
              } else {
                delete updated[param.variable_name];
              }
            }
          }
          return updated;
        });

        // 仅当改变的字段为计费维度时才请求价格
        const billingParam = inputParams.find(p => p.variable_name === name);
        if (billingParam?.billing_dim) {
          fetchPrice(next);
        }
        return next;
      });
    },
    [inputParams, fetchPrice]
  );

  // 表单校验错误变化
  const handleErrorsChange = useCallback((errorsOrUpdater: any) => {
    setFormErrors(prev => {
      const nextErrors =
        typeof errorsOrUpdater === 'function' ? errorsOrUpdater(prev) : errorsOrUpdater;
      return nextErrors;
    });
  }, []);

  // 运行
  const handleRun = useCallback(async () => {
    const errors = validateAll(inputParams, formValues);
    setFormErrors(errors);
    if (Object.values(errors).some(e => e)) return;

    if (detail.need_auth === 1) {
      const userAuth = useUserStore.getState().metadata?.auth;
      if (!userAuth) {
        const confirmed = await vConfirm('该模型需要实名认证后才可使用，是否前往认证？', {
          confirmText: '去认证',
          cancelText: '取消',
        });
        if (confirmed) {
          window.open('/pc/setting/authentication', '_blank');
        }
        return;
      }
    }

    onRun(sanitizeFormValues(formValues));
  }, [inputParams, formValues, onRun, detail.need_auth]);

  // 重置
  const handleReset = useCallback(() => {
    const defaults = buildDefaultValues(inputParams);
    setFormValues(defaults);
    setFormErrors({});
    fetchPrice(defaults);
    onReset();
  }, [inputParams, onReset, fetchPrice]);

  const isFormInvalid = Object.values(validateAll(inputParams, formValues)).some(e => e);
  const hasErrors = Object.values(formErrors).some(e => e) || isFormInvalid;

  const combinedErrors = { ...validateAll(inputParams, formValues), ...formErrors };
  const missingFields = inputParams
    .filter(p => !!combinedErrors[p.variable_name])
    .map(p => p.field_label || p.field_name || p.variable_name);

  return (
    <div className="flex gap-[24px] py-[16px]">
      <div className="relative flex min-h-[calc(100vh-120px)] w-1/4 min-w-[440px] flex-shrink-0 flex-col self-start rounded-[8px] border border-slate-900 bg-slate-950">
        <div className="px-[24px] pt-[16px] pb-[16px]">
          <InputForm
            inputParams={inputParams}
            formValues={formValues}
            formErrors={formErrors}
            onChange={handleFormChange}
            onErrorsChange={handleErrorsChange}
          />
        </div>
        <div className="sticky bottom-0 z-10 mt-auto rounded-b-[8px] bg-slate-950 px-[24px] pb-[28px] pt-[16px]">
          <ActionButtons
            isRunning={isRunning}
            price={price}
            coinType={coinType}
            hasErrors={hasErrors}
            missingFields={missingFields}
            billingUnit={detail.billing_unit}
            onRun={handleRun}
            onReset={handleReset}
            onViewPrice={onViewPrice}
          />
        </div>
      </div>

      <div className="flex-1 sticky top-[80px] h-[calc(100vh-120px)]">
        <OutputPreview
          taskStatus={taskStatus}
          outputs={currentOutputs}
          isRunning={isRunning}
          rawTaskData={rawTaskData}
          outputsExample={outputsExample}
        />
      </div>
    </div>
  );
}
