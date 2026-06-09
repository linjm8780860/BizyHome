export const ENV = {
  BASE_URL: process.env.E2E_BASE_URL || 'http://localhost:3000',
  /** 登录用 auth_token，每人本地 .env 配置自己的 */
  TOKEN: process.env.E2E_TOKEN || '',
  /** 发布工作流时「基础模型」下拉的 option 文案，不填则选第一项 */
  BASE_MODEL_OPTION_LABEL: process.env.E2E_BASE_MODEL_OPTION_LABEL || '',
  /** 发布工作流表单中的名称前缀（会拼时间戳防重复） */
  PUBLISH_NAME_PREFIX: process.env.E2E_PUBLISH_NAME_PREFIX || 'E2E工作流',
};
