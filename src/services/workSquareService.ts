import { clientFetch } from '@/utils/clientFetch';
import { CreationsSort } from '@/types/creations';

export interface WorkOwner {
  owner_id: string;
  owner_name: string;
  owner_avatar: string;
}

export interface WorkObject {
  key: string;
  ext: string;
  height: number;
  width: number;
  size: number;
}

export interface WorkCounter {
  viewed_count: number;
  forked_count: number;
  liked_count: number;
  used_count: number;
}

export interface WorkItem {
  id: number;
  name: string;
  owner: WorkOwner;
  created_at: string;
  parent_id: number;
  pinned: boolean;
  public: boolean;
  objects: WorkObject[];
  liked: boolean;
  forked: boolean;
  counter: WorkCounter;
}

export interface WorkSquareListResponse {
  list: WorkItem[];
  total: number;
}

export interface WorkSquareParams {
  current: number;
  page_size: number;
  keyword?: string;
  sort?: string;
}

export const workSquareService = {
  getWorkList: async (params: WorkSquareParams): Promise<WorkSquareListResponse> => {
    // 映射排序参数
    const sortMapping: Record<string, CreationsSort> = {
      recommended: 'Recommend',
      newest: 'Recently',
      hottest: 'Hotest',
    };

    const apiParams = {
      current: params.current,
      page_size: params.page_size,
      keyword: params.keyword,
      sort: sortMapping[params.sort || 'recommended'] || 'Recommend',
    };

    const res = await clientFetch('/x/v1/creations/community', {
      method: 'POST',
      body: apiParams,
    });

    return {
      list: res.data.list,
      total: res.data.total,
    };
  },
};
