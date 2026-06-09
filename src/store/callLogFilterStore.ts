import { create } from 'zustand';
import { DateRange } from 'react-day-picker';
import { CallLogItem, CallType } from '@/types/callLog';

/**
 * 调用记录列表筛选与缓存。
 *
 * 仅内存存储，不做 localStorage / sessionStorage 持久化：
 * - api_key 等属于敏感信息，不应落盘或暴露在 URL 上；
 * - 列表缓存 logs：进详情再返回时组件会 remount，用 store 保留已拉取的数据与滚动位置，
 *   避免重复请求；条数随分页自然增长，由接口 total / 空页决定何时停止加载。
 *   滚动性能由虚拟列表负责，不在这里人为截断条数。
 */
interface CallLogFilterState {
  callType: CallType;
  status: string;
  requestId: string;
  webAppId: string;
  endpoint: string;
  selectedApiKey: string;
  dateRange: DateRange | undefined;
  /** 用户曾清空创建时间；为 true 时不自动套「昨天零点～今天」默认范围 */
  createdTimeFilterCleared: boolean;

  /** 当前查询条件下已加载的列表（会话内内存缓存） */
  logs: CallLogItem[];
  /** 下次 loadMore 时请求的 current（已加载完最后一页时与 hasMore=false 同步） */
  nextPage: number;
  hasMore: boolean;
  /** 列表滚动位置，返回详情后用于还原 */
  scrollTop: number;

  setCallType: (callType: CallType) => void;
  setStatus: (status: string) => void;
  setRequestId: (requestId: string) => void;
  setWebAppId: (webAppId: string) => void;
  setEndpoint: (endpoint: string) => void;
  setSelectedApiKey: (selectedApiKey: string) => void;
  setDateRange: (dateRange: DateRange | undefined) => void;

  setLogs: (updater: CallLogItem[] | ((prev: CallLogItem[]) => CallLogItem[])) => void;
  setNextPage: (nextPage: number) => void;
  setHasMore: (hasMore: boolean) => void;
  setScrollTop: (scrollTop: number) => void;
  resetList: () => void;
  reset: () => void;
  /** 从详情页等携带 ?endpoint= 进入记录页时一次性写入筛选并清空列表缓存 */
  applyEndpointQueryFromUrl: (endpoint: string, defaultDateRange?: DateRange) => void;
}

const INITIAL_FILTERS = {
  callType: 'trd_api_record' as CallType,
  status: '',
  requestId: '',
  webAppId: '',
  endpoint: '',
  selectedApiKey: '',
  dateRange: undefined as DateRange | undefined,
  createdTimeFilterCleared: false,
};

const INITIAL_LIST = {
  logs: [] as CallLogItem[],
  nextPage: 1,
  hasMore: true,
  scrollTop: 0,
};

export const useCallLogFilterStore = create<CallLogFilterState>(set => ({
  ...INITIAL_FILTERS,
  ...INITIAL_LIST,

  setCallType: callType =>
    set(() => ({
      ...INITIAL_FILTERS,
      ...INITIAL_LIST,
      callType,
    })),
  setStatus: status => set({ status }),
  setRequestId: requestId => set({ requestId }),
  setWebAppId: webAppId => set({ webAppId }),
  setEndpoint: endpoint => set({ endpoint }),
  setSelectedApiKey: selectedApiKey => set({ selectedApiKey }),
  setDateRange: dateRange =>
    set({
      dateRange,
      createdTimeFilterCleared: dateRange === undefined,
    }),

  setLogs: updater =>
    set(state => ({
      logs: typeof updater === 'function' ? updater(state.logs) : updater,
    })),
  setNextPage: nextPage => set({ nextPage }),
  setHasMore: hasMore => set({ hasMore }),
  setScrollTop: scrollTop => set({ scrollTop }),
  resetList: () => set(() => ({ ...INITIAL_LIST })),
  reset: () => set(() => ({ ...INITIAL_FILTERS, ...INITIAL_LIST })),
  applyEndpointQueryFromUrl: (endpoint, defaultDateRange) =>
    set(() => ({
      ...INITIAL_FILTERS,
      ...INITIAL_LIST,
      callType: 'trd_api_record' as CallType,
      endpoint: endpoint.trim(),
      dateRange: defaultDateRange,
    })),
}));
