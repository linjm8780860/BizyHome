import { create } from 'zustand';
import { PlaygroundTaskDetail } from '../types/api';
import { playgroundService } from '@/services/playgroundService';
import { showErrorToast } from '@/utils/toast';
import { PLAYGROUND_POLLING_TASK_STATUSES } from '../constants';
import { precomputeAutoRatios } from '../utils/mediaInfo';

interface PlaygroundHistoryState {
  // 核心数据
  tasks: PlaygroundTaskDetail[];
  pollingTaskIds: Set<number | string>;

  // 比例缓存："taskId:outputId" → ratio string，由 playground 组件生命周期控制
  ratioCache: Map<string, string>;
  // ratioCache 更新时递增，供组件订阅以触发重渲染
  ratioCacheVersion: number;

  // 状态标识
  bootstrapStatus: 'idle' | 'loading' | 'ready' | 'guest';
  baseHasHistory: boolean | null;
  isLoading: boolean;
  isFiltering: boolean;
  isFetchingNextPage: boolean;
  hasMore: boolean;
  firstItemIndex: number;
  sessionTotalTasks: number;

  // 游标参数
  currentMediaType?: string;
  endTimestamp?: number;

  // 过滤参数
  filterStartTime?: number;
  filterEndTime?: number;
  filterMediaType?: string;

  // Actions
  fetchInitialHistory: (options?: {
    mediaType?: string;
    source?: 'bootstrap' | 'filter';
  }) => Promise<void>;
  fetchNextPage: () => Promise<void>;
  applyFilters: (filters: {
    filterStartTime?: number;
    filterEndTime?: number;
    filterMediaType?: string;
  }) => Promise<void>;
  resolveGuestState: () => void;
  updateTask: (
    taskId: number | string,
    updater: (task: PlaygroundTaskDetail) => PlaygroundTaskDetail
  ) => void;
  removeTask: (taskId: number | string) => void;
  addNewTask: (task: PlaygroundTaskDetail) => void;
  addPollingId: (taskId: number | string) => void;
  removePollingId: (taskId: number | string) => void;
  initRatioCache: (cache: Map<string, string>) => void;
  destroyRatioCache: () => void;
  reset: () => void;
}

export const usePlaygroundHistoryStore = create<PlaygroundHistoryState>((set, get) => ({
  tasks: [],
  pollingTaskIds: new Set(),
  ratioCache: new Map(),
  ratioCacheVersion: 0,

  bootstrapStatus: 'idle',
  baseHasHistory: null,
  isLoading: false,
  isFiltering: false,
  isFetchingNextPage: false,
  hasMore: true,
  firstItemIndex: 100000,
  sessionTotalTasks: 0,

  currentMediaType: undefined,
  endTimestamp: undefined,

  reset: () => {
    // 先清理旧缓存，避免内存泄漏
    get().ratioCache.clear();
    set({
      tasks: [],
      pollingTaskIds: new Set(),
      ratioCache: new Map(),
      ratioCacheVersion: 0,
      bootstrapStatus: 'idle',
      baseHasHistory: null,
      isLoading: false,
      isFiltering: false,
      isFetchingNextPage: false,
      hasMore: true,
      firstItemIndex: 100000,
      sessionTotalTasks: 0,
      currentMediaType: undefined,
      endTimestamp: undefined,
      filterStartTime: undefined,
      filterEndTime: undefined,
      filterMediaType: undefined,
    });
  },

  applyFilters: async filters => {
    set(filters);
    await get().fetchInitialHistory({ source: 'filter' });
  },

  resolveGuestState: () => {
    // 清理比例缓存
    get().ratioCache.clear();
    set({
      tasks: [],
      pollingTaskIds: new Set(),
      ratioCache: new Map(),
      ratioCacheVersion: 0,
      bootstrapStatus: 'guest',
      baseHasHistory: null,
      isLoading: false,
      isFiltering: false,
      isFetchingNextPage: false,
      hasMore: false,
      firstItemIndex: 100000,
      sessionTotalTasks: 0,
      currentMediaType: undefined,
      endTimestamp: undefined,
      filterStartTime: undefined,
      filterEndTime: undefined,
      filterMediaType: undefined,
    });
  },

  fetchInitialHistory: async options => {
    const source = options?.source ?? 'bootstrap';
    const isBootstrap = source === 'bootstrap';
    const { isLoading, isFiltering, filterStartTime, filterEndTime, filterMediaType } = get();

    if ((isBootstrap && isLoading) || (!isBootstrap && isFiltering)) return;

    const activeMediaType = options?.mediaType ?? filterMediaType;
    const isUnfilteredRequest =
      filterStartTime === undefined && filterEndTime === undefined && filterMediaType === undefined;

    set({
      currentMediaType: activeMediaType,
      ...(isBootstrap
        ? { isLoading: true, bootstrapStatus: 'loading' as const }
        : { isFiltering: true }),
    });

    try {
      const nowInSeconds = Math.floor(Date.now() / 1000);
      const _endTimestamp = filterEndTime ?? nowInSeconds;
      const response = await playgroundService.getTaskHistory({
        end_timestamp: _endTimestamp,
        start_timestamp: filterStartTime,
        page_size: 20,
        media_type: activeMediaType,
      });

      // 初始化时，寻找哪些处于非终态需要轮询
      const newPollingIds = new Set<number | string>();
      response.forEach(task => {
        if (PLAYGROUND_POLLING_TASK_STATUSES.includes(task.status)) {
          newPollingIds.add(task.id);
        }
      });

      // 异步计算 auto 比例的输出尺寸，不阻塞 UI 更新
      // 计算完成后递增 ratioCacheVersion 触发组件重渲染
      precomputeAutoRatios(response, get().ratioCache).then(() => {
        set(s => ({ ratioCacheVersion: s.ratioCacheVersion + 1 }));
      });

      set(state => ({
        tasks: [...response].reverse(),
        pollingTaskIds: newPollingIds,
        sessionTotalTasks:
          state.pollingTaskIds.size === 0 && newPollingIds.size > 0
            ? newPollingIds.size
            : state.sessionTotalTasks,
        hasMore: response.length === 20,
        firstItemIndex: 100000,
        endTimestamp:
          response.length > 0
            ? response[response.length - 1].created_at
            : Math.floor(Date.now() / 1000),
        baseHasHistory: isUnfilteredRequest ? response.length > 0 : state.baseHasHistory,
        bootstrapStatus: 'ready',
      }));
    } catch (error) {
      console.error('Failed to fetch initial history:', error);
      showErrorToast('获取历史记录失败，请稍后重试');
    } finally {
      set(state => ({
        isLoading: false,
        isFiltering: false,
        bootstrapStatus: state.bootstrapStatus === 'guest' ? 'guest' : 'ready',
        baseHasHistory: state.baseHasHistory === null && isBootstrap ? false : state.baseHasHistory,
      }));
    }
  },

  fetchNextPage: async () => {
    const {
      isFetchingNextPage,
      isFiltering,
      hasMore,
      currentMediaType,
      endTimestamp,
      filterStartTime,
      pollingTaskIds,
    } = get();

    // 防抖：如果没有更多，或者正在请求，或者根本没有初始游标，则不执行
    if (!hasMore || isFetchingNextPage || isFiltering || !endTimestamp) return;

    set({ isFetchingNextPage: true });

    try {
      const response = await playgroundService.getTaskHistory({
        end_timestamp: endTimestamp, // 使用上一页最后一条记录的 created_at 查它的老数据
        start_timestamp: filterStartTime,
        page_size: 20,
        media_type: currentMediaType,
      });

      if (response.length === 0) {
        set({ hasMore: false, isFetchingNextPage: false });
        return;
      }

      const newPollingIds = new Set(pollingTaskIds);
      let newRunningAdded = 0;
      response.forEach(task => {
        if (PLAYGROUND_POLLING_TASK_STATUSES.includes(task.status)) {
          if (!newPollingIds.has(task.id)) {
            newPollingIds.add(task.id);
            newRunningAdded++;
          }
        }
      });

      // 异步计算 auto 比例的输出尺寸，不阻塞 UI 更新
      precomputeAutoRatios(response, get().ratioCache).then(() => {
        set(s => ({ ratioCacheVersion: s.ratioCacheVersion + 1 }));
      });

      set(state => ({
        // 老数据（已被 reversal 翻转）加到顶部
        tasks: [...[...response].reverse(), ...state.tasks],
        pollingTaskIds: newPollingIds,
        sessionTotalTasks: state.sessionTotalTasks + newRunningAdded,
        hasMore: response.length === 20,
        endTimestamp: response[response.length - 1].created_at,
        firstItemIndex: state.firstItemIndex - response.length,
      }));
    } catch (error) {
      console.error('Failed to fetch next page of history:', error);
      // 分页加载失败通常可以重试，给出轻微提示
      showErrorToast('加载历史记录失败');
    } finally {
      set({ isFetchingNextPage: false });
    }
  },

  updateTask: (taskId, updater) => {
    set(state => {
      const taskIndex = state.tasks.findIndex(t => t.id === taskId);
      if (taskIndex === -1) return state;

      const newTasks = [...state.tasks];
      newTasks[taskIndex] = updater(newTasks[taskIndex]);
      return { tasks: newTasks };
    });
  },

  removeTask: taskId => {
    set(state => {
      const newTasks = state.tasks.filter(t => t.id !== taskId);
      const newPollingSet = new Set(state.pollingTaskIds);
      newPollingSet.delete(taskId);
      const hasActiveFilters =
        state.filterStartTime !== undefined ||
        state.filterEndTime !== undefined ||
        state.filterMediaType !== undefined;

      return {
        tasks: newTasks,
        pollingTaskIds: newPollingSet,
        baseHasHistory: !hasActiveFilters && newTasks.length === 0 ? false : state.baseHasHistory,
      };
    });
  },

  addNewTask: task => {
    set(state => {
      const newTasks = [...state.tasks, task];
      const newPollingSet = new Set(state.pollingTaskIds);

      if (PLAYGROUND_POLLING_TASK_STATUSES.includes(task.status)) {
        newPollingSet.add(task.id);
      }

      const isBecomingActive = state.pollingTaskIds.size === 0;
      const willBeActive = newPollingSet.size > 0;
      let newSessionTotal = state.sessionTotalTasks;
      if (isBecomingActive && willBeActive) {
        newSessionTotal = 1;
      } else if (willBeActive) {
        newSessionTotal += 1;
      }

      return {
        tasks: newTasks,
        pollingTaskIds: newPollingSet,
        sessionTotalTasks: newSessionTotal,
        baseHasHistory: true,
        bootstrapStatus: state.bootstrapStatus === 'idle' ? 'ready' : state.bootstrapStatus,
      };
    });

    // 异步计算 auto 比例，不阻塞 UI
    precomputeAutoRatios([task], get().ratioCache).then(() => {
      set(s => ({ ratioCacheVersion: s.ratioCacheVersion + 1 }));
    });
  },

  addPollingId: taskId => {
    set(state => {
      if (state.pollingTaskIds.has(taskId)) return state;
      const newSet = new Set(state.pollingTaskIds);
      newSet.add(taskId);
      return { pollingTaskIds: newSet };
    });
  },

  removePollingId: taskId => {
    set(state => {
      if (!state.pollingTaskIds.has(taskId)) return state;
      const newSet = new Set(state.pollingTaskIds);
      newSet.delete(taskId);
      return { pollingTaskIds: newSet };
    });
  },

  initRatioCache: cache => {
    set({ ratioCache: cache });
  },

  destroyRatioCache: () => {
    get().ratioCache.clear();
    set({ ratioCache: new Map(), ratioCacheVersion: 0 });
  },
}));
