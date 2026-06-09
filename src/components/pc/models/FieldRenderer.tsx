import React from 'react';
import { ControllerRenderProps } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { FileInput } from './FileInput';
import { ImageUpload } from './ImageUpload';
import { SchemaField, FieldOption } from './JsonForm';

interface FieldRendererProps {
  field: SchemaField;
  fieldProps: ControllerRenderProps<any, any>;
  dynamicOptions: Record<string, FieldOption[]>;
  loadingOptions: Record<string, boolean>;
}

export function FieldRenderer({
  field,
  fieldProps,
  dynamicOptions,
  loadingOptions,
}: FieldRendererProps) {
  const { onChange, value, ...rest } = fieldProps;

  switch (field.type) {
    case 'input':
      return (
        <Input placeholder={field.placeholder} {...rest} value={value || ''} onChange={onChange} />
      );

    case 'numberInput':
      return (
        <Input
          type="number"
          placeholder={field.placeholder}
          min={field.min}
          max={field.max}
          step={field.step}
          {...rest}
          value={value === undefined ? '' : value}
          onChange={e => {
            const val = e.target.value;
            onChange(val === '' ? undefined : Number(val));
          }}
        />
      );

    case 'textarea':
      return (
        <Textarea
          placeholder={field.placeholder}
          {...rest}
          value={value || ''}
          onChange={onChange}
        />
      );

    case 'select':
      const options = field.optionsFrom
        ? dynamicOptions[field.optionsFrom] || []
        : field.options || [];

      const isLoading = field.optionsFrom ? loadingOptions[field.optionsFrom] : false;

      return (
        <Select disabled={isLoading} value={value || ''} onValueChange={onChange}>
          <SelectTrigger>
            <SelectValue placeholder={isLoading ? '加载中...' : field.placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options
              .filter(
                option => option.value !== '' && option.value !== null && option.value !== undefined
              )
              .map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      );

    case 'file':
      return (
        <FileInput
          type="file"
          accept={field.accept}
          onChange={e => {
            const file = e.target.files?.[0] || null;
            onChange(file);
          }}
        />
      );

    case 'imageUpload':
      return (
        <ImageUpload
          accept={field.accept || 'image/*'}
          onFileChange={file => {
            onChange(file);
          }}
          aspectRatio={field.aspectRatio || 'free'}
          maxSizeMB={field.maxSizeMB || 5}
        />
      );

    case 'uploadImage':
      return (
        <div className="flex flex-col gap-2">
          {value && (
            <div className="relative w-full h-40 mb-2">
              <img
                src={typeof value === 'string' ? value : URL.createObjectURL(value)}
                alt="上传预览"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <Input
            type="file"
            accept="image/*"
            onChange={e => {
              const file = e.target.files?.[0] || null;
              if (file) {
                onChange(file);
              }
            }}
          />
        </div>
      );

    case 'radio':
      const radioOptions = field.options || [];
      return (
        <RadioGroup value={value || ''} onValueChange={onChange}>
          {radioOptions.map(option => (
            <div key={option.value} className="flex items-center space-x-2">
              <RadioGroupItem value={option.value} id={`${field.id}-${option.value}`} />
              <Label htmlFor={`${field.id}-${option.value}`}>{option.label}</Label>
            </div>
          ))}
        </RadioGroup>
      );

    case 'checkbox':
      return (
        <div className="flex items-center space-x-2">
          <Checkbox checked={!!value} onCheckedChange={onChange} id={field.id} />
        </div>
      );

    case 'switch':
      return <Switch checked={!!value} onCheckedChange={onChange} id={field.id} />;

    case 'multiSelect':
      const multiOptions = field.optionsFrom
        ? dynamicOptions[field.optionsFrom] || []
        : field.options || [];

      const isMultiLoading = field.optionsFrom ? loadingOptions[field.optionsFrom] : false;
      const selectedValues = Array.isArray(value) ? value : [];

      return (
        <div className="border rounded-md p-3 max-h-60 overflow-y-auto">
          {isMultiLoading ? (
            <div className="text-muted-foreground py-2 text-center">加载中...</div>
          ) : (
            multiOptions.map(option => (
              <div key={option.value} className="flex items-center space-x-2 py-1.5">
                <Checkbox
                  id={`${field.id}-${option.value}`}
                  checked={selectedValues.includes(option.value)}
                  onCheckedChange={checked => {
                    if (checked) {
                      onChange([...selectedValues, option.value]);
                    } else {
                      onChange(selectedValues.filter(val => val !== option.value));
                    }
                  }}
                />
                <Label htmlFor={`${field.id}-${option.value}`} className="cursor-pointer">
                  {option.label}
                </Label>
              </div>
            ))
          )}
        </div>
      );

    default:
      return null;
  }
}
