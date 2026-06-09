import { TrdApiInputParam } from '@/services/modelzooService';

interface Condition {
  operator: string;
  value: any;
}

interface DependencyRule {
  condition: Condition;
  allowed_values?: string[];
  invalid_values?: string[];
  error_msg?: string;
}

interface Dependency {
  variable_name: string;
  rules: DependencyRule[];
}

export function hasValuesOptions(param: TrdApiInputParam): boolean {
  return !!(param.field_options?.values && param.field_options.values.length > 0);
}

function evaluateCondition(fieldValue: any, condition: Condition): boolean {
  const { operator, value } = condition;
  switch (operator) {
    case 'eq':
      return String(fieldValue) === String(value);
    case 'neq':
      return String(fieldValue) !== String(value);
    case 'gt':
      return Number(fieldValue) > Number(value);
    case 'lt':
      return Number(fieldValue) < Number(value);
    case 'in':
      return Array.isArray(value) && value.some(v => String(v) === String(fieldValue));
    case 'notin':
      return Array.isArray(value) && !value.some(v => String(v) === String(fieldValue));
    case 'regexp': {
      const regex = new RegExp(value);
      return regex.test(String(fieldValue));
    }
    default:
      return false;
  }
}

function validateDependencies(
  param: TrdApiInputParam,
  allValues: Record<string, any>,
  allParams?: TrdApiInputParam[]
): string {
  if (!allParams) return '';

  const currentVal = allValues[param.variable_name];
  if (currentVal === undefined || currentVal === null || currentVal === '') return '';

  for (const otherParam of allParams) {
    const deps: Dependency[] = otherParam.field_options?.dependencies || [];
    for (const dep of deps) {
      if (dep.variable_name === param.variable_name) {
        const driverVal = allValues[otherParam.variable_name];
        for (const rule of dep.rules) {
          if (!evaluateCondition(driverVal, rule.condition)) continue;

          if (rule.allowed_values && !rule.allowed_values.includes(String(currentVal))) {
            return rule.error_msg || '当前选项不被允许';
          }
          if (rule.invalid_values && rule.invalid_values.includes(String(currentVal))) {
            return rule.error_msg || '当前选项不被允许';
          }
        }
      }
    }
  }
  return '';
}

export function getFilteredValues(
  param: TrdApiInputParam,
  allValues: Record<string, any>,
  allParams?: TrdApiInputParam[]
): string[] {
  const baseValues: string[] = param.field_options?.values || [];
  if (!allParams) return baseValues;

  const disallowed = new Set<string>();

  for (const otherParam of allParams) {
    const deps: Dependency[] = otherParam.field_options?.dependencies || [];
    for (const dep of deps) {
      if (dep.variable_name === param.variable_name) {
        const driverVal = allValues[otherParam.variable_name];
        for (const rule of dep.rules) {
          if (!evaluateCondition(driverVal, rule.condition)) continue;
          if (rule.invalid_values) {
            rule.invalid_values.forEach(v => disallowed.add(String(v)));
          }
          if (rule.allowed_values) {
            baseValues.forEach(v => {
              if (!rule.allowed_values!.includes(String(v))) disallowed.add(String(v));
            });
          }
        }
      }
    }
  }

  return baseValues.filter(v => !disallowed.has(String(v)));
}

export function getDependencyResetValue(): string | null {
  return null;
}

function validateArrayField(value: any, required: boolean, opts: Record<string, any>): string {
  const arr: string[] = Array.isArray(value) ? value : value ? [value] : [];
  if (required && arr.length === 0) return '此字段为必填';
  const minUpload = opts.supported_min_upload_num ?? opts.min_upload_num;
  const maxUpload = opts.supported_max_upload_num ?? opts.max_upload_num;
  if (minUpload && arr.length < minUpload) return `至少上传${minUpload}项`;
  if (maxUpload && arr.length > maxUpload) return `最多上传${maxUpload}项`;
  return '';
}

function validateImageSizeField(value: any, required: boolean, opts: Record<string, any>): string {
  if (value === undefined || value === null || value === '') {
    return required ? '此字段为必填' : '';
  }

  let width: number | undefined;
  let height: number | undefined;

  if (typeof value === 'string') {
    const parts = value.split('x').map(s => parseInt(s.trim(), 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      width = parts[0];
      height = parts[1];
    }
  } else if (typeof value === 'object' && value !== null) {
    width = typeof value.width === 'number' ? value.width : undefined;
    height = typeof value.height === 'number' ? value.height : undefined;
  }

  if (width === undefined || height === undefined) return '请输入有效的宽高值（格式：宽x高）';
  if (width <= 0 || height <= 0) return '宽高必须为正整数';

  if (opts.min_width !== undefined && width < opts.min_width) return `宽度最小为 ${opts.min_width}`;
  if (opts.max_width !== undefined && width > opts.max_width) return `宽度最大为 ${opts.max_width}`;
  if (opts.min_height !== undefined && height < opts.min_height)
    return `高度最小为 ${opts.min_height}`;
  if (opts.max_height !== undefined && height > opts.max_height)
    return `高度最大为 ${opts.max_height}`;

  const totalPixels = width * height;
  if (opts.min_pixels !== undefined && totalPixels < opts.min_pixels) {
    return `总像素不能低于 ${opts.min_pixels.toLocaleString()}`;
  }
  if (opts.max_pixels !== undefined && totalPixels > opts.max_pixels) {
    return `总像素不能超过 ${opts.max_pixels.toLocaleString()}`;
  }

  const aspectRatio = width / height;
  if (opts.min_aspect_ratio !== undefined && aspectRatio < opts.min_aspect_ratio) {
    return `宽高比不能小于 ${opts.min_aspect_ratio}`;
  }
  if (opts.max_aspect_ratio !== undefined && aspectRatio > opts.max_aspect_ratio) {
    return `宽高比不能大于 ${opts.max_aspect_ratio}`;
  }

  return '';
}

function validateNumberField(value: any, required: boolean, opts: Record<string, any>): string {
  if (value === undefined || value === null || value === '') {
    return required ? '此字段为必填' : '';
  }
  const num = Number(value);
  if (isNaN(num) && value !== undefined && value !== null && value !== '') return '请输入有效数字';
  if (!isNaN(num)) {
    if (opts.min !== undefined && num < opts.min) return `最小值为 ${opts.min}`;
    if (opts.max !== undefined && num > opts.max) return `最大值为 ${opts.max}`;
  }
  return '';
}

function validateStringField(value: any, required: boolean, opts: Record<string, any>): string {
  const strVal = String(value ?? '').trim();
  if (required && !strVal) return '此字段为必填';
  if (opts.max_length && strVal.length > opts.max_length) return `最大长度为 ${opts.max_length}`;
  return '';
}

export function validateField(
  param: TrdApiInputParam,
  value: any,
  allValues?: Record<string, any>,
  allParams?: TrdApiInputParam[]
): string {
  const { field_type, field_options, required, variable_type } = param;
  const opts = field_options || {};

  if (field_type === 'seed' || field_type === 'boolean') return '';

  if (field_type === 'combo' || hasValuesOptions(param)) {
    const strVal = String(value ?? '').trim();
    if (required && !strVal) return '此字段为必填';
    const values = (opts.values || []).map(String);
    if (strVal && values.length > 0 && !values.includes(strVal)) return '请选择有效选项';
    if (allValues && allParams) {
      const depErr = validateDependencies(param, allValues, allParams);
      if (depErr) return depErr;
    }
    return '';
  }

  if (field_type === 'load_model') {
    const arr: any[] = Array.isArray(value) ? value : value ? [value] : [];
    if (required && arr.length === 0) return '此字段为必填';
    const minModels = opts.min_models;
    const maxModels = opts.max_models;
    if (
      minModels !== undefined &&
      minModels !== null &&
      minModels !== '' &&
      arr.length < Number(minModels)
    ) {
      return `至少选择 ${minModels} 个模型`;
    }
    if (
      maxModels !== undefined &&
      maxModels !== null &&
      maxModels !== '' &&
      arr.length > Number(maxModels)
    ) {
      return `最多选择 ${maxModels} 个模型`;
    }
    return '';
  }

  if (field_type === 'images' || field_type === 'videos' || field_type === 'audios') {
    return validateArrayField(value, required, opts);
  }

  if (variable_type === 'array') {
    return validateArrayField(value, required, opts);
  }

  if (field_type === 'image_size') {
    return validateImageSizeField(value, required, opts);
  }

  if (field_type === 'slider') {
    return validateNumberField(value, required, opts);
  }

  if (variable_type === 'number') {
    return validateNumberField(value, required, opts);
  }

  if (variable_type === 'string') {
    return validateStringField(value, required, opts);
  }

  if (required && !String(value ?? '').trim()) return '此字段为必填';
  return '';
}

export function validateAll(
  params: TrdApiInputParam[],
  values: Record<string, any>
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const param of params) {
    const err = validateField(param, values[param.variable_name], values, params);
    if (err) errors[param.variable_name] = err;
  }
  return errors;
}
