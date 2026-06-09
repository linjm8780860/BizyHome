export interface CreationObject {
  key: string;
  ext: string;
  height: number;
  width: number;
  size: number;
  frame_rate?: string;
}

export interface CreationCounter {
  viewed_count: number;
  forked_count: number;
  liked_count: number;
  used_count: number;
}

export interface CreationOwner {
  owner_id: string;
  owner_name: string;
  owner_avatar: string;
  owner_introduction?: string;
  owner_homepages?: {
    social_icon: string;
    social_url: string;
  }[];
  followed?: boolean;
}

export interface Creation {
  id: number;
  name: string;
  intro: string;
  created_at: string;
  parent_id: number;
  pinned: boolean;
  public: boolean;
  objects: CreationObject[];
  counter: CreationCounter;
  owner?: CreationOwner;
  original_owner?: CreationOwner;
  liked?: boolean;
  forked?: boolean;
  watermark?: boolean;
  src_ended_at?: string;
  src_cost_time?: number | string;
  source?: 'my' | 'my_fork' | 'others';
  resources_used?: {
    webapp?: any;
    workflow?: any;
    models?: any[];
  };
  content_url?: string;
  task_id?: number;
  need_follow_to_unlock?: boolean;
  image_url?: string;
  cover_url?: string;
}

export interface CreationsListResponse {
  list: Creation[];
  total: number;
  current: number;
  page_size: number;
}

export interface PublishCreationRequest {
  name: string;
  intro?: string;
  public: boolean;
  comfy_task_output_ids: number[];
  need_follow_to_unlock?: boolean;
}

export type UpdateCreationRequest = PublishCreationRequest;

export type CreationsSort = 'Recommend' | 'Recently' | 'Hotest';
