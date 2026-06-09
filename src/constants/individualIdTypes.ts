import type { IndividualIDType } from '@/types/auth';

export interface IndividualIdTypeOption {
  value: IndividualIDType;
  label: string;
}

/** 实名认证页面下拉中展示的证件类型（不含护照） */
export const INDIVIDUAL_ID_TYPE_OPTIONS: IndividualIdTypeOption[] = [
  { value: 'CRED_PSN_CH_IDCARD', label: '中国大陆二代居民身份证' },
  { value: 'CRED_PSN_CH_TWCARD', label: '台湾居民来往大陆通行证' },
  { value: 'CRED_PSN_CH_MACAO', label: '澳门居民来往大陆通行证' },
  { value: 'CRED_PSN_CH_HONGKONG', label: '香港居民来往大陆通行证' },
];

export const DEFAULT_INDIVIDUAL_ID_TYPE: IndividualIDType = 'CRED_PSN_CH_IDCARD';

export function isMainlandIdType(type: IndividualIDType): boolean {
  return type === 'CRED_PSN_CH_IDCARD';
}

export function getIdTypeMaxLength(type: IndividualIDType): number {
  return isMainlandIdType(type) ? 18 : 20;
}

export function getIdTypeLabel(type: IndividualIDType): string {
  return INDIVIDUAL_ID_TYPE_OPTIONS.find(opt => opt.value === type)?.label ?? '';
}
