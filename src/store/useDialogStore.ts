import { create } from 'zustand';

// Dialog 中使用的 ListItem 类型
export interface DialogListItem {
  id: string | number;
  name: string;
  metadata?: any;
}

/**
 * 每个详细页面的数据缓存
 * 使用路径格式的 cacheKey: contentId/contentTab/filterTab
 */
export interface TabDataCache {
  items: DialogListItem[];
  hasMore: boolean;
  currentPage: number;
  scrollPosition: number;
  filters: Record<string, any>; // 该 tab 的筛选条件
}

/**
 * 侧边栏tab（contentId）的选择状态
 * 用于恢复每个侧边栏tab的contentTab和filterTab选择
 * 结构：contentId -> contentTab -> filterTab
 */
export interface ContentSelection {
  // contentTabId -> filterTabId 的映射
  // 每个 contentTab 对应一个 filterTab
  contentTabFilterMap: Record<string, string>;
  // 当前选中的 contentTab（用于快速访问）
  selectedContentTab?: string;
}

/**
 * 选中状态缓存（用于恢复）
 * 按照侧边栏tab（contentId）存储选择状态
 */
export interface SelectionCache {
  // contentId -> ContentSelection
  // 存储每个侧边栏tab的contentTab和filterTab选择
  contentSelections: Record<string, ContentSelection>;
}

/**
 * 生成路径格式的 cacheKey: contentId/contentTab/filterTab
 * 用于存储每个详细页面的状态
 */
export const generateCacheKey = (
  contentId: string,
  contentTab: string,
  filterTab: string
): string => {
  return `${contentId}/${contentTab}/${filterTab}`;
};

/**
 * 从路径中解析出各个部分
 */
export const parseCacheKey = (
  cacheKey: string
): { contentId: string; contentTab: string; filterTab: string } | null => {
  const parts = cacheKey.split('/');
  if (parts.length === 3) {
    return {
      contentId: parts[0],
      contentTab: parts[1],
      filterTab: parts[2],
    };
  }
  return null;
};

/**
 * 缓存更新队列，防止渲染周期内的状态更新
 */
interface UpdateQueueItem {
  cacheKey: string;
  state: Partial<TabDataCache>;
  updateSelection?: {
    contentId: string;
    contentTab: string;
    filterTab: string;
  };
}

const updateQueue: UpdateQueueItem[] = [];
let isProcessingQueue = false;

/**
 * 处理更新队列，合并同一路径的多次更新
 */
const processUpdateQueue = (set: any) => {
  if (isProcessingQueue || updateQueue.length === 0) return;

  isProcessingQueue = true;

  setTimeout(() => {
    // 收集同一个路径的多次更新，只应用最后一次
    const tabUpdates = new Map<string, Partial<TabDataCache>>();
    const selectionUpdates = new Map<string, ContentSelection>();

    // 合并同一路径的多次更新
    updateQueue.forEach(({ cacheKey, state, updateSelection }) => {
      // 更新 tab 数据
      if (state && Object.keys(state).length > 0) {
        const existing = tabUpdates.get(cacheKey) || {};
        tabUpdates.set(cacheKey, { ...existing, ...state });
      }

      // 更新选中状态（按照侧边栏tab存储）
      if (updateSelection) {
        const existingSelection = selectionUpdates.get(updateSelection.contentId);
        if (existingSelection) {
          // 如果已存在，更新对应 contentTab 的 filterTab，并更新 selectedContentTab
          selectionUpdates.set(updateSelection.contentId, {
            selectedContentTab: updateSelection.contentTab,
            contentTabFilterMap: {
              ...existingSelection.contentTabFilterMap,
              [updateSelection.contentTab]: updateSelection.filterTab,
            },
          });
        } else {
          // 如果不存在，创建新的选择状态
          selectionUpdates.set(updateSelection.contentId, {
            selectedContentTab: updateSelection.contentTab,
            contentTabFilterMap: {
              [updateSelection.contentTab]: updateSelection.filterTab,
            },
          });
        }
      }
    });

    // 应用合并后的更新
    set((prevState: any) => {
      const newDialogCache = { ...prevState.dialogCache };
      const newSelectionCache = { ...prevState.selectionCache };

      // 更新 tab 数据
      tabUpdates.forEach((state, cacheKey) => {
        const existing = newDialogCache[cacheKey] || {};
        newDialogCache[cacheKey] = { ...existing, ...state };
      });

      // 更新选中状态（按照侧边栏tab存储）
      selectionUpdates.forEach((selection, contentId) => {
        const existingSelection = newSelectionCache.contentSelections[contentId];
        if (existingSelection) {
          // 合并现有的选择状态，保留其他 contentTab 的 filterTab
          newSelectionCache.contentSelections[contentId] = {
            selectedContentTab: selection.selectedContentTab,
            contentTabFilterMap: {
              ...existingSelection.contentTabFilterMap,
              ...selection.contentTabFilterMap,
            },
          };
        } else {
          // 直接设置新的选择状态
          newSelectionCache.contentSelections[contentId] = selection;
        }
      });

      return {
        dialogCache: newDialogCache,
        selectionCache: newSelectionCache,
      };
    });

    // 清空队列
    updateQueue.length = 0;
    isProcessingQueue = false;
  }, 0);
};

/**
 * 当前上下文状态（用于多个组件共享当前状态）
 * 只存储 cacheKey，contentTab 和 filterTab 可以从 contentSelections 获取
 */
export interface CurrentContext {
  cacheKey: string;
  contentId: string; // 用于快速获取 contentSelections
}

/**
 * 对话框配置类型
 */
export interface DialogConfig {
  widgetType: string;
  config: Record<string, any>;
  nodeId: number;
  widgetName: string;
}

/**
 * 总的状态类型（以路径为 cacheKey）
 * cacheKey 格式：contentId/contentTab/filterTab
 */
interface DialogStoreState {
  // 以路径为键的缓存：cacheKey -> TabDataCache
  // 存储每个详细页面的状态（数据、滚动位置、页码等）
  dialogCache: Record<string, TabDataCache>;

  // 选中状态缓存（按照侧边栏tab存储）
  // 用于恢复每个侧边栏tab的contentTab和filterTab选择
  selectionCache: SelectionCache;

  // 当前上下文状态
  currentContext: CurrentContext | null;

  // 对话框状态
  dialogOpen: boolean;
  dialogConfig: DialogConfig | null;

  // 设置当前上下文
  setCurrentContext: (context: CurrentContext | null) => void;

  // 打开对话框
  openDialog: (widgetType: string, payload?: any) => void;

  // 关闭对话框
  closeDialog: () => void;

  // 获取指定路径的缓存
  getTabCache: (cacheKey: string) => TabDataCache | null;

  // 获取指定侧边栏tab的选择状态
  getContentSelection: (contentId: string) => ContentSelection | null;

  // 获取选中的 contentTab（通过侧边栏id）
  getSelectedContentTab: (contentId: string) => string | null;

  // 获取选中的 filterTab（通过侧边栏id，会先获取选中的 contentTab，再获取对应的 filterTab）
  getSelectedFilterTab: (contentId: string) => string | null;

  // 通过 contentId 和 contentTab 获取对应的 filterTab
  getFilterTabByContentTab: (contentId: string, contentTab: string) => string | null;

  // 更新指定路径的缓存数据
  updateTabCache: (cacheKey: string, data: Partial<TabDataCache>) => void;

  // 更新侧边栏tab的选择状态（同时更新contentTab和filterTab）
  updateContentSelection: (contentId: string, contentTab: string, filterTab: string) => void;

  // 更新滚动位置和页码
  updateScrollPosition: (cacheKey: string, scrollPosition: number, currentPage?: number) => void;

  // 清除指定侧边栏tab的所有缓存
  clearContentCache: (contentId: string) => void;

  // 根据 cacheKey 删除缓存（不删除选择缓存）
  clearCacheByKey: (cacheKey: string) => void;

  // 清除所有缓存
  clearAllCache: () => void;
}

/**
 * 创建状态管理store（以路径为 cacheKey）
 * 按照侧边栏tab存储选择状态，按照路径cacheKey存储详细页面状态
 */
export const useDialogStore = create<DialogStoreState>()((set, get) => ({
  dialogCache: {},
  selectionCache: {
    contentSelections: {},
  },
  currentContext: null,
  dialogOpen: false,
  dialogConfig: null,

  // 设置当前上下文
  setCurrentContext: (context: CurrentContext | null) => {
    set({ currentContext: context });
  },

  // 打开对话框
  openDialog: (widgetType: string, payload: any = {}) => {
    set({
      dialogOpen: true,
      dialogConfig: {
        widgetType,
        config: payload.config || {},
        nodeId: payload.nodeId || 0,
        widgetName: payload.widgetName || '',
      },
    });
  },

  // 关闭对话框
  closeDialog: () => {
    set({
      dialogOpen: false,
      dialogConfig: null,
    });
  },

  // 获取指定路径的缓存
  getTabCache: cacheKey => {
    const cache = get().dialogCache[cacheKey];
    return cache || null;
  },

  // 获取指定侧边栏tab的选择状态
  getContentSelection: contentId => {
    const selectionCache = get().selectionCache;
    return selectionCache.contentSelections[contentId] || null;
  },

  // 获取选中的 contentTab（通过侧边栏id）
  getSelectedContentTab: contentId => {
    const selection = get().getContentSelection(contentId);
    return selection?.selectedContentTab || null;
  },

  // 获取选中的 filterTab（通过侧边栏id，会先获取选中的 contentTab，再获取对应的 filterTab）
  getSelectedFilterTab: contentId => {
    const selection = get().getContentSelection(contentId);
    if (!selection?.selectedContentTab) return null;
    // 通过选中的 contentTab 获取对应的 filterTab
    return selection.contentTabFilterMap?.[selection.selectedContentTab] || null;
  },

  // 通过 contentId 和 contentTab 获取对应的 filterTab
  getFilterTabByContentTab: (contentId, contentTab) => {
    const selection = get().getContentSelection(contentId);
    if (!selection || !contentTab) return null;
    // 直接从 contentTabFilterMap 中获取对应 contentTab 的 filterTab
    return selection.contentTabFilterMap?.[contentTab] || null;
  },

  // 更新指定路径的缓存数据
  updateTabCache: (cacheKey, data) => {
    // 添加到更新队列
    updateQueue.push({
      cacheKey,
      state: data,
    });
    // 处理队列
    processUpdateQueue(set);
  },

  // 更新侧边栏tab的选择状态（同时更新contentTab和filterTab）
  updateContentSelection: (contentId, contentTab, filterTab) => {
    updateQueue.push({
      cacheKey: '', // 不需要 cacheKey
      state: {},
      updateSelection: {
        contentId,
        contentTab,
        filterTab,
      },
    });
    processUpdateQueue(set);
  },

  // 更新滚动位置和页码
  updateScrollPosition: (cacheKey, scrollPosition, currentPage) => {
    updateQueue.push({
      cacheKey,
      state: {
        scrollPosition,
        ...(currentPage !== undefined && { currentPage }),
      },
    });
    processUpdateQueue(set);
  },

  // 清除指定侧边栏tab的所有缓存
  clearContentCache: contentId => {
    set(prevState => {
      const newDialogCache = { ...prevState.dialogCache };
      const newSelectionCache = { ...prevState.selectionCache };

      // 删除所有以该contentId开头的缓存
      Object.keys(newDialogCache).forEach(key => {
        if (key.startsWith(`${contentId}/`)) {
          delete newDialogCache[key];
        }
      });

      // 删除该contentId的选择状态
      const nextContentSelections = { ...newSelectionCache.contentSelections };
      delete nextContentSelections[contentId];
      newSelectionCache.contentSelections = nextContentSelections;

      return {
        dialogCache: newDialogCache,
        selectionCache: newSelectionCache,
      };
    });
  },

  // 根据 cacheKey 删除缓存（不删除选择缓存）
  clearCacheByKey: cacheKey => {
    set(prevState => {
      const newDialogCache = { ...prevState.dialogCache };

      // 只删除指定的 cacheKey，不删除选择缓存
      if (newDialogCache[cacheKey]) {
        delete newDialogCache[cacheKey];
        return {
          dialogCache: newDialogCache,
        };
      }

      return prevState;
    });
  },

  // 清除所有缓存
  clearAllCache: () => {
    set({
      dialogCache: {},
      selectionCache: {
        contentSelections: {},
      },
    });
  },
}));

/**
 * 便捷的hook用于获取全部状态
 */
export const useDialogState = () => {
  const {
    currentContext,
    setCurrentContext,
    getTabCache,
    getContentSelection,
    getSelectedContentTab,
    getSelectedFilterTab,
    getFilterTabByContentTab,
    updateTabCache,
    updateContentSelection,
    updateScrollPosition,
    clearContentCache,
    clearCacheByKey,
    clearAllCache,
    dialogOpen,
    dialogConfig,
    openDialog,
    closeDialog,
  } = useDialogStore();

  return {
    currentContext,
    setCurrentContext,
    getTabCache,
    getContentSelection,
    getSelectedContentTab,
    getSelectedFilterTab,
    getFilterTabByContentTab,
    updateTabCache,
    updateContentSelection,
    updateScrollPosition,
    clearContentCache,
    clearCacheByKey,
    clearAllCache,
    dialogOpen,
    dialogConfig,
    openDialog,
    closeDialog,
  };
};
