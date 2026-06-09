import {
  CallType,
  CALL_LOG_MASKED_FIELD_PLACEHOLDER,
  CALL_LOG_MASKED_FIELD_SENTINEL,
  isCallLogMaskedFieldValue,
} from '@/types/callLog';

function maskRecordKeys(
  record: Record<string, unknown>,
  fields: string[]
): { record: Record<string, unknown>; changed: boolean } {
  let next = record;
  let changed = false;
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(next, field)) {
      if (!changed) {
        next = { ...record };
        changed = true;
      }
      next = { ...next, [field]: CALL_LOG_MASKED_FIELD_SENTINEL };
    }
  }
  return { record: next, changed };
}

/** 将 mask_fields 中列出的字段在 request_payload 中替换为脱敏占位符（不可变） */
export function applyMaskFieldsToRequestPayload(
  payload: Record<string, unknown> | string | null | undefined,
  maskFields?: string[] | null
): Record<string, unknown> | string {
  if (payload == null) return {};
  if (typeof payload === 'string') return payload;

  const fields = (maskFields ?? []).map(f => f.trim()).filter(Boolean);
  if (!fields.length) return { ...payload };

  const { record: topMasked, changed: topChanged } = maskRecordKeys({ ...payload }, fields);
  let result = topMasked;
  let changed = topChanged;

  const inputValues = result.input_values;
  if (inputValues !== null && typeof inputValues === 'object' && !Array.isArray(inputValues)) {
    const { record: ivMasked, changed: ivChanged } = maskRecordKeys(
      inputValues as Record<string, unknown>,
      fields
    );
    if (ivChanged) {
      result = { ...result, input_values: ivMasked };
      changed = true;
    }
  }

  return changed ? result : { ...payload };
}

/** 将 payload 中的脱敏 sentinel 还原为可复制的占位字符串（不可变） */
export function replaceCallLogMaskedSentinelForCopy(value: unknown): unknown {
  if (isCallLogMaskedFieldValue(value)) return CALL_LOG_MASKED_FIELD_PLACEHOLDER;
  if (Array.isArray(value)) {
    return value.map(item => replaceCallLogMaskedSentinelForCopy(item));
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, replaceCallLogMaskedSentinelForCopy(item)])
    );
  }
  return value;
}

export function hasCallLogMaskedFieldInPayload(value: unknown): boolean {
  if (isCallLogMaskedFieldValue(value)) return true;
  if (Array.isArray(value)) return value.some(hasCallLogMaskedFieldInPayload);
  if (value !== null && typeof value === 'object') {
    return Object.values(value).some(hasCallLogMaskedFieldInPayload);
  }
  return false;
}

/** 列表/详情中「资源名称」列：TRD 为 API，Comfy 为 AI 应用 */
export function getCallLogResourceNameLabel(callType: CallType): string {
  return callType === 'trd_api_record' ? 'API名称' : 'AI应用';
}

/**
 * 毫秒 → "MM:SS" 或 "HH:MM:SS"
 */
export const formatCostTime = (ms: number): string => {
  if (!ms || ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
};

/** 状态 */
const STATUS_LABEL_BY_LOWER: Record<string, string> = {
  queuing: '排队中',
  preparing: '准备中',
  running: '运行中',
  saving: '转存中',
  success: '完成',
  failed: '失败',
  canceled: '已取消',
};

/** trd_api_record 筛选用状态值（与后端约定小写） */
const TRD_STATUS_KEYS = ['queuing', 'running', 'saving', 'success', 'failed', 'canceled'] as const;

/** comfy_task 筛选用状态值（API 多为 PascalCase） */
const COMFY_STATUS_KEYS_LOWER = [
  'queuing',
  'preparing',
  'running',
  'success',
  'failed',
  'canceled',
] as const;

function pascalCaseWord(lower: string): string {
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/**
 * 状态 → 中文标签（兼容 API 大小写 / 空白差异；callType 保留供调用方统一传参）
 */
export const getStatusLabel = (status: string, callType: CallType): string => {
  void callType;
  const s = (status ?? '').trim();
  if (!s) return s;
  const lower = s.toLowerCase();
  return STATUS_LABEL_BY_LOWER[lower] ?? s;
};

/**
 * 状态 → 样式 class（背景色、文字色、边框色）
 */
export const getStatusStyle = (status: string): string => {
  const normalized = status.toLowerCase();
  switch (normalized) {
    case 'success':
      return 'bg-[rgba(21,128,61,0.32)] text-[rgba(34,197,94,1)] border-[rgba(34,197,94,0.5)]';
    case 'failed':
      return 'bg-red-500/10 text-red-500 border-red-500/50';
    case 'canceled':
      return 'bg-gray-500/10 text-gray-400 border-gray-500/50';
    case 'running':
      return 'bg-blue-500/10 text-blue-400 border-blue-500/50';
    case 'queuing':
    case 'preparing':
      return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/50';
    case 'saving':
      return 'bg-purple-500/10 text-purple-400 border-purple-500/50';
    default:
      return 'bg-gray-500/10 text-gray-400 border-gray-500/50';
  }
};

/**
 * 获取状态枚举选项（用于筛选下拉框）
 */
export const getStatusOptions = (callType: CallType): { value: string; label: string }[] => {
  if (callType === 'trd_api_record') {
    return TRD_STATUS_KEYS.map(key => ({
      value: key,
      label: STATUS_LABEL_BY_LOWER[key],
    }));
  }
  return COMFY_STATUS_KEYS_LOWER.map(key => ({
    value: pascalCaseWord(key),
    label: STATUS_LABEL_BY_LOWER[key],
  }));
};
