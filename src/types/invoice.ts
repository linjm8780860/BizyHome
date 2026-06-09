// ====== 枚举 ======

export type FapiaoType = 'by_order' | 'by_amount';

export type FapiaoGenre =
  | 'INDIVIDUAL_REG'
  | 'ENTERPRISE_REG'
  | 'ENTERPRISE_SPECIAL'
  | 'ORGANIZATION_REG'
  | 'ORGANIZATION_SPECIAL';

export type FapiaoStatus =
  | 'pending'
  | 'preprocess_failed'
  | 'processing'
  | 'success'
  | 'process_failed'
  | 'doing_fast_red'
  | 'fast_red'
  | 'fast_red_failed'
  | 'waiting_reissue';

export type ReceiveType = 'EMAIL' | 'MOBILE';

// ====== 数据结构 ======

export interface FapiaoRecord {
  id: number;
  fapiao_genre: FapiaoGenre;
  fapiao_code: string;
  fapiao_date: string;
  fapiao_amount: number; // 分
  person_name: string;
  org_name: string;
  tax_no: string;
  status: FapiaoStatus;
  process_finished_at: string | null;
  result_url: string | null;
  /** 红票 PDF 下载地址（蓝票已冲红后展示） */
  red_url?: string | null;
  fapiao_no: string | null;
  /** 内部开具编号（POST /fapiao/v2/list） */
  order_no: string;
  /** 历史线下交付记录，无线上冲红/下载流程 */
  is_legacy?: boolean;
}

export interface FapiaoTitle {
  user_id?: string;
  fapiao_genre: FapiaoGenre;
  name: string;
  tax_no?: string;
  bank_name?: string;
  bank_number?: string;
  address?: string;
  phone_number?: string;
  receive_type: ReceiveType;
  receive_to: string;
}

/** 与 FapiaoTitle 一致（不含 user_id），用于 commit / abandon 请求中的抬头 */
export type InvoiceTitleBody = Omit<FapiaoTitle, 'user_id'>;

export interface FapiaoOrder {
  id: number;
  status: string;
  order_no: string;
  platform: string;
  paid_at: string;
  amount: number; // 分
  original_price: number;
  price: number; // 分
  product_id: number;
  expire_at: string;
  product_name: string;
  product_type: string;
  fapiao_amount: number; // 分
  fapiao_issuable_amount: number; // 分
}

/** GET /y/v1/fapiao/v2/amount、/inv_amount 等响应。金额单位：分 */
export interface FapiaoAmountInfo {
  fapiao_issuable_amount: number; // 可开票金额（分）
  fapiao_issued_amount: number; // 已开票金额（分）
}

/** 与 FapiaoAmountInfo 相同（按金额开票步骤沿用此别名） */
export type FapiaoIssuableAmount = FapiaoAmountInfo;

export interface CompanySearchResult {
  name: string;
  tax_no: string;
  bank_name: string;
  bank_number: string;
  address: string;
  phone_number: string;
}

// ====== 请求体 ======

export interface InvoiceListParams {
  /** 申请时间起始，时间戳；缺省为 2025-09-01 00:00:00 */
  start_time?: number;
  /** 申请时间终止，时间戳；缺省为当天 23:59:59.999 */
  end_time?: number;
  /** 开票记录状态，选填 */
  status?: string;
  pageSize?: number;
  page?: number;
}

export interface FapiaoOrderParams {
  start_time?: number;
  end_time?: number;
  product_type?: string;
  page?: number;
  pageSize?: number;
}

export interface FapiaoAmountParams {
  start_month: string;
  end_month: string;
}

export type CommitInvoicePayload = InvoiceTitleBody & {
  type: FapiaoType;
  amount: number; // 分
  order_ids?: number[];
  start_month?: string;
  end_month?: string;
};

export interface AbandonInvoicePayload {
  reissue: boolean;
  title?: InvoiceTitleBody;
}

// ====== 分页响应 ======

export interface PaginatedResponse<T> {
  list: T[];
  total?: number;
  current?: number;
  page_size?: number;
}

/** POST /fapiao/v2/list 解析后（与接口 list + 可选分页字段对齐） */
export interface FapiaoListResponse {
  list: FapiaoRecord[];
  total: number;
  current: number;
  page_size: number;
}

/** POST /fapiao/orders 分页列表 + 筛选条件下订单类型总剩余可开票金额（分） */
export interface FapiaoOrdersResponse extends PaginatedResponse<FapiaoOrder> {
  order_issuable_amount?: number;
}
