export const DYNAMIC_SUB_TYPE_MAP: Record<string, string> = {
  Application: 'AI应用',
  Workflow: '工作流',
  mcp: 'MCP',
};

export const RESOURCE_TYPE_STYLES: Record<string, { background: string; color?: string }> = {
  Checkpoint: { background: 'rgba(109, 40, 217, 0.4)' },
  LoRA: { background: 'rgba(244, 63, 94, 0.4)' },
  Controlnet: { background: 'rgba(255, 255, 255, 0.4)' },
  VAE: { background: 'rgba(234, 179, 8, 0.4)' },
  UNet: { background: 'rgba(168, 85, 247, 0.4)' },
  CLIP: { background: 'rgba(251, 146, 60, 0.4)' },
  Upscaler: { background: 'rgba(69, 244, 63, 0.4)' },
  Detection: { background: 'rgba(34, 197, 94, 0.4)' },
  Other: { background: 'rgba(156, 163, 175, 0.4)' },
  Embeddings: { background: 'rgba(0, 26, 255, 0.4)' },
  Workflow: { background: 'rgba(0, 178, 255, 0.4)' },
  Application: { background: 'hsla(200, 84%, 39%, 0.40)' },
  mcp: { background: 'rgba(59, 130, 246, 0.4)' },
};

export const getResourceTagStyle = (type?: string): { background: string; color?: string } => {
  if (!type) return { background: 'rgba(156, 163, 175, 0.4)' };
  return RESOURCE_TYPE_STYLES[type] || { background: 'rgba(156, 163, 175, 0.4)' };
};

export const getDynamicSubTypeName = (subType?: string): string => {
  if (!subType) return '动态';
  return DYNAMIC_SUB_TYPE_MAP[subType] || subType;
};

export const USER_LEVEL_MAP: Record<number, string> = {
  1: '免费版',
  10: '基础版',
  20: '专业版',
};

export const getUserLevelName = (level?: number): string => {
  if (level === undefined || level === null) return '免费版';
  return USER_LEVEL_MAP[level] || '免费版';
};

export const getDynamicJumpUrl = (subType?: string, id?: string | number): string => {
  if (!id) return '';
  switch (subType) {
    case 'Workflow':
      return `/community/models/publicity/${id}`;
    case 'Application':
      return `/community/app/${id}`;
    case 'mcp':
      return `/community/mcp/${id}`;
    default:
      return '';
  }
};
