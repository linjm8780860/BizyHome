import { clientFetch } from '@/utils/clientFetch';
import { TaskOutputsParams, UserBizyModelsParams, UserMcpServersParams } from '@/types/userspace';

export const userspaceApi = {
  // 获取用户空间详情
  getSpaceDetail: (userId: string) => {
    return clientFetch(`/x/v1/userspace/${userId}/detail`);
  },

  // 更新空间 Banner
  updateBanner: (userId: string, bannerUrl: string) => {
    return clientFetch(`/x/v1/userspace/${userId}/banner`, {
      method: 'PUT',
      body: { banner_url: bannerUrl },
    });
  },

  // 关注/取消关注
  toggleFollow: (userId: string) => {
    return clientFetch(`/x/v1/userspace/${userId}/follow`, {
      method: 'POST',
    });
  },

  // 获取任务输出列表
  getTaskOutputs: (userId: string, params: TaskOutputsParams) => {
    return clientFetch(`/x/v1/userspace/${userId}/task/outputs_v2`, {
      method: 'GET',
      param: params,
    });
  },

  // 删除任务输出 (支持批量)
  deleteTaskOutput: (ids: number[]) => {
    return clientFetch(`/x/v1/userspace/task/outputs_v2`, {
      method: 'DELETE',
      body: { output_ids: ids },
    });
  },

  // 获取关注列表
  getFollowing: (
    userId: string,
    params: { page_size: number; follow_at?: number; current?: number }
  ) => {
    return clientFetch(`/x/v1/userspace/${userId}/following`, {
      method: 'GET',
      param: params,
    });
  },

  // 获取粉丝列表
  getFollowers: (
    userId: string,
    params: { page_size: number; follow_at?: number; current?: number }
  ) => {
    return clientFetch(`/x/v1/userspace/${userId}/followers`, {
      method: 'GET',
      param: params,
    });
  },

  // 获取用户发布/收藏的模型列表
  getUserBizyModels: (userId: string, params: UserBizyModelsParams) => {
    return clientFetch(`/x/v1/userspace/${userId}/bizy_models`, {
      method: 'GET',
      param: params,
    });
  },

  // 获取用户发布/收藏的MCP服务器列表
  getUserMcpServers: (userId: string, params: UserMcpServersParams) => {
    return clientFetch(`/x/v1/userspace/${userId}/mcp_servers`, {
      method: 'GET',
      param: params,
    });
  },
};
