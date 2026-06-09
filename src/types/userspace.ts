// 社交平台类型
export type SocialPlatform = 'bilibili' | 'xiaohongshu' | 'douyin' | 'tiktok' | 'weibo' | 'other';

// 社交账号链接
export interface SocialHomepage {
  social_icon: SocialPlatform;
  social_url: string;
}

// 用户空间元数据
export interface UserSpaceMetadata {
  id: string;
  name: string;
  share_id: string;
  status: 'normal' | 'disable';
  level: number;
  last_share_id_update_at: string;
  avatar: string;
  introduction: string;
  auth: number;
  sub_expire_at: Record<string, string>;
  third_party_binds: {
    discord: boolean;
    github: boolean;
    google: boolean;
    h5wechat: boolean;
    phone: boolean;
    siliconcloud: boolean;
    wechat: boolean;
  };
  online_tester: boolean;
  user_level_str: string;
  space_banner: string;
  homepages: SocialHomepage[];
}

// 统计数据
export interface UserSpaceCounter {
  api_called_count: number; // AI应用/MCP被使用次数
  model_used_count: number; // 模型被使用次数
  liked_count: number; // 被点赞总数
  forked_count: number; // 被收藏次数
  workflow_downloaded_count: number; // 工作流被下载次数
  follower_count: number; // 粉丝数
  following_count: number; // 关注数
}

// 用户空间详情响应
export interface UserSpaceDetail {
  metadata: UserSpaceMetadata;
  counter: UserSpaceCounter;
  followed: boolean; // 当前用户是否已关注
}

// 任务输出类型
export type TaskOutputType = 'WEBAPP' | 'ONLINE_COMFYUI' | 'API' | 'PLAYGROUND';

// 任务输出项
export interface TaskOutput {
  id: number;
  object_url: string;
  output_ext: string;
  cost_time: number;
  audit_status: number; // 0未审查 1待审查 2通过 3未通过 4审查失败
  bizy_model_version_id: number;
  task_id: number;
  task_type: TaskOutputType;
  created_at: string;
  expired_at: string;
  draft_id?: number;
  task_name?: string;
  creation_id?: number;
  playground_output_id?: number;
}

// 任务输出列表响应
export interface TaskOutputsResponse {
  outputs: TaskOutput[];
  total: number;
  current: number;
  page_size: number;
}

// 任务输出查询参数
export interface TaskOutputsParams {
  type: TaskOutputType[] | string;
  start_time?: string;
  end_time?: string;
  task_id?: number;
  object_exts?: string[] | string;
  audit_status?: number;
  current?: number;
  page_size?: number;
}

// 关注/粉丝列表项
export interface FollowItem {
  user_id?: string;
  follower_id?: string;
  user_name: string;
  avatar: string;
  follow_at: number;
  followed?: boolean;
}

// 关注列表响应
export interface FollowListResponse {
  list: FollowItem[];
  total: number;
}

// 社交平台配置
export const SOCIAL_PLATFORMS: Record<SocialPlatform, { label: string; icon: string }> = {
  bilibili: { label: 'bilibili', icon: '/assets/images/user_space/bilibili.svg' },
  xiaohongshu: { label: '小红书', icon: '/assets/images/user_space/xiaohongshuIcon.svg' },
  douyin: { label: '抖音', icon: '/assets/images/user_space/douyinIcon.svg' },
  tiktok: { label: 'TikTok', icon: '/assets/images/user_space/douyinIcon.svg' },
  weibo: { label: '微博', icon: '/assets/images/user_space/weiboIcon.svg' },
  other: { label: '其他', icon: '/assets/images/user_space/otherIcon.svg' },
};

// 用户空间模型列表查询参数
export interface UserBizyModelsParams {
  current: number;
  page_size: number;
  keyword?: string;
  model_types?: string[];
  base_models?: string[];
  sort?: 'Recently' | 'Most Forked' | 'Most Used' | 'Most Liked' | 'Most Downloaded';
}

// 用户空间MCP服务器列表查询参数
export interface UserMcpServersParams {
  current: number;
  page_size: number;
  keyword?: string;
  sort?: 'Recently' | 'Most Forked' | 'Most Used' | 'Most Liked';
}

// 用户空间模型列表响应
export interface UserBizyModelsResponse {
  list: any[];
  total: number;
  current: number;
  page_size: number;
}

// 用户空间MCP服务器列表响应
export interface UserMcpServersResponse {
  list: any[];
  total: number;
  current: number;
  page_size: number;
}
