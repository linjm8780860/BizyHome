export interface OpenSourceProjectPageReq {
  current: number;
  page_size: number;
}

export interface OpenSourceProjectResp {
  id: number;
  name: string;
  intro: string;
  link: string;
  icon: string;
  created_at: string;
  updated_at: string;
  author: string;
  type: string;
  sort: number;
}

export interface OpenSourceProjectPageResp {
  list: OpenSourceProjectResp[];
  total: number;
  current: number;
  page_size: number;
}
