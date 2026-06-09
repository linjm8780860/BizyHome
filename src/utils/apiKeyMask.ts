/**
 * PC「API 密钥管理」列表隐藏态：前 4 位 + 16 个 * + 后 4 位（与 /pc/user/api-key 一致）
 */
export function maskApiKeySecret(secret: string): string {
  const s = String(secret ?? '');
  if (!s) return '';
  return `${s.substring(0, 4)}${'*'.repeat(16)}${s.slice(-4)}`;
}
