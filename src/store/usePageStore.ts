import { create } from 'zustand';

interface Model {
  id: string;
  name: string;
  versions: Array<{
    id: string;
    cover_urls: string;
  }>;
  downloads: number;
  likes: number;
  favorites: number;
  base_model: string;
  created_at?: string;
  counter?: {
    used_count?: number;
    forked_count?: number;
    liked_count?: number;
  };
  type?: string;
}

// 每个页面的状态类型
export interface PageState {
  currentPage: number;
  scrollPosition: number;
  keyword?: string;
  sort?: string;
  baseModel?: string;
  activeTab?: string;
}

// 每个页面的完整状态类型（包含缓存数据）
export interface PageCacheState extends PageState {
  models: Model[];
  hasMore: boolean;
  items?: any[];
  containerWidth?: number;
}

// 缓存更新队列，防止渲染周期内的状态更新
const updateQueue: { pageName: string; state: Partial<PageCacheState> }[] = [];
let isProcessingQueue = false;

// 处理更新队列
const processUpdateQueue = (set: any) => {
  if (isProcessingQueue || updateQueue.length === 0) return;

  isProcessingQueue = true;

  setTimeout(() => {
    // 收集同一个页面的多次更新，只应用最后一次
    const updates = new Map<string, Partial<PageCacheState>>();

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
          models: [],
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
interface PageStoreState {
  // 状态数据
  pageStates: Record<string, PageState>;
  // 缓存数据
  pagesCache: Record<string, PageCacheState>;

  // 更新指定页面的状态
  updatePageState: (pageName: string, state: Partial<PageState>) => void;

  // 获取指定页面的缓存
  getCachedData: (pageName: string) => PageCacheState | null;

  // 更新指定页面的缓存
  updatePageCache: (pageName: string, state: Partial<PageCacheState>) => void;

  // 清除指定页面的缓存
  clearPageCache: (pageName: string) => void;

  // 清除所有缓存
  clearAllCache: () => void;
}

// 创建状态管理store
export const usePageStore = create<PageStoreState>()((set, get) => ({
  pageStates: {
    models: { currentPage: 1, scrollPosition: 0 },
    publicity: { currentPage: 1, scrollPosition: 0 },
    official: { currentPage: 1, scrollPosition: 0 },
    app: { currentPage: 1, scrollPosition: 0 },
    my: { currentPage: 1, scrollPosition: 0 },
    creation: { currentPage: 1, scrollPosition: 0 },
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
      const { [pageName]: _, ...rest } = prevState.pagesCache;
      console.log(_);
      return {
        pagesCache: rest,
      };
    });
  },

  // 清除所有缓存
  clearAllCache: () => {
    set({ pagesCache: {} });
  },
}));

// 添加一个便捷的hook用于获取全部状态
export const usePageState = () => {
  const {
    pageStates,
    updatePageState,
    getCachedData,
    updatePageCache,
    clearPageCache,
    clearAllCache,
  } = usePageStore();

  return {
    pageStates,
    updatePageState,
    getCachedData,
    updatePageCache,
    clearPageCache,
    clearAllCache,
  };
};
