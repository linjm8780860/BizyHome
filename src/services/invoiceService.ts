import {
  isIndividualGenre,
  EARLIEST_INVOICE_DATE,
  dateToStartTimestamp,
  dateToEndTimestamp,
} from '@/constants/invoice';
import { clientFetch } from '@/utils/clientFetch';
import type {
  FapiaoAmountInfo,
  FapiaoGenre,
  FapiaoRecord,
  FapiaoStatus,
  FapiaoTitle,
  CompanySearchResult,
  InvoiceListParams,
  FapiaoOrderParams,
  FapiaoOrdersResponse,
  FapiaoAmountParams,
  CommitInvoicePayload,
  AbandonInvoicePayload,
  InvoiceTitleBody,
  FapiaoListResponse,
} from '@/types/invoice';

const FAPIAO_BASE = '/y/v1/fapiao/v2';

/**
 * clientFetch 在 HTTP 401 时仍 resolve 为 { code: 401, data: null }。
 * 若不抛错，调用方可能把 null 写入 state，渲染崩溃后 TransitionErrorBoundary 会重置并重试，形成无限循环。
 */
function assertFapiaoOk<T>(res: unknown): T {
  const r = res as { code?: number | string; message?: string; data?: T | null };
  if (r?.code === 401 || r?.code === '401') {
    throw new Error(typeof r.message === 'string' ? r.message : '请先登录');
  }
  if (r == null || r.data == null) {
    throw new Error(typeof r?.message === 'string' ? r.message : '获取发票数据失败');
  }
  return r.data;
}

/** POST /fapiao/v2/list 单项，字段与接口 JSON 一致 */
function mapFapiaoListItemToRecord(raw: unknown): FapiaoRecord {
  const r = raw as Record<string, unknown>;
  const str = (v: unknown) => (v == null ? '' : String(v));
  const strOrNull = (v: unknown): string | null => {
    if (v == null) return null;
    const s = String(v).trim();
    return s === '' ? null : s;
  };
  return {
    id: Number(r.id),
    fapiao_genre: r.fapiao_genre as FapiaoGenre,
    fapiao_code: str(r.fapiao_code),
    fapiao_date: str(r.fapiao_date),
    fapiao_amount: Number(r.fapiao_amount ?? 0),
    person_name: str(r.person_name),
    org_name: str(r.org_name),
    tax_no: str(r.tax_no),
    status: str(r.status) as FapiaoStatus,
    process_finished_at: strOrNull(r.process_finished_at),
    result_url: strOrNull(r.result_url),
    red_url: strOrNull(r.red_url),
    fapiao_no: strOrNull(r.fapiao_no),
    order_no: str(r.order_no).trim(),
    is_legacy: r.is_legacy === true || Number(r.is_legacy) === 1,
  };
}

/** 抬头统一用 name；接口仍传 person_name / org_name */
function titleBodyToApiFields(t: InvoiceTitleBody): Record<string, unknown> {
  const {
    fapiao_genre,
    name,
    tax_no,
    bank_name,
    bank_number,
    address,
    phone_number,
    receive_type,
    receive_to,
  } = t;
  const base: Record<string, unknown> = {
    fapiao_genre,
    name,
    receive_type,
    receive_to,
  };
  if (isIndividualGenre(fapiao_genre)) {
    base.person_name = name;
  } else {
    base.org_name = name;
    if (tax_no !== undefined) base.tax_no = tax_no;
    if (bank_name !== undefined) base.bank_name = bank_name;
    if (bank_number !== undefined) base.bank_number = bank_number;
    if (address !== undefined) base.address = address;
    if (phone_number !== undefined) base.phone_number = phone_number;
  }
  return base;
}

function buildCommitRequestBody(p: CommitInvoicePayload): Record<string, unknown> {
  const { type, amount, order_ids, start_month, end_month, ...titleBody } = p;
  return {
    type,
    amount,
    ...(order_ids !== undefined ? { order_ids } : {}),
    ...(start_month !== undefined ? { start_month } : {}),
    ...(end_month !== undefined ? { end_month } : {}),
    ...titleBodyToApiFields(titleBody),
  };
}

function buildAbandonRequestBody(p: AbandonInvoicePayload): Record<string, unknown> {
  const { reissue, title } = p;
  if (!title) return { reissue };
  return { reissue, title: titleBodyToApiFields(title) };
}

/**
 * 按月份区间查询可开票 / 已开票金额（GET /y/v1/fapiao/v2/amount）
 * 金额字段单位：分；发票管理首页余额等使用
 */
export const fetchFapiaoAmount = async (params: FapiaoAmountParams): Promise<FapiaoAmountInfo> => {
  const res = await clientFetch(`${FAPIAO_BASE}/amount`, {
    method: 'GET',
    param: params,
  });
  return assertFapiaoOk<FapiaoAmountInfo>(res);
};

/**
 * 自定义金额开具：按月份区间查询可开票金额（GET /y/v1/fapiao/v2/inv_amount）
 * 金额字段单位：分；响应结构与 amount 一致
 */
export const fetchFapiaoInvAmount = async (
  params: FapiaoAmountParams
): Promise<FapiaoAmountInfo> => {
  const res = await clientFetch(`${FAPIAO_BASE}/inv_amount`, {
    method: 'GET',
    param: params,
  });
  return assertFapiaoOk<FapiaoAmountInfo>(res);
};

/**
 * 查询开票申请记录
 * POST /y/v1/fapiao/v2/list
 * Body: { start_time, end_time, status? }；Query: current、page_size（默认 20）
 * Data: { list, total?, current?, page_size? }
 */
export const fetchFapiaoList = async (params: InvoiceListParams): Promise<FapiaoListResponse> => {
  const { page = 1, pageSize = 20, start_time, end_time, status } = params;
  const body: Record<string, unknown> = {
    start_time: start_time ?? dateToStartTimestamp(EARLIEST_INVOICE_DATE),
    end_time: end_time ?? dateToEndTimestamp(new Date()),
  };
  if (status) body.status = status;

  const res = await clientFetch(`${FAPIAO_BASE}/list`, {
    method: 'POST',
    param: { current: page, page_size: pageSize },
    body,
  });
  const data = assertFapiaoOk<{
    list?: unknown[];
    total?: number;
    current?: number;
    page_size?: number;
  }>(res);
  const rawList = Array.isArray(data.list) ? data.list : [];
  const list = rawList.map(mapFapiaoListItemToRecord);
  const page_size = data.page_size ?? pageSize;
  const current = data.current ?? page;
  let total: number;
  if (typeof data.total === 'number') {
    total = data.total;
  } else if (list.length < page_size) {
    total = (current - 1) * page_size + list.length;
  } else {
    total = current * page_size + 1;
  }
  return { list, total, current, page_size };
};

/**
 * 查询可开票订单
 * POST /y/v1/fapiao/v2/orders
 */
export const fetchFapiaoOrders = async (
  params: FapiaoOrderParams
): Promise<FapiaoOrdersResponse> => {
  const { page = 1, pageSize = 10, ...body } = params;
  const res = await clientFetch(`${FAPIAO_BASE}/orders`, {
    method: 'POST',
    param: { current: page, page_size: pageSize },
    body,
  });
  return assertFapiaoOk<FapiaoOrdersResponse>(res);
};

/**
 * 提交发票申请
 * POST /y/v1/fapiao/v2/commit
 */
export const commitFapiaoRequisition = async (payload: CommitInvoicePayload): Promise<void> => {
  await clientFetch(`${FAPIAO_BASE}/commit`, {
    method: 'POST',
    body: buildCommitRequestBody(payload),
  });
};

/**
 * 发票冲红/冲红并重开
 * POST /y/v1/fapiao/v2/abandon/:fapiao_id
 */
export const abandonFapiao = async (
  fapiaoId: number,
  payload: AbandonInvoicePayload
): Promise<void> => {
  await clientFetch(`${FAPIAO_BASE}/abandon/${fapiaoId}`, {
    method: 'POST',
    body: buildAbandonRequestBody(payload),
  });
};

/**
 * 查询发票抬头
 * GET /y/v1/fapiao/v2/title
 */
export const fetchFapiaoTitle = async (): Promise<FapiaoTitle | null> => {
  const res = await clientFetch(`${FAPIAO_BASE}/title`, {
    skipShowErrorToast: true,
  });
  return res.data || null;
};

/**
 * 保存发票抬头
 * PUT /y/v1/fapiao/v2/title
 */
export const saveFapiaoTitle = async (payload: InvoiceTitleBody): Promise<void> => {
  await clientFetch(`${FAPIAO_BASE}/title`, {
    method: 'PUT',
    body: payload,
  });
};

function mapCompanySearchRow(raw: Record<string, unknown>): CompanySearchResult | null {
  const pick = (...keys: string[]): string => {
    for (const k of keys) {
      const v = raw[k];
      if (v != null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
  };
  const name = pick('name', 'org_name', 'company_name');
  const tax_no = pick('tax_no', 'credit_code', 'tax_code');
  if (!name && !tax_no) return null;
  return {
    name: name || tax_no,
    tax_no,
    bank_name: pick('bank_name'),
    bank_number: pick('bank_number', 'bank_account'),
    address: pick('address', 'reg_address'),
    phone_number: pick('phone_number', 'phone', 'tel'),
  };
}

function normalizeCompanySearchResponse(raw: unknown): CompanySearchResult[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    return raw
      .map(item => mapCompanySearchRow(item as Record<string, unknown>))
      .filter((x): x is CompanySearchResult => x != null);
  }
  if (typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    const single = mapCompanySearchRow(o);
    if (single) return [single];
    const inner = o.data ?? o.company ?? o.result ?? o.list;
    if (inner !== undefined && inner !== raw) {
      return normalizeCompanySearchResponse(inner);
    }
  }
  return [];
}

/**
 * 获取企业抬头（自动回填）
 * POST /y/v1/fapiao/v2/company_search（accuracy: true 时 0 或 1 条）
 */
export const searchCompany = async (name: string): Promise<CompanySearchResult[]> => {
  const q = name.trim();
  if (!q) return [];
  try {
    const res = await clientFetch(`${FAPIAO_BASE}/company_search`, {
      method: 'POST',
      body: { name: q, accuracy: true },
      skipShowErrorToast: true,
    });
    return normalizeCompanySearchResponse(res.data);
  } catch {
    return [];
  }
};
