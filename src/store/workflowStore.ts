import { create } from 'zustand';

interface Workflow {
  content_url: string;
  id: number;
  name: string;
  updated_at: string;
  isEditing?: boolean;
}

// 每个页面的状态类型
export interface WorkflowPageState {
  currentPage: number;
  scrollPosition: number;
  keyword?: string;
}

// 每个页面的完整状态类型（包含缓存数据）
export interface WorkflowCacheState extends WorkflowPageState {
  workflows: Workflow[];
  hasMore: boolean;
}

// 缓存更新队列，防止渲染周期内的状态更新
const updateQueue: { pageName: string; state: Partial<WorkflowCacheState> }[] = [];
let isProcessingQueue = false;

// 处理更新队列
const processUpdateQueue = (set: any) => {
  if (isProcessingQueue || updateQueue.length === 0) return;

  isProcessingQueue = true;

  setTimeout(() => {
    // 收集同一个页面的多次更新，只应用最后一次
    const updates = new Map<string, Partial<WorkflowCacheState>>();

    // 合并同一页面的多次更新
    updateQueue.forEach(({ pageName, state }) => {
      const existing = updates.get(pageName) || {};
      updates.set(pageName, { ...existing, ...state });
    });

    // 应用合并后的更新
    set((prevState: any) => {
      const newPagesCache = { ...prevState.pagesCache };

      updates.forEach((state, pageName) => {
        const currentCache = prevState.pagesCache[pageName] || {
          workflows: [],
          hasMore: true,
          currentPage: 1,
          scrollPosition: 0,
        };

        newPagesCache[pageName] = {
          ...currentCache,
          ...state,
        };
      });

      return {
        pagesCache: newPagesCache,
      };
    });

    // 清空队列
    updateQueue.length = 0;
    isProcessingQueue = false;
  }, 0);
};

// 总的状态类型
interface WorkflowStoreState {
  // 状态数据
  pageStates: Record<string, WorkflowPageState>;
  // 缓存数据
  pagesCache: Record<string, WorkflowCacheState>;

  // 更新指定页面的状态
  updatePageState: (pageName: string, state: Partial<WorkflowPageState>) => void;

  // 获取指定页面的缓存
  getCachedData: (pageName: string) => WorkflowCacheState | null;

  // 更新指定页面的缓存
  updatePageCache: (pageName: string, state: Partial<WorkflowCacheState>) => void;

  // 清除指定页面的缓存
  clearPageCache: (pageName: string) => void;

  // 清除所有缓存
  clearAllCache: () => void;
}

// 创建状态管理store
export const useWorkflowStore = create<WorkflowStoreState>()((set, get) => ({
  pageStates: {
    workbench: { currentPage: 1, scrollPosition: 0 },
  },
  pagesCache: {},

  // 更新指定页面的状态
  updatePageState: (pageName, state) => {
    set(prevState => ({
      pageStates: {
        ...prevState.pageStates,
        [pageName]: {
          ...(prevState.pageStates[pageName] || { currentPage: 1, scrollPosition: 0 }),
          ...state,
        },
      },
    }));
  },

  // 获取指定页面的缓存
  getCachedData: pageName => {
    const cache = get().pagesCache[pageName];
    return cache || null;
  },

  // 更新指定页面的缓存
  updatePageCache: (pageName, state) => {
    // 为调试添加日志
    if (state.scrollPosition !== undefined) {
      console.log('工作流缓存更新:', pageName, '滚动位置:', state.scrollPosition);
    }

    // 立即确保pageStates中也有相同的滚动位置
    if (state.scrollPosition !== undefined) {
      set(prevState => ({
        pageStates: {
          ...prevState.pageStates,
          [pageName]: {
            ...(prevState.pageStates[pageName] || { currentPage: 1, scrollPosition: 0 }),
            scrollPosition: state.scrollPosition as number,
          },
        },
      }));
    }

    // 添加到更新队列，而不是直接更新状态
    updateQueue.push({ pageName, state });
    // 处理队列
    processUpdateQueue(set);
  },

  // 清除指定页面的缓存
  clearPageCache: pageName => {
    set(prevState => {
      const nextCache = { ...prevState.pagesCache };
      delete nextCache[pageName];
      return {
        pagesCache: nextCache,
      };
    });
  },

  // 清除所有缓存
  clearAllCache: () => {
    set({ pagesCache: {} });
  },
}));

// 添加一个便捷的hook用于获取全部状态
export const useWorkflowState = () => {
  const {
    pageStates,
    updatePageState,
    getCachedData,
    updatePageCache,
    clearPageCache,
    clearAllCache,
  } = useWorkflowStore();

  return {
    pageStates,
    updatePageState,
    getCachedData,
    updatePageCache,
    clearPageCache,
    clearAllCache,
  };
};
