import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  Form,
} from '@/components/ui/form';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { FieldRenderer } from './FieldRenderer';

// 字段选项接口
export interface FieldOption {
  value: string;
  label: string;
}

// 支持的字段类型
export type FieldType =
  | 'input'
  | 'select'
  | 'textarea'
  | 'file'
  | 'array'
  | 'radio'
  | 'checkbox'
  | 'numberInput'
  | 'switch'
  | 'multiSelect'
  | 'imageUpload'
  | 'uploadImage';

// 表单字段接口
export interface SchemaField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  description?: string;
  required: boolean;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  options?: FieldOption[];
  optionsFrom?: string;
  errorMessage?: string;
  accept?: string;
  itemSchema?: JsonFormSchema;
  min?: number;
  max?: number;
  step?: number;
  // 图片上传特有属性
  aspectRatio?: 'square' | '16:9' | '4:3' | 'free';
  maxSizeMB?: number;
  // 默认值
  value?: any;
}

// 表单Schema接口
export interface JsonFormSchema {
  fields: SchemaField[];
}

interface JsonFormProps {
  schema: JsonFormSchema;
  onSubmit: (data: any) => void;
  defaultValues?: any;
  optionsProviders?: Record<string, () => Promise<FieldOption[]>>;
  submitButtonText?: string;
}

export function JsonForm({
  schema,
  onSubmit,
  defaultValues = {},
  optionsProviders = {},
  submitButtonText = '提交',
}: JsonFormProps) {
  // 创建动态表单验证Schema
  const createValidationSchema = (fields: SchemaField[]): z.ZodObject<any> => {
    const schemaMap: Record<string, any> = {};

    fields.forEach(field => {
      let fieldSchema: any =
        field.type === 'file' || field.type === 'imageUpload' || field.type === 'uploadImage'
          ? z.instanceof(File).optional().nullable()
          : field.type === 'checkbox' || field.type === 'switch'
            ? z.boolean()
            : field.type === 'numberInput'
              ? z.number({
                  required_error: field.errorMessage || `${field.label}是必填项`,
                  invalid_type_error: `${field.label}必须是数字`,
                })
              : field.type === 'multiSelect'
                ? z.array(z.string())
                : z.string({
                    required_error: field.errorMessage || `${field.label}是必填项`,
                  });

      if (
        field.required &&
        field.type !== 'file' &&
        field.type !== 'array' &&
        field.type !== 'checkbox' &&
        field.type !== 'switch' &&
        field.type !== 'uploadImage' &&
        field.type !== 'imageUpload'
      ) {
        if (field.type === 'multiSelect') {
          fieldSchema = fieldSchema.min(1, field.errorMessage || `请至少选择一个${field.label}`);
        } else {
          fieldSchema = fieldSchema.min(1, field.errorMessage || `${field.label}是必填项`);
        }
      }

      if (field.type === 'checkbox' && field.required) {
        fieldSchema = fieldSchema.refine((val: boolean) => val === true, {
          message: field.errorMessage || `${field.label}是必须选择的`,
        });
      }

      if (field.type === 'input' || field.type === 'textarea') {
        if (field.minLength) {
          fieldSchema = fieldSchema.min(
            field.minLength,
            `${field.label}至少需要${field.minLength}个字符`
          );
        }
        if (field.maxLength) {
          fieldSchema = fieldSchema.max(
            field.maxLength,
            `${field.label}最多只能有${field.maxLength}个字符`
          );
        }
      }

      if (field.type === 'numberInput') {
        if (field.min !== undefined) {
          fieldSchema = fieldSchema.min(field.min, `${field.label}不能小于${field.min}`);
        }
        if (field.max !== undefined) {
          fieldSchema = fieldSchema.max(field.max, `${field.label}不能大于${field.max}`);
        }
        if (!field.required) {
          fieldSchema = fieldSchema.optional();
        }
      }

      if (field.type === 'array') {
        let itemSchema: z.ZodObject<any> = z.object({});

        if (field.itemSchema) {
          itemSchema = createValidationSchema(field.itemSchema.fields);
        }

        fieldSchema = z.array(itemSchema);

        if (field.required) {
          fieldSchema = fieldSchema.min(
            field.minItems || 1,
            field.errorMessage || `${field.label}至少需要${field.minItems || 1}项`
          );
        }

        if (field.maxItems) {
          fieldSchema = fieldSchema.max(
            field.maxItems,
            `${field.label}最多只能有${field.maxItems}项`
          );
        }
      }

      if (
        !field.required &&
        field.type !== 'array' &&
        field.type !== 'checkbox' &&
        field.type !== 'switch' &&
        field.type !== 'numberInput' &&
        field.type !== 'uploadImage' &&
        field.type !== 'imageUpload'
      ) {
        fieldSchema = fieldSchema.optional();
      }

      // 为uploadImage类型添加特殊验证
      if (field.type === 'uploadImage' && field.required) {
        fieldSchema = z.union([
          z.instanceof(File),
          z.string().min(1, field.errorMessage || `${field.label}是必填项`),
        ]);
      }

      schemaMap[field.id] = fieldSchema;
    });

    return z.object(schemaMap);
  };

  const formSchema = createValidationSchema(schema.fields);

  // 获取字段默认值
  const getDefaultValueForField = (field: SchemaField) => {
    // 优先使用字段中的value属性
    if (field.value !== undefined) {
      return field.value;
    }
    // 其次使用defaultValues中的值
    if (defaultValues && defaultValues[field.id] !== undefined) {
      return defaultValues[field.id];
    }

    switch (field.type) {
      case 'checkbox':
        return false;
      case 'switch':
        return false;
      case 'array':
        return [];
      case 'multiSelect':
        return [];
      case 'numberInput':
        return field.required ? 0 : undefined;
      case 'uploadImage':
        return null;
      default:
        return '';
    }
  };

  // 生成默认值对象
  const generateDefaultValues = (fields: SchemaField[]) => {
    const values: Record<string, any> = {};

    fields.forEach(field => {
      values[field.id] = getDefaultValueForField(field);
    });

    return values;
  };

  // 初始化表单
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: generateDefaultValues(schema.fields),
  });

  // 处理表单提交
  const handleSubmit = (values: z.infer<typeof formSchema>) => {
    onSubmit(values);
  };

  // 存储动态选项
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, FieldOption[]>>({});
  const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({});

  // 加载动态选项
  useEffect(() => {
    const fieldsWithOptions = schema.fields.filter(
      field => field.optionsFrom && optionsProviders[field.optionsFrom]
    );

    // 处理数组字段内的选项
    const arrayFieldsWithOptions = schema.fields
      .filter(field => field.type === 'array' && field.itemSchema)
      .flatMap(field =>
        field
          .itemSchema!.fields.filter(
            subField => subField.optionsFrom && optionsProviders[subField.optionsFrom]
          )
          .map(subField => ({ ...subField, isArrayItem: true }))
      );

    const allFieldsWithOptions = [...fieldsWithOptions, ...arrayFieldsWithOptions];

    allFieldsWithOptions.forEach(field => {
      const optionSource = field.optionsFrom as string;

      if (optionSource && !dynamicOptions[optionSource] && !loadingOptions[optionSource]) {
        setLoadingOptions(prev => ({ ...prev, [optionSource]: true }));

        optionsProviders[optionSource]()
          .then(options => {
            setDynamicOptions(prev => ({ ...prev, [optionSource]: options }));
            setLoadingOptions(prev => ({ ...prev, [optionSource]: false }));
          })
          .catch(error => {
            console.error(`Error loading options for ${optionSource}:`, error);
            setLoadingOptions(prev => ({ ...prev, [optionSource]: false }));
          });
      }
    });
  }, [schema.fields, optionsProviders]);

  // 渲染表单字段
  const renderFormField = (field: SchemaField) => {
    if (field.type === 'array') {
      return (
        <ArrayField
          key={field.id}
          field={field}
          form={form}
          dynamicOptions={dynamicOptions}
          loadingOptions={loadingOptions}
        />
      );
    }

    const showAsRow = field.type === 'checkbox' || field.type === 'switch';

    return (
      <FormField
        key={field.id}
        control={form.control}
        name={field.id}
        render={({ field: fieldProps }) => (
          <FormItem className={showAsRow ? 'flex flex-row items-center space-x-3 space-y-0' : ''}>
            <div className={showAsRow ? 'space-y-0.5' : ''}>
              <FormLabel className={showAsRow ? 'text-base' : ''}>
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </FormLabel>
              {field.description && <FormDescription>{field.description}</FormDescription>}
            </div>
            <FormControl>
              <FieldRenderer
                field={field}
                fieldProps={fieldProps}
                dynamicOptions={dynamicOptions}
                loadingOptions={loadingOptions}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {schema.fields.map(renderFormField)}
        <Button type="submit">{submitButtonText}</Button>
      </form>
    </Form>
  );
}

// 数组字段组件
interface ArrayFieldProps {
  field: SchemaField;
  form: any;
  dynamicOptions: Record<string, FieldOption[]>;
  loadingOptions: Record<string, boolean>;
}

function ArrayField({ field, form, dynamicOptions, loadingOptions }: ArrayFieldProps) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: field.id,
  });

  return (
    <div className="space-y-4">
      <div>
        <FormLabel>
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </FormLabel>
        {field.description && <FormDescription>{field.description}</FormDescription>}
      </div>

      {fields.map((item, index) => (
        <Card key={item.id} className="mb-4">
          <CardHeader className="flex flex-row items-center justify-between py-2">
            <div className="text-sm font-medium">{`${field.label} #${index + 1}`}</div>
            <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}>
              删除
            </Button>
          </CardHeader>
          <CardContent className="py-2 space-y-4">
            {field.itemSchema?.fields.map(subField => (
              <FormField
                key={`${field.id}.${index}.${subField.id}`}
                control={form.control}
                name={`${field.id}.${index}.${subField.id}`}
                render={({ field: fieldProps }) => {
                  const showAsRow = subField.type === 'checkbox' || subField.type === 'switch';

                  return (
                    <FormItem
                      className={showAsRow ? 'flex flex-row items-center space-x-3 space-y-0' : ''}
                    >
                      <div className={showAsRow ? 'space-y-0.5' : ''}>
                        <FormLabel className={showAsRow ? 'text-base' : ''}>
                          {subField.label}
                          {subField.required && <span className="text-red-500 ml-1">*</span>}
                        </FormLabel>
                        {subField.description && (
                          <FormDescription>{subField.description}</FormDescription>
                        )}
                      </div>
                      <FormControl>
                        <FieldRenderer
                          field={subField}
                          fieldProps={fieldProps}
                          dynamicOptions={dynamicOptions}
                          loadingOptions={loadingOptions}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            ))}
          </CardContent>
        </Card>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          const defaultValues: Record<string, any> = {};
          field.itemSchema?.fields.forEach(subField => {
            // 优先使用字段中的value属性
            if (subField.value !== undefined) {
              defaultValues[subField.id] = subField.value;
              return;
            }

            defaultValues[subField.id] =
              subField.type === 'checkbox' || subField.type === 'switch'
                ? false
                : subField.type === 'numberInput'
                  ? subField.required
                    ? 0
                    : undefined
                  : subField.type === 'uploadImage'
                    ? null
                    : '';
          });
          append(defaultValues);
        }}
      >
        添加{field.label}
      </Button>
    </div>
  );
}
