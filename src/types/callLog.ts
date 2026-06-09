import { buildCallLogResultMediaEntries } from '@/utils/callLogResultMedia';

export type CallType = 'trd_api_record' | 'comfy_task';

// --- 列表项 ---

export interface CallLogItem {
  id: number;
  request_id: string;
  // trd_api_record 专属
  endpoint?: string;
  trd_api_node_id?: number;
  trd_api_node_name?: string;
  // comfy_task 专属
  prompt_id?: string;
  bizy_model_id?: number;
  /** AI 应用详情路由 `/community/app/[id]` 使用 web_app_id */
  web_app_id?: number;
  web_app_name?: string;
  // 通用
  status: string;
  created_at: string;
  executed_at: string;
  ended_at: string;
  api_key: string;
  total_cost_time: number; // ms
}

export interface CallLogListResponse {
  call_type: CallType;
  list: CallLogItem[];
  total?: number;
}

// --- 详情 ---

/** trd_api_record 的 outputs 结构：固定对象 */
export interface TrdOutputs {
  texts: string[];
  images: string[];
  videos: string[];
  audios: string[];
}

/** comfy_task 的 outputs 数组元素 */
export interface ComfyOutput {
  object_url: string;
  output_ext: string;
  cost_time?: number;
  audit_status?: number; // 0未审核 1过了 2没过 3报错
  error_type?: string;
  error_msg?: string;
}

/** trd_api_record 的 poll_result */
export interface TrdPollResult {
  request_id: string;
  status: string;
  message?: string | null;
  created_at: string;
  executed_at: string;
  ended_at?: string;
  /** 生成结果过期时间；早于当前时间则不可预览/下载 */
  expired_at?: string;
  outputs: TrdOutputs;
  cost_times: {
    inference_duration?: number;
    total_cost_time: number;
  };
}

/** comfy_task 的 poll_result */
export interface ComfyPollResult {
  type: string;
  status: string;
  created_at: string;
  updated_at: string;
  executed_at: string;
  running_at?: string;
  ended_at?: string;
  expired_at?: string;
  request_id: string;
  outputs: ComfyOutput[];
  cost_times: {
    inference_cost_time?: number;
    running_cost_time?: number;
    total_cost_time: number;
    real_cpu_cost_time?: number;
    real_gpu_cost_time?: number;
    real_total_cost_time?: number;
    real_bizyair_cost_time?: number;
  };
}

/** 费用信息 */
export interface Usage {
  request_id: string;
  charge_amount: number; // 金币消耗
  gift_amount: number; // 银币消耗
  total: number; // gift_amount + charge_amount
  /** invoice.created_at，入账时间 */
  time?: string;
}

/** 调用记录详情中脱敏字段的展示文案（复制、文档说明与 UI 一致） */
export const CALL_LOG_MASKED_FIELD_PLACEHOLDER = '[调用方要求隐藏]';

/** 请求参数 JSON 内脱敏字段的占位 sentinel（仅用于前端展示树，不可 JSON 序列化） */
export const CALL_LOG_MASKED_FIELD_SENTINEL = Object.freeze({
  __callLogMasked: true as const,
});

export function isCallLogMaskedFieldValue(
  value: unknown
): value is typeof CALL_LOG_MASKED_FIELD_SENTINEL {
  return value === CALL_LOG_MASKED_FIELD_SENTINEL;
}

/** trd_api_record 详情 */
export interface TrdCallLogDetail {
  id: number;
  endpoint: string;
  trd_api_node_id: number;
  trd_api_node_name: string;
  api_key: string;
  poll_result: TrdPollResult;
  request_payload: Record<string, any>;
  /** 请求头 X-BizyAir-Log-Mask-Fields 指定的脱敏字段名列表 */
  mask_fields?: string[];
  usage?: Usage;
}

/** comfy_task 详情 */
export interface ComfyCallLogDetail {
  id: number;
  web_app_id: number;
  bizy_model_id: number;
  web_app_name: string;
  api_key: string;
  poll_result: ComfyPollResult;
  request_payload: string | Record<string, any>; // CDN URL 或 mock 中直接提供对象
  /** 请求头 X-BizyAir-Log-Mask-Fields 指定的脱敏字段（多为 input_values 内的键名） */
  mask_fields?: string[];
  web_hook_url?: string;
  web_hook_headers?: Record<string, string[]>;
  group_id?: number;
  group_name?: string;
  usage?: Usage;
}

/** 详情联合类型 */
export type CallLogDetail = TrdCallLogDetail | ComfyCallLogDetail;

/** 类型守卫 */
export const isTrdDetail = (d: CallLogDetail): d is TrdCallLogDetail => {
  return 'endpoint' in d && 'trd_api_node_id' in d;
};

export const isComfyDetail = (d: CallLogDetail): d is ComfyCallLogDetail => {
  return 'web_app_id' in d && 'bizy_model_id' in d;
};

/** trd poll_result.outputs 结构（对象，含 texts/images 等数组） */
export const isTrdOutputsShape = (outputs: unknown): outputs is TrdOutputs => {
  return outputs != null && typeof outputs === 'object' && !Array.isArray(outputs);
};

const countNonEmptyStrings = (arr: unknown): number => {
  if (!Array.isArray(arr)) return 0;
  return arr.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    .length;
};

export const countTrdOutputItems = (outputs: TrdOutputs): number => {
  return (
    countNonEmptyStrings(outputs.texts) +
    countNonEmptyStrings(outputs.images) +
    countNonEmptyStrings(outputs.videos) +
    countNonEmptyStrings(outputs.audios)
  );
};

/** 是否展示「生成结果」区块：与 CallLogResultsSection 使用同一套媒体列表构建逻辑 */
export const hasCallLogResultOutputs = (detail: CallLogDetail | null | undefined): boolean => {
  if (!detail?.poll_result) return false;
  return buildCallLogResultMediaEntries(detail).length > 0;
};
