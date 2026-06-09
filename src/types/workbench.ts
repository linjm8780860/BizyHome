export interface Workflow {
  id: number;
  name: string;
  content_url: string;
  updated_at: string;
  isEditing?: boolean;
}

export interface ComfyFolder {
  id: number;
  name: string;
  parent_folder_id: number;
  draft_count: number;
  sub_folder_count: number;
  created_at: string;
  updated_at: string;
}

export interface BreadcrumbItem {
  id: number;
  name: string;
}

export type SortOption = 0 | 1 | 2; // 0=创建时间, 1=修改时间, 2=名称
export type OrderBy = 0 | 1; // 0=降序, 1=升序

export type DragItemType = 'folder' | 'draft';

export interface DragActiveItem {
  type: DragItemType;
  id: number;
  name: string;
}
