export interface ModelVersion {
  id: string;
  name: string;
  description: string;
  cover_urls: string[];
  created_at: string;
  updated_at: string;
  version: string;
  sign: string;
  file_name: string;
  file_size: number;
  base_model: string;
  intro: string;
  review_state?: number;
  review_result?: string;
  review_at?: string;
  user_id?: string;
  user_name?: string;
  user_avatar?: string;
  user_followed?: boolean;
  parent_id?: number;
  original_user_id?: string;
  original_user_name?: string;
  original_user_avatar?: string;
  original_user_followed?: boolean;
  public?: boolean;
  counter: {
    liked_count: number;
    forked_count: number;
    download_count: number;
    used_count?: number;
  };
  liked: boolean;
  forked: boolean;
  ref_web_app_id?: number;
  ref_bizy_model_id?: number;
  edit_draft_id?: number;
}

export interface Model {
  id: string;
  name: string;
  description: string;
  type: string;
  versions: ModelVersion[];
  tags?: string[];
  user_id?: string;
  counter: {
    liked_count: number;
    forked_count: number;
    downloaded_count: number;
    used_count?: number;
  };
  created_at: string;
  updated_at: string;
  source?: 'my' | 'my_fork' | 'others';
}

export interface ModelDetailError {
  status?: number;
  code?: number | string;
  message?: string;
}
