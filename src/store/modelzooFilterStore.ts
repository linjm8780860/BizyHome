import { create } from 'zustand';
import { ModelZooListItem } from '@/services/modelzooService';

/**
 * 模型列表页筛选条件与滚动位置缓存。
 *
 * 仅内存存储，不做持久化：
 * - 进详情再返回时组件会 remount，用 store 保留筛选条件与滚动位置，
 *   避免用户丢失操作上下文。
 * - 刷新页面 = 重新开始，符合用户直觉。
 */

interface ModelzooFilterState {
  selectedBaseModel: string | undefined;
  selectedCategories: string[];
  sort: 'recently_add' | 'recommend';
  layoutType: 'list' | 'grid';
  /** 列表/分类接口使用的搜索词（输入防抖后写入） */
  listKeyword: string;
  scrollTop: number;

  // 缓存的数据列表、当前页码、加载状态
  listData: ModelZooListItem[];
  currentPage: number;
  hasMore: boolean;

  setSelectedBaseModel: (baseModel: string | undefined) => void;
  setSelectedCategories: (categories: string[]) => void;
  setSort: (sort: 'recently_add' | 'recommend') => void;
  setLayoutType: (layoutType: 'list' | 'grid') => void;
  setListKeyword: (keyword: string) => void;
  setScrollTop: (scrollTop: number) => void;

  setListData: (listData: ModelZooListItem[]) => void;
  setCurrentPage: (currentPage: number) => void;
  setHasMore: (hasMore: boolean) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  selectedBaseModel: undefined as string | undefined,
  selectedCategories: [] as string[],
  sort: 'recently_add' as const,
  layoutType: 'list' as const,
  listKeyword: '',
  scrollTop: 0,

  listData: [] as ModelZooListItem[],
  currentPage: 1,
  hasMore: true,
};

export const useModelzooFilterStore = create<ModelzooFilterState>(set => ({
  ...INITIAL_STATE,

  setSelectedBaseModel: selectedBaseModel => set({ selectedBaseModel }),
  setSelectedCategories: selectedCategories => set({ selectedCategories }),
  setSort: sort => set({ sort }),
  setLayoutType: layoutType => set({ layoutType }),
  setListKeyword: listKeyword => set({ listKeyword }),
  setScrollTop: scrollTop => set({ scrollTop }),

  setListData: listData => set({ listData }),
  setCurrentPage: currentPage => set({ currentPage }),
  setHasMore: hasMore => set({ hasMore }),
  reset: () => set({ ...INITIAL_STATE }),
}));
