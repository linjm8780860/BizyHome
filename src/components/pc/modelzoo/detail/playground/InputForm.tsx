'use client';

import React, { useCallback } from 'react';
import { TrdApiInputParam } from '@/services/modelzooService';
import CustomTextField from './fields/CustomTextField';
import ComboField from './fields/ComboField';
import MediaUploadField from './fields/MediaUploadField';
import SliderField from './fields/SliderField';
import NumberField from './fields/NumberField';
import SeedField from './fields/SeedField';
import BooleanField from './fields/BooleanField';
import ImageSizeField from './fields/ImageSizeField';
import LoadModelField from './fields/LoadModelField';
import { hasValuesOptions } from './validateField';

interface InputFormProps {
  inputParams: TrdApiInputParam[];
  formValues: Record<string, any>;
  formErrors: Record<string, string>;
  onChange: (name: string, value: any) => void;
  onErrorsChange: (errorsOrUpdater: any) => void;
}

function renderField(
  param: TrdApiInputParam,
  value: any,
  error: string | undefined,
  onChange: (name: string, value: any) => void,
  onError: (name: string, error: string) => void,
  allValues: Record<string, any>,
  allParams: TrdApiInputParam[]
) {
  const commonProps = { param, value, error, onChange, onError };

  switch (param.field_type) {
    case 'combo':
      return (
        <ComboField
          key={param.variable_name}
          {...commonProps}
          allValues={allValues}
          allParams={allParams}
        />
      );
    case 'customtext':
      return hasValuesOptions(param) ? (
        <ComboField
          key={param.variable_name}
          {...commonProps}
          allValues={allValues}
          allParams={allParams}
        />
      ) : (
        <CustomTextField key={param.variable_name} {...commonProps} />
      );
    case 'images':
    case 'videos':
    case 'audios':
      return <MediaUploadField key={param.variable_name} {...commonProps} />;
    case 'slider':
    case 'slides':
      return <SliderField key={param.variable_name} {...commonProps} />;
    case 'number':
      return <NumberField key={param.variable_name} {...commonProps} />;
    case 'seed':
      return <SeedField key={param.variable_name} {...commonProps} />;
    case 'boolean':
      return <BooleanField key={param.variable_name} {...commonProps} />;
    case 'image_size':
      return <ImageSizeField key={param.variable_name} {...commonProps} />;
    case 'load_model':
      return <LoadModelField key={param.variable_name} {...commonProps} />;
    default:
      return hasValuesOptions(param) ? (
        <ComboField
          key={param.variable_name}
          {...commonProps}
          allValues={allValues}
          allParams={allParams}
        />
      ) : (
        <CustomTextField key={param.variable_name} {...commonProps} />
      );
  }
}

export default function InputForm({
  inputParams,
  formValues,
  formErrors,
  onChange,
  onErrorsChange,
}: InputFormProps) {
  const handleError = useCallback(
    (name: string, error: string) => {
      onErrorsChange((prev: Record<string, string>) => {
        if (error) return { ...prev, [name]: error };
        const next = { ...prev };
        delete next[name];
        return next;
      });
    },
    [onErrorsChange]
  );

  return (
    <div className="flex flex-col gap-[20px] ">
      {inputParams.map(param =>
        renderField(
          param,
          formValues[param.variable_name],
          formErrors[param.variable_name],
          onChange,
          handleError,
          formValues,
          inputParams
        )
      )}
    </div>
  );
}
