export interface FormSchema {
  type: string;
  required?: string[];
  properties: {
    [key: string]: {
      type: string;
      title: string;
      default?: any;
      minLength?: number;
      maxLength?: number;
      minimum?: number;
      maximum?: number;
      multipleOf?: number;
      enum?: Array<string | { value: string; name: string }>;
      items?: {
        type: string;
      };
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
    };
  };
}
