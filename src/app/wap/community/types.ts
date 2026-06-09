// 模型接口定义
export interface Model {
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
  type?: string;
  counter?: {
    used_count: number;
    forked_count: number;
    liked_count: number;
  };
}

// 页面缓存数据接口
export interface PageCacheData {
  models?: Model[];
  scrollPosition?: number;
  currentPage?: number;
  hasMore?: boolean;
  keyword?: string;
  sort?: string;
  baseModel?: string;
  selectedModelTypes?: string[];
  selectedBaseModels?: string[];
}

// 页面状态接口
export interface PageState {
  [key: string]: {
    currentPage?: number;
    scrollPosition?: number;
    keyword?: string;
    sort?: string;
    baseModel?: string;
    selectedModelTypes?: string[];
    selectedBaseModels?: string[];
  };
}
