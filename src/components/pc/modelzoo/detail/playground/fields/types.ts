import { TrdApiInputParam } from '@/services/modelzooService';

export interface FieldProps {
  param: TrdApiInputParam;
  value: any;
  error: string | undefined;
  onChange: (name: string, value: any) => void;
  onError: (name: string, error: string) => void;
}

export interface ComboFieldProps extends FieldProps {
  allValues?: Record<string, any>;
  allParams?: TrdApiInputParam[];
}
