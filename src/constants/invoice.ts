import type { FapiaoGenre, FapiaoStatus } from '@/types/invoice';

// ====== 状态显示映射 ======

export interface StatusDisplay {
  label: string;
  bg: string;
  color: string;
}

export const FAPIAO_STATUS_MAP: Record<FapiaoStatus, StatusDisplay> = {
  pending: {
    label: '处理中',
    bg: 'bg-[rgba(255,_187,_92,_0.25)] border-transparent',
    color: 'text-[rgba(255,187,92,1)]',
  },
  preprocess_failed: {
    label: '处理失败',
    bg: 'bg-[rgba(255,_141,_155,_0.25)] border-transparent',
    color: 'text-[rgba(255,141,155,1)]',
  },
  processing: {
    label: '开票中',
    bg: 'bg-[rgba(230,_217,_255,_0.25)] border-transparent',
    color: 'text-[rgba(180,141,255,1)]',
  },
  success: {
    label: '开票成功',
    bg: 'bg-[#15803D52] border-transparent',
    color: 'text-[#22C55E]',
  },
  process_failed: {
    label: '开票失败',
    bg: 'bg-[rgba(255,_141,_155,_0.25)] border-transparent',
    color: 'text-[rgba(255,141,155,1)]',
  },
  doing_fast_red: {
    label: '冲红中',
    bg: 'bg-[rgba(255,_141,_155,_0.25)] border-transparent',
    color: 'text-[rgba(255,141,155,1)]',
  },
  fast_red: {
    label: '已冲红',
    bg: 'bg-[rgba(255,_141,_155,_0.25)] border-transparent',
    color: 'text-[rgba(255,141,155,1)]',
  },
  fast_red_failed: {
    label: '冲红失败',
    bg: 'bg-[rgba(255,_141,_155,_0.25)] border-transparent',
    color: 'text-[rgba(255,141,155,1)]',
  },
  waiting_reissue: {
    label: '等待重开',
    bg: 'bg-[rgba(255,_187,_92,_0.25)] border-transparent',
    color: 'text-[rgba(255,187,92,1)]',
  },
};

export const UNKNOWN_STATUS_DISPLAY: StatusDisplay = {
  label: '未知状态',
  bg: 'bg-[rgba(51,65,85,1)] border-transparent',
  color: 'text-[rgba(203,213,225,1)]',
};

// ====== 发票类型显示映射 ======

export const FAPIAO_GENRE_MAP: Record<FapiaoGenre, string> = {
  INDIVIDUAL_REG: '个人普票',
  ENTERPRISE_REG: '企业普票',
  ENTERPRISE_SPECIAL: '企业专票',
  ORGANIZATION_REG: '组织/事业单位普票',
  ORGANIZATION_SPECIAL: '组织/事业单位专票',
};

/** 抬头/重开表单展示的全部发票类型选项 */
export const FAPIAO_GENRE_OPTIONS: { value: FapiaoGenre; label: string }[] = [
  { value: 'INDIVIDUAL_REG', label: '个人普票' },
  { value: 'ENTERPRISE_REG', label: '企业普票' },
  { value: 'ENTERPRISE_SPECIAL', label: '企业专票' },
  { value: 'ORGANIZATION_REG', label: '组织/事业单位普票' },
];

/** 抬头表单中该类型是否不可选（仍展示 radio） */
export function isTitleGenreRadioDisabled(genre: FapiaoGenre, hasEnterpriseAuth: boolean): boolean {
  if (genre === 'ORGANIZATION_SPECIAL') return true;
  if (genre === 'ENTERPRISE_SPECIAL' && !hasEnterpriseAuth) return true;
  return false;
}

/** 已完成实名（个人或企业），未完成则不可开票 / 不可保存抬头 */
export function hasRealNameCompletedForInvoice(
  meta: { auth?: number; auth_type?: number } | null | undefined
): boolean {
  return (
    Number(meta?.auth) === 1 && (Number(meta?.auth_type) === 1 || Number(meta?.auth_type) === 2)
  );
}

/** 已完成企业实名认证（可开企业专票） */
export function hasEnterpriseAuthForInvoice(
  meta: { auth?: number; auth_type?: number } | null | undefined
): boolean {
  return Number(meta?.auth) === 1 && Number(meta?.auth_type) === 2;
}

/** 将历史或非法类型规范为表单可用值（机构专票、无企业认证时的企业专票回退） */
export function normalizeTitleGenreForForm(
  genre: FapiaoGenre,
  hasEnterpriseAuth: boolean
): FapiaoGenre {
  if (genre === 'ORGANIZATION_SPECIAL') return 'ORGANIZATION_REG';
  if (genre === 'ENTERPRISE_SPECIAL' && !hasEnterpriseAuth) return 'ENTERPRISE_REG';
  const all = new Set(FAPIAO_GENRE_OPTIONS.map(o => o.value));
  if (all.has(genre)) return genre;
  return 'INDIVIDUAL_REG';
}

// 是否为个人类型
export const isIndividualGenre = (genre: FapiaoGenre): boolean => {
  return genre === 'INDIVIDUAL_REG';
};

// 是否需要展示企业字段（非个人类型都需要）
export const isEnterpriseGenre = (genre: FapiaoGenre): boolean => {
  return genre !== 'INDIVIDUAL_REG';
};

/** 企业专票 / 组织事业单位专票：开户银行名称、开户银行账户专票必填、普票选填；注册场所地址与注册固定电话均为选填 */
export const isSpecialFapiaoGenre = (genre: FapiaoGenre): boolean => {
  return genre === 'ENTERPRISE_SPECIAL' || genre === 'ORGANIZATION_SPECIAL';
};

// ====== 状态筛选选项 ======

export const STATUS_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '处理中' },
  { value: 'preprocess_failed', label: '处理失败' },
  { value: 'processing', label: '开票中' },
  { value: 'process_failed', label: '开票失败' },
  { value: 'success', label: '开票成功' },
  { value: 'doing_fast_red', label: '冲红中' },
  { value: 'fast_red', label: '已冲红' },
];

// ====== 日期常量 ======

export const EARLIEST_INVOICE_DATE = new Date('2025-09-01');

// ====== 校验正则 ======

export const PHONE_REGEX = /^1[3-9]\d{9}$/;
export const EMAIL_REGEX = /^[\w.-]+@[\w.-]+\.\w{2,}$/;
export const TAX_NO_REGEX = /^[A-Za-z0-9]{15,20}$/;

/** 发票抬头表单是否展示「邮箱」接收方式；为 false 时仅支持手机号 */
export const ENABLE_INVOICE_TITLE_RECEIVE_EMAIL = false;

// ====== 工具函数 ======

/** 分转元，保留两位小数 */
export const fenToYuan = (fen: number): string => {
  return (fen / 100).toFixed(2);
};

/** 元转分 */
export const yuanToFen = (yuan: string | number): number => {
  const val = typeof yuan === 'string' ? parseFloat(yuan) : yuan;
  if (isNaN(val)) return 0;
  return Math.round(val * 100);
};

/** 获取状态显示信息 */
export const getStatusDisplay = (status: string): StatusDisplay => {
  return FAPIAO_STATUS_MAP[status as FapiaoStatus] || UNKNOWN_STATUS_DISPLAY;
};

/** 获取类型中文名 */
export const getGenreDisplay = (genre: string): string => {
  return FAPIAO_GENRE_MAP[genre as FapiaoGenre] || genre || '未知类型';
};

/** 格式化月份字符串为 API 所需格式 */
export const formatMonthForApi = (year: number, month: number): string => {
  return `${year}-${String(month).padStart(2, '0')}`;
};

/** GET /fapiao/v2/amount、/inv_amount 等月份参数 */
export const dateToYearMonth = (date: Date): string => {
  return formatMonthForApi(date.getFullYear(), date.getMonth() + 1);
};

/** 获取昨天的 Date 对象 */
export const getYesterday = (): Date => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** 获取一个月前的 Date 对象 */
export const getOneMonthAgo = (): Date => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** 日期转时间戳(ms) */
export const dateToTimestamp = (date: Date): number => {
  return date.getTime();
};

/** 日期转起始时间戳(当天 00:00:00) */
export const dateToStartTimestamp = (date: Date): number => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** 日期转终止时间戳(当天 23:59:59.999) */
export const dateToEndTimestamp = (date: Date): number => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
};

/** 默认分页大小 */
export const DEFAULT_PAGE_SIZE = 10;

/** 月份字符串 +1 月（如 '2026-12' -> '2027-01'） */
export const incrementMonth = (s: string): string => {
  const [y, m] = s.split('-').map(Number);
  const nextM = m === 12 ? 1 : m + 1;
  const nextY = m === 12 ? y + 1 : y;
  return `${nextY}-${String(nextM).padStart(2, '0')}`;
};
