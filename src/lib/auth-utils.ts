/**
 * 认证脱敏工具函数
 */

export function maskIdCard(id: string): string {
  if (!id || id.length < 3) return id;
  return id[0] + '*'.repeat(id.length - 2) + id[id.length - 1];
}

export function maskCode(code: string): string {
  if (!code || code.length < 3) return code;
  return code[0] + '*'.repeat(code.length - 2) + code[code.length - 1];
}

export function maskName(name: string): string {
  if (!name) return name;
  if (name.length <= 2) return name[0] + '*';
  return name[0] + '*'.repeat(name.length - 2) + name[name.length - 1];
}
