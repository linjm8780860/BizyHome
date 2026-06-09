export interface OutputNumSchema {
  forbidden_display?: boolean;
  default_value: number;
  min: number;
  max: number;
}

export interface OutputNumPayload {
  num: number;
}

export interface EnumSchema<T extends string | number> {
  forbidden_display?: boolean;
  data_type: 'int' | 'double' | 'string';
  default_value: T;
  options: T[];
}

export interface EnumPayload<T extends string | number> {
  value: T;
}

export interface SwitchSchema {
  forbidden_display?: boolean;
  default_value: boolean;
  tooltip?: string;
}

export interface SwitchPayload {
  value: boolean;
}

export interface VideoDurationSchema {
  forbidden_display?: boolean;
  unit: string; // 'second' | 'minute'
  short_unit?: string; // e.g. 's'
  default_value: number;
  options: number[];
}

export interface VideoDurationPayload {
  duration: number;
}

export interface SizeCustomizerDimensionSchema {
  default_value: number;
  max: number;
  min: number;
}

export interface SizeCustomizerSchema {
  forbidden_display?: boolean;
  width: SizeCustomizerDimensionSchema;
  height: SizeCustomizerDimensionSchema;
  max_pixel_num?: number;
}

export interface SizeCustomizerPayload {
  width: number;
  height: number;
}
