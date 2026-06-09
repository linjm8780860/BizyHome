/**
 * 从后端鉴权/授权接口的响应里抽取 API Key / 登录 token。
 *
 * 关键背景：siliconflow OAuth 回调（src/app/api/special/x/v1/auth/[provider]/callback/route.ts）
 * 会把两个东西塞在同一条 record 里：
 *   - secretKey            → BizyAir 登录 token（要写入 auth_token）
 *   - secret_key_bizyair   → 外部 SiliconFlow API key（要回传给三方应用）
 *
 * 所以 **不能用同一份字段优先级**，必须按使用场景拆开：
 *   - 登录回调（callback/page.tsx）→ extractAuthToken：优先 token / secretKey
 *   - 三方授权导出 API Key（oauth/page.tsx）→ extractBizyAirApiKey：优先 secret_key_bizyair
 */

export type ApiKeyRecord = {
  secret_key?: string;
  secretKey?: string;
  secret_key_bizyair?: string;
  refresh_token?: string;
  api_key?: string;
  key?: string;
  token?: string;
  [key: string]: unknown;
};

/**
 * 从任意 shape 的 data 里取出第一条 record：
 *   - 数组：第 0 项
 *   - { list: [...] }：list 的第 0 项
 *   - 普通对象：自身
 */
export const getFirstApiKeyRecord = (data: unknown): ApiKeyRecord | undefined => {
  if (!data) return undefined;
  if (Array.isArray(data)) return data[0] as ApiKeyRecord | undefined;

  const obj = data as { list?: unknown };
  if (Array.isArray(obj.list)) return obj.list[0] as ApiKeyRecord | undefined;
  if (typeof data === 'object') return data as ApiKeyRecord;

  return undefined;
};

/**
 * 用于登录回调：取 BizyAir 登录 token。
 * 优先级：顶层 token → record.token → record.secretKey → record.refresh_token → record.secret_key
 *
 * 注意：在 SiliconFlow OAuth 登录回调里，`secretKey` 字段承载的是 BizyAir 登录 token，
 * 而 `secret_key_bizyair` 才是外部 API key——这里**故意不取** `secret_key_bizyair`。
 */
export const extractAuthToken = (data: unknown): string => {
  if (data && typeof data === 'object' && !Array.isArray(data) && 'token' in data) {
    const token = (data as { token?: unknown }).token;
    if (typeof token === 'string' && token) return token;
  }

  const record = getFirstApiKeyRecord(data);
  if (!record) return '';

  return record.token || record.secretKey || record.refresh_token || record.secret_key || '';
};

/**
 * 用于 `/oauth` 三方授权页：取 BizyAir 自家的 API Key 回传给接入方。
 * 优先级：secret_key_bizyair → secret_key → secretKey → api_key → key
 *
 * 注意：这里**不退回** token / refresh_token——那些是登录凭证，不应当作 API Key 暴露给外部。
 */
export const extractBizyAirApiKey = (data: unknown): string => {
  const record = getFirstApiKeyRecord(data);
  if (!record) return '';

  return (
    record.secret_key_bizyair ||
    record.secret_key ||
    record.secretKey ||
    record.api_key ||
    record.key ||
    ''
  );
};
