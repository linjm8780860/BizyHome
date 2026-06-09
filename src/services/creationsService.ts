import { clientFetch } from '@/utils/clientFetch';
import {
  //   CreationsListResponse,
  PublishCreationRequest,
  UpdateCreationRequest,
  Creation,
  CreationsSort,
} from '@/types/creations';

export const creationsService = {
  /**
   * 发布作品
   */
  publishCreation: (data: PublishCreationRequest) => {
    return clientFetch('/x/v1/creations', {
      method: 'POST',
      body: data,
    });
  },

  /**
   * 更新作品
   */
  updateCreation: (id: number, data: UpdateCreationRequest) => {
    return clientFetch(`/x/v1/creations/${id}`, {
      method: 'PUT',
      body: data,
    });
  },

  /**
   * 删除作品
   */
  deleteCreation: (id: number) => {
    return clientFetch(`/x/v1/creations/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * 获取我发布的作品
   */
  getMyCreations: (params: {
    current: number;
    page_size: number;
    keyword?: string;
    sort?: CreationsSort;
  }) => {
    const query = new URLSearchParams({
      current: params.current.toString(),
      page_size: params.page_size.toString(),
      ...(params.keyword && { keyword: params.keyword }),
      ...(params.sort && { sort: params.sort }),
    });
    return clientFetch(`/x/v1/creations/my?${query.toString()}`);
  },

  /**
   * 获取其他用户的作品列表
   */
  getUserCreations: (
    userId: string,
    params: {
      current: number;
      page_size: number;
      keyword?: string;
      sort?: CreationsSort;
    }
  ) => {
    const query = new URLSearchParams({
      current: params.current.toString(),
      page_size: params.page_size.toString(),
      ...(params.keyword && { keyword: params.keyword }),
      ...(params.sort && { sort: params.sort }),
    });
    return clientFetch(`/x/v1/creations/${userId}?${query.toString()}`);
  },

  /**
   * 获取我收藏的作品
   */
  getMyForkedCreations: (params: {
    current: number;
    page_size: number;
    keyword?: string;
    sort?: CreationsSort;
  }) => {
    const query = new URLSearchParams({
      current: params.current.toString(),
      page_size: params.page_size.toString(),
      ...(params.keyword && { keyword: params.keyword }),
      ...(params.sort && { sort: params.sort }),
    });
    return clientFetch(`/x/v1/creations/my_fork?${query.toString()}`);
  },

  /**
   * 获取作品广场列表
   */
  getCommunityCreations: (params: {
    current: number;
    page_size: number;
    keyword?: string;
    sort?: CreationsSort;
  }) => {
    return clientFetch('/x/v1/creations/community', {
      method: 'POST',
      body: params,
    });
  },

  /**
   * 获取作品详情
   */
  getCreationDetail: (id: number): Promise<{ data: Creation | null; code?: number }> => {
    return clientFetch(`/x/v1/creations/${id}/detail`);
  },

  /**
   * 点赞/取消点赞作品
   */
  likeCreation: (id: number) => {
    return clientFetch(`/x/v1/creations/${id}/like`, {
      method: 'PUT',
    });
  },

  /**
   * 收藏作品
   */
  forkCreation: (id: number) => {
    return clientFetch(`/x/v1/creations/${id}/fork`, {
      method: 'POST',
    });
  },

  /**
   * 取消收藏作品
   */
  unforkCreation: (forkedCreationId: number) => {
    return clientFetch(`/x/v1/creations/${forkedCreationId}/unfork`, {
      method: 'DELETE',
    });
  },

  /**
   * 批量更新作品公开状态
   */
  batchUpdateCreationsPublic: (ids: number[], isPublic: boolean) => {
    return clientFetch('/x/v1/creations/batch_update_public', {
      method: 'PUT',
      body: {
        ids,
        public: isPublic,
      },
    });
  },

  /**
   * 批量删除作品
   */
  batchDeleteCreations: (ids: number[]) => {
    return clientFetch('/x/v1/creations/batch_delete', {
      method: 'DELETE',
      body: { ids },
    });
  },

  /**
   * 作品图片识别文本
   */
  visionText: async (url: string) => {
    return clientFetch('/x/v1/creations/vision/text', {
      method: 'POST',
      body: { url },
    });
  },
};
