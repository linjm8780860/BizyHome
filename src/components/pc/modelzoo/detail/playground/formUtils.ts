import { TrdApiInputParam } from '@/services/modelzooService';

export function isEmptyFormValue(value: any): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

export function sanitizeFormValues(values: Record<string, any>): Record<string, any> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => !isEmptyFormValue(value)));
}

function hasConfigValue(value: any): boolean {
  return value !== undefined && value !== null && value !== '';
}

function clampNumber(value: number, min?: number, max?: number): number {
  let result = value;
  if (min !== undefined) result = Math.max(min, result);
  if (max !== undefined) result = Math.min(max, result);
  return result;
}

function normalizeNumberValue(value: any, fieldOptions: Record<string, any> = {}): number {
  const fallback = fieldOptions.min ?? 0;
  const parsed = typeof value === 'string' ? parseFloat(value) : Number(value);
  const normalized = isNaN(parsed) ? fallback : parsed;
  return clampNumber(normalized, fieldOptions.min, fieldOptions.max);
}

function normalizeImageSizeValue(value: any, fieldOptions: Record<string, any> = {}): string {
  const widthStep = fieldOptions.width_step ?? 1;
  const heightStep = fieldOptions.height_step ?? 1;
  const fallbackWidth = fieldOptions.min_width || widthStep || 1;
  const fallbackHeight = fieldOptions.min_height || heightStep || 1;

  if (typeof value === 'string') {
    const parts = value.split('x').map(s => parseInt(s.trim(), 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return `${parts[0]}x${parts[1]}`;
    }
  }

  if (typeof value === 'object' && value !== null) {
    const width = Number(value.width);
    const height = Number(value.height);
    if (!isNaN(width) && !isNaN(height)) {
      return `${width}x${height}`;
    }
  }

  return `${fallbackWidth}x${fallbackHeight}`;
}

export function parseDefaultValue(param: TrdApiInputParam) {
  const { field_type, field_value, field_options, required } = param;
  const hasDefaultValue = hasConfigValue(field_value);

  if (field_type === 'slider' || field_type === 'slides') {
    return normalizeNumberValue(hasDefaultValue ? field_value : field_options?.min, field_options);
  }

  if (field_type === 'number') {
    if (!hasDefaultValue && !required) return '';
    return normalizeNumberValue(hasDefaultValue ? field_value : field_options?.min, field_options);
  }

  if (field_type === 'image_size') {
    if (!hasDefaultValue && !required) return '';
    return normalizeImageSizeValue(field_value, field_options);
  }

  if (!hasDefaultValue) {
    if (field_type === 'seed') return -1;
    if (!required) return '';
  }

  if (field_value === undefined || field_value === null) return '';
  const isMediaField =
    field_type === 'images' || field_type === 'videos' || field_type === 'audios';
  if (
    isMediaField &&
    field_value &&
    typeof field_value === 'object' &&
    !Array.isArray(field_value) &&
    'values' in field_value
  ) {
    return (field_value as { values: any[] }).values || [];
  }
  if (typeof field_value === 'object' && !Array.isArray(field_value)) {
    return JSON.stringify(field_value, null, 2);
  }
  return field_value;
}

export function buildDefaultValues(inputParams: TrdApiInputParam[]): Record<string, any> {
  const defaults: Record<string, any> = {};
  inputParams.forEach(param => {
    defaults[param.variable_name] = parseDefaultValue(param);
  });
  return defaults;
}

export function allBillingDimsFilled(
  values: Record<string, any>,
  inputParams: TrdApiInputParam[]
): boolean {
  return inputParams
    .filter(p => p.billing_dim)
    .every(p => {
      const v = values[p.variable_name];
      return !isEmptyFormValue(v);
    });
}
