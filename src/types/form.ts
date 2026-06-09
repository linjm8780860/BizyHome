import { z } from 'zod';

export interface FormSchema {
  type: string;
  required?: string[];
  properties: {
    [key: string]: {
      type: string;
      title?: string;
      minLength?: number;
      maxLength?: number;
      minimum?: number;
      maximum?: number;
      multipleOf?: number;
      enum?: any[];
      items?: {
        type: string;
        properties?: {
          [key: string]: {
            type: string;
            title?: string;
            format?: string;
          };
        };
      };
      format?: string;
    };
  };
}

export interface UISchema {
  [key: string]: {
    'ui:widget': string;
    'ui:placeholder'?: string;
    'ui:description'?: string;
    'ui:options'?: {
      readOnly?: boolean;
      step?: number;
      showPoint?: boolean;
      addable?: boolean;
      removable?: boolean;
      orderable?: boolean;
    };
    items?: {
      [key: string]: {
        'ui:widget': string;
        'ui:placeholder'?: string;
        'ui:description'?: string;
        title?: string;
      };
    };
  };
}

export interface FormValues {
  [key: string]: any;
}

export const createFormSchema = (schema: FormSchema) => {
  const shape: { [key: string]: any } = {};
  const requiredFields = schema.required || [];

  Object.entries(schema.properties).forEach(([key, property]) => {
    const isRequired = requiredFields.includes(key);

    if (property.type === 'string') {
      let field = z.string();
      if (property.minLength) {
        field = field.min(property.minLength);
      }
      if (property.maxLength) {
        field = field.max(property.maxLength);
      }
      shape[key] = isRequired ? field : field.optional();
    } else if (property.type === 'number') {
      let field = z.number();
      if (property.minimum !== undefined) {
        field = field.min(property.minimum);
      }
      if (property.maximum !== undefined) {
        field = field.max(property.maximum);
      }
      shape[key] = isRequired ? field : field.optional();
    } else if (property.type === 'array') {
      if (property.items?.type === 'string') {
        shape[key] = z.array(z.string()).optional();
      } else if (property.items?.type === 'object') {
        const itemShape: { [key: string]: any } = {};
        Object.entries(property.items.properties || {}).forEach(([itemKey, itemProperty]) => {
          if (itemProperty.type === 'string' && itemProperty.format === 'date') {
            itemShape[itemKey] = z.string().nullable().optional();
          } else if (itemProperty.type === 'string') {
            itemShape[itemKey] = z.string().optional();
          } else if (itemProperty.type === 'boolean') {
            itemShape[itemKey] = z.boolean().optional();
          }
        });
        shape[key] = z.array(z.object(itemShape)).optional();
      }
    } else if (property.type === 'boolean') {
      shape[key] = z.boolean().optional();
    }
  });

  return z.object(shape);
};
