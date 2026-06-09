// 模型接口定义
export interface Model {
  id: string;
  name: string;
  versions: Array<{
    id: string;
    cover_urls: string;
    draft_id?: string;
    edit_draft_id?: number;
    base_model?: string;
    version?: string;
    sign?: string;
    public?: boolean;
    available?: boolean;
    file_name?: string;
    bizy_model_id?: number;
    counter?: any;
    review_state?: number;
    review_result?: string;
    review_at?: string;
    user_id?: string;
    user_name?: string;
    user_avatar?: string;
    original_user_id?: string;
    original_user_name?: string;
    original_user_avatar?: string;
  }>;
  downloads: number;
  likes: number;
  favorites: number;
  base_model: string;
  type?: string;
  tags?: string[];
  counter?: {
    used_count: number;
    forked_count: number;
    liked_count: number;
    downloaded_count?: number; // 工作流模型专用
  };
  source?: 'my' | 'my_fork' | 'others'; // 模型来源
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

export interface McpServer {
  id: string;
  name: string;
  description: string;
  intro?: string;
  user_name: string;
  user_avatar: string;
  created_at: string;
  updated_at: string;
  call_count: number;
  fork_count: number;
  like_count: number;
  star_count: number;
  tags: string[];
  icon?: string;
  counter?: {
    forked_count: number;
    liked_count: number;
    used_count?: number;
  };
}
