import { SocialHomepage } from '@/types/userspace';

// WebApp详情数据接口
export interface WebAppDetailData {
  id: number;
  name: string;
  description?: string;
  intro?: string;
  cover_urls?: string[];
  user_id: string;
  user_name?: string;
  user_avatar?: string;
  user_homepages?: SocialHomepage[];
  user_followed?: boolean;
  parent_id?: number;
  original_user_id?: string;
  original_user_name?: string;
  original_user_avatar?: string;
  original_user_homepages?: SocialHomepage[];
  original_user_followed?: boolean;
  public: boolean;
  enabled: boolean;
  counter: {
    forked_count: number;
    liked_count: number;
    used_count: number;
  };
  created_at: string;
  updated_at: string;
  forked: boolean;
  liked: boolean;
  input_nodes?: any[];
  tags?: string[];
  mcp_id?: number;
  base_model?: string;
  workflow_id?: number;
  draft_id?: number;
  edit_draft_id?: number;
  ref_workflow_id?: number;
  ref_bizy_model_id?: number;
  source?: 'my' | 'my_fork' | 'others'; // WebApp来源
}
