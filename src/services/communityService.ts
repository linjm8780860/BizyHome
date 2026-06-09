import { clientFetch } from '@/utils/clientFetch';

export const communityService = {
  /**
   * 获取基础模型类型选项
   */
  getBaseModelTypes: () => {
    return clientFetch('/special/community/base_model_types');
  },

  /**
   * 批量删除模型
   */
  batchDeleteModels: (ids: number[]) => {
    return clientFetch('/x/v1/bizy_models/batch_delete', {
      method: 'DELETE',
      body: { ids },
    });
  },

  /**
   * 批量删除 MCP 服务器
   */
  batchDeleteMcpServers: (ids: number[]) => {
    return clientFetch('/x/v1/mcp_servers/batch_delete', {
      method: 'DELETE',
      body: { ids },
    });
  },

  /**
   * 批量更新模型版本公开状态
   */
  batchUpdateModelVersionsPublic: (ids: number[], isPublic: boolean) => {
    return clientFetch('/x/v1/bizy_models/versions/batch_update_public', {
      method: 'PUT',
      body: {
        ids,
        public: isPublic,
      },
    });
  },
};
