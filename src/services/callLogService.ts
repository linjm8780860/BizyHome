import { clientFetch } from '@/utils/clientFetch';
import { CallType, CallLogListResponse, CallLogDetail } from '@/types/callLog';

/** GET /x/v1/api_key 列表项（后端字段为 secret_key） */
export interface ApiKeyListItemRaw {
  id: number;
  secret_key?: string;
  key?: string;
  name?: string;
  user_id?: string;
  expired_at?: string | null;
}

export interface ApiKeyListResponse {
  list: ApiKeyListItemRaw[];
  total?: number;
  current?: number;
  page_size?: number;
}
export interface GetMyCallsParams {
  call_type: CallType;
  api_key?: string;
  status?: string;
  start_time?: string;
  end_time?: string;
  endpoint?: string;
  web_app_id?: number;
  request_id?: string;
  current?: number;
  page_size?: number;
  search?: string;
}

export const callLogService = {
  /**
   * 查询我的调用记录列表
   */
  getMyCalls: async (params: GetMyCallsParams): Promise<{ data: CallLogListResponse }> => {
    const { current = 1, page_size = 20, call_type, ...body } = params;

    const qs = new URLSearchParams({
      current: String(current),
      page_size: String(page_size),
      call_type,
    });
    const url = `/x/v1/modelzoo/mycalls?${qs.toString()}`;

    return clientFetch(url, {
      method: 'POST',
      body: {
        call_type,
        ...body,
      },
    });
  },

  /**
   * 查询调用记录详情
   */
  getCallDetail: async (
    callType: CallType,
    requestId: string
  ): Promise<{ data: CallLogDetail }> => {
    return clientFetch(`/x/v1/modelzoo/mycalls/${callType}/${requestId}`, {
      method: 'GET',
    });
  },
  /**
   * 获取 API Key 列表
   */
  getApiKeys: async (params: {
    current?: number;
    page_size?: number;
  }): Promise<{ data: ApiKeyListResponse }> => {
    const qs = new URLSearchParams({
      current: String(params.current || 1),
      page_size: String(params.page_size || 10),
    });
    return clientFetch(`/x/v1/api_key?${qs.toString()}`, { method: 'GET' });
  },
};
