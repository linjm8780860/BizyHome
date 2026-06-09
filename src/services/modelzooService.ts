import { clientFetch } from '@/utils/clientFetch';

export interface CategoryStat {
  category: string;
  api_count: number;
}

export interface TrdApiInputParam {
  field_name: string;
  field_type: string;
  field_options: Record<string, any>;
  field_label: string;
  field_value: any;
  sort: number;
  field_tooltip: string;
  variable_type: string;
  variable_name: string;
  required: boolean;
  billable?: boolean;
  billing_dim?: boolean;
  auto_fill_on_missing?: boolean;
  auto_fill_value?: any;
}

export interface RelatedCategory {
  children?: any;
  category: string;
  id: number;
  endpoint?: string;
}

export interface TrdApiRecordOutputs {
  texts: string[];
  images: string[];
  videos: string[];
  audios: string[];
}

export interface ModelDetail {
  id: number;
  display_name: string;
  description: string;
  category: string;
  model_name: string;
  endpoint: string;
  status: string;
  gray: boolean;
  deprecated: boolean;
  new_tag: boolean;
  need_auth: number;
  owner: string;
  manufacturer: string;
  icon_url: string;
  background_url: string;
  sort: number;
  related_categories: RelatedCategory[];
  input_params: TrdApiInputParam[];
  outputs_example: Record<string, string[]>;
  billing_unit?: string;
}

export interface IndicativePriceResponse {
  result: string;
  coin_type: number;
}

export interface TaskResponse {
  request_id: string;
}

export interface TaskStatus {
  request_id: string;
  status: string;
  message: string | null;
  created_at: string;
  executed_at: string;
  ended_at: string | null;
  outputs: Record<string, string[] | Record<string, any>> | null;
  cost_times: {
    inference_duration: number;
    total_cost_time: number;
  } | null;
}

export const TERMINAL_STATES = ['Success', 'Failed'] as const;

export function isTerminalStatus(status: string): boolean {
  return (TERMINAL_STATES as readonly string[]).includes(status);
}

export function parseOutputs(
  outputs: Record<string, string[] | Record<string, any>> | null
): TrdApiRecordOutputs {
  const result: TrdApiRecordOutputs = { texts: [], images: [], videos: [], audios: [] };
  if (!outputs) return result;
  for (const [key, value] of Object.entries(outputs)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      if (!value.length) continue;
      const lk = key.toLowerCase();
      if (lk.includes('image') || lk.includes('img')) result.images.push(...value);
      else if (lk.includes('video')) result.videos.push(...value);
      else if (lk.includes('audio')) result.audios.push(...value);
      else result.texts.push(...value);
    } else if (typeof value === 'object') {
      const formatted = JSON.stringify(value, null, 2);
      if (formatted && formatted !== '{}') result.texts.push(formatted);
    }
  }
  return result;
}

export interface ModelZooListItem {
  id: number;
  display_name: string;
  description: string;
  category: string;
  model_name: string;
  endpoint: string;
  base_model: string;
  status: string;
  gray: boolean;
  deprecated: boolean;
  new_tag: boolean;
  need_auth: number;
  created_at: string;
  updated_at: string;
  owner: string;
  manufacturer: string;
  icon_url: string;
  background_url: string;
  sort: number;
  sub_category?: string;
}

export interface ModelZooListParams {
  current?: number;
  page_size?: number;
  sort?: string;
  /** query：搜索关键词 */
  keyword?: string;
  base_model?: string;
  categories?: string[];
  show_deprecated?: boolean;
}

export interface ModelZooListResponse {
  list: ModelZooListItem[];
  total: number;
}

export interface PriceColumn {
  variable_name: string;
  field_label: string;
}

export interface PriceCell {
  variable_name: string;
  value_str: string;
  amount?: number;
  unit_key?: string;
  unit_name?: string;
}

export interface PriceTable {
  columns: PriceColumn[];
  cells: PriceCell[][];
  simple_price_text: string;
  additional_price_text: string;
  additional_table?: string;
}

export interface Benefit {
  rpd: number;
  rph: number;
  rpm: number;
  [key: string]: number | undefined;
}

export interface PriceTableResponse {
  price_table: PriceTable;
  benefit: Benefit;
}

export const modelzooService = {
  getCategories: async (params?: {
    show_deprecated?: boolean;
    base_model?: string;
    keyword?: string;
  }): Promise<{ data: { list: CategoryStat[] } }> => {
    const qs = new URLSearchParams();
    if (params?.show_deprecated) qs.append('show_deprecated', 'true');
    if (params?.base_model) qs.append('tags', params.base_model);
    const kw = params?.keyword?.trim();
    if (kw) qs.append('keyword', kw);
    const query = qs.toString();
    const path = query ? `/x/v1/modelzoo/categories?${query}` : '/x/v1/modelzoo/categories';
    return clientFetch(path, { method: 'GET' });
  },

  getBaseModelTags: async (): Promise<{ data: { tags: string[] } }> => {
    return clientFetch('/x/v1/modelzoo/tags', {
      method: 'GET',
    });
  },

  getList: async (params: ModelZooListParams): Promise<{ data: ModelZooListResponse }> => {
    const { current, page_size, sort, keyword, base_model, categories, show_deprecated } = params;

    const query: Record<string, string | number> = {
      page_size: page_size ?? 20,
      sort: sort ?? 'recently_add',
    };
    if (current != null && current > 0) {
      query.current = current;
    }
    const kw = keyword?.trim();
    if (kw) {
      query.keyword = kw;
    }

    const body: Record<string, unknown> = {};
    if (base_model) body.tags = [base_model];
    if (categories && categories.length > 0) body.categories = categories;
    if (show_deprecated != null) body.show_deprecated = show_deprecated;

    return clientFetch('/x/v1/modelzoo/list', {
      method: 'POST',
      param: query,
      body: Object.keys(body).length > 0 ? body : {},
      skipShowErrorToast: true,
    });
  },

  getPriceTable: async (endpoint: string): Promise<{ data: PriceTableResponse }> => {
    return clientFetch(`/x/v1/modelzoo/price_table/${endpoint}`, {
      method: 'GET',
    });
  },

  getDetail: async (endpoint: string): Promise<{ data: ModelDetail }> => {
    return clientFetch(`/x/v1/modelzoo/detail/${endpoint}`, { method: 'GET' });
  },

  getIndicativePrice: async (
    endpoint: string,
    params: Record<string, any>
  ): Promise<{ data: IndicativePriceResponse }> => {
    return clientFetch(`/x/v1/modelzoo/indicative_price/${endpoint}`, {
      method: 'POST',
      body: params,
    });
  },

  createTask: async (
    endpoint: string,
    params: Record<string, any>
  ): Promise<{ data: TaskResponse }> => {
    return clientFetch(`/x/v1/modelzoo/tasks/${endpoint}`, {
      method: 'POST',
      body: params,
    });
  },

  pollTask: async (requestId: string): Promise<{ data: TaskStatus }> => {
    return clientFetch(`/x/v1/modelzoo/tasks/${requestId}`, {
      method: 'GET',
    });
  },
};
