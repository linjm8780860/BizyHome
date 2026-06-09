import { SocialHomepage } from '@/types/userspace';

// MCP详情数据接口
export interface McpDetailData {
  id: number;
  bizy_model_id: number;
  bizy_model_version_id: string;
  name: string;
  config_name: string;
  intro: string;
  description: string;
  icon: string;
  public: boolean;
  enabled: boolean;
  counter: {
    forked_count: string;
    liked_count: string;
    used_count: string;
  };
  parent_id: number;
  user_id: string;
  user_name: string;
  user_avatar: string;
  user_intro: string;
  user_homepages?: SocialHomepage[];
  user_followed?: boolean;
  original_user_id?: string;
  original_user_name?: string;
  original_user_avatar?: string;
  original_user_intro?: string;
  original_user_homepages?: SocialHomepage[];
  original_user_followed?: boolean;
  url: string;
  created_at: string;
  updated_at: string;
  forked: boolean;
  liked: boolean;
  tools: McpTool[];
  source?: 'my' | 'my_fork' | 'others'; // MCP来源
}

// MCP工具接口
export interface McpTool {
  id: number;
  name: string;
  intro: string;
  called_count: string;
  properties: McpProperty[];
}

// MCP属性接口
export interface McpProperty {
  id: number;
  input_node_id: number;
  field_label: string;
  variable_name: string;
  variable_type: string;
  variable_desc: string;
  required: boolean;
}
