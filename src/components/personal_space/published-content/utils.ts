export type SubTabType = 'creation' | 'application' | 'workflow' | 'model' | 'mcp';

export const SUB_TABS: { value: SubTabType; label: string }[] = [
  { value: 'creation', label: '作品' },
  { value: 'application', label: 'AI应用' },
  { value: 'workflow', label: '工作流' },
  { value: 'model', label: '模型' },
  { value: 'mcp', label: 'MCP' },
];

export const CREATION_SORT_OPTIONS = [
  { value: 'Recommend', label: '推荐' },
  { value: 'Recently', label: '最新' },
  { value: 'Hotest', label: '最热' },
];

export const MODEL_SORT_OPTIONS = [
  { value: 'Recently', label: '最近' },
  { value: 'Most Forked', label: '最多收藏' },
  { value: 'Most Used', label: '最多使用' },
  { value: 'Most Liked', label: '最多点赞' },
  { value: 'Most Downloaded', label: '最多下载' },
];

export const MCP_SORT_OPTIONS = [
  { value: 'Recently', label: '最近' },
  { value: 'Most Forked', label: '最多收藏' },
  { value: 'Most Used', label: '最多使用' },
  { value: 'Most Liked', label: '最多点赞' },
];

export const getModelTypesForTab = (tab: SubTabType): string[] => {
  switch (tab) {
    case 'application':
      return ['Application'];
    case 'workflow':
      return ['Workflow'];
    case 'model':
      return [
        'LoRA',
        'Controlnet',
        'Checkpoint',
        'VAE',
        'UNet',
        'CLIP',
        'Upscaler',
        'Detection',
        'Other',
      ];
    default:
      return ['Application'];
  }
};

/**
 * 简化异步操作的辅助函数
 */
export const safeAwait = async <T>(promise: Promise<T>): Promise<[null, T] | [Error, null]> => {
  try {
    const data = await promise;
    return [null, data];
  } catch (error) {
    return [error as Error, null];
  }
};
