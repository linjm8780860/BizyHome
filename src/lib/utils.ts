import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// src/lib/utils.ts

/**
 * 检查字符串是否有效
 * @param value - 需要检查的字符串
 * @param minLength - 字符串的最小长度（可选，默认为 1）
 * @param maxLength - 字符串的最大长度（可选）
 * @returns 如果字符串有效，返回 true；否则返回 false
 */
export function isStringValid(
  value: string | null | undefined,
  minLength: number = 1,
  maxLength?: number
): boolean {
  // 检查是否为 null 或 undefined
  if (value == null) {
    return false;
  }

  // 检查是否为字符串类型
  if (typeof value !== 'string') {
    return false;
  }

  // 检查是否为空字符串
  if (value.trim().length < minLength) {
    return false;
  }

  // 检查是否超过最大长度
  if (maxLength !== undefined && value.length > maxLength) {
    return false;
  }

  return true;
}

export function getPlatform() {
  if (typeof window !== 'undefined') {
    // 客户端检测设备类型
    const userAgent = window.navigator.userAgent;
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      userAgent
    );
    return isMobile ? 'wap' : 'pc';
  }

  // 服务端使用环境变量
  return process.env.NEXT_PUBLIC_PLATFORM || 'pc';
}

/**
 * 格式化金币/银币数量显示
 * @param amount 金额数量，可以是字符串或数字
 * @param decimals 保留小数位数，默认为1
 * @returns 格式化后的金额字符串
 */
export function formatCoinAmount(amount: string | number, decimals = 1): string {
  // 将字符串转换为数字
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;

  // 处理非数字或无效输入
  if (isNaN(num)) return '0';

  // 格式化数字
  if (num >= 10000) {
    return `${(num / 10000).toFixed(decimals)}w`;
  } else if (num >= 1000) {
    return `${(num / 1000).toFixed(decimals)}k`;
  } else {
    return num.toString();
  }
}

export function canParseJson(json: string) {
  try {
    JSON.parse(json);
    return true;
  } catch (error) {
    console.log(error);
    return false;
  }
}

// 将分为单位的价格格式化为“元”
export function formatYuanNoFenFromCents(cents: number): string {
  if (typeof cents !== 'number' || !isFinite(cents)) return '0';
  const yuan = cents / 100;
  return yuan.toString();
}

// 将分为单位的价格格式化为带“¥ ”符号的金额，保留两位小数并在符号后加空格
export function formatYuanWithSymbolFromCents(cents: number, decimals = 2): string {
  if (typeof cents !== 'number' || !isFinite(cents)) return '¥ 0.00';
  const yuan = cents / 100;
  return `¥ ${yuan.toFixed(decimals)}`;
}

export function formatDateYYYYMMDD(dateStr: string): string {
  if (!dateStr) return '';
  const part = dateStr.split(' ')[0] || '';
  if (!part) return '';
  const [y, m, d] = part.split('-');
  if (!y || !m || !d) return part;
  const mm = String(parseInt(m, 10)).padStart(2, '0');
  const dd = String(parseInt(d, 10)).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
}

export const getComfyTaskTypeLabel = (type: string | undefined | null) => {
  switch (type) {
    case 'ONLINE_COMFYUI':
      return '在线ComfyUI';
    case 'WEBAPP':
      return 'AI应用';
    case 'API':
      return 'API';
    default:
      return type || '';
  }
};
