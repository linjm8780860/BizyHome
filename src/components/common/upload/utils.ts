import { STORAGE_KEY_PREFIX } from './constants';
import { UploadState } from './types';

export function preventDefaults(e: Event): void {
  e.preventDefault();
  e.stopPropagation();
}

export const isSvgFile = (file: File): boolean => {
  return file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
};

export const isNetworkError = (errorStr: string): boolean => {
  const networkErrorPatterns = [
    'network error',
    'network timeout',
    'timeout',
    'request failed',
    'connection',
    'offline',
    'disconnected',
    'abort',
    'socket hang up',
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND',
    'ENETUNREACH',
  ];

  return networkErrorPatterns.some(pattern => errorStr.toLowerCase().includes(pattern));
};

export const isCredentialExpired = (expiration: string | number): boolean => {
  try {
    if (!expiration) {
      return true;
    }

    let expirationTime: number;

    // 处理不同格式的过期时间
    if (typeof expiration === 'number') {
      // 如果是数字，可能是Unix时间戳（秒或毫秒）
      expirationTime = expiration;
      // 如果时间戳看起来像是秒（小于某个阈值），转换为毫秒
      if (expirationTime < 1e12) {
        expirationTime = expirationTime * 1000;
      }
    } else {
      // 如果是字符串，尝试解析
      expirationTime = new Date(expiration).getTime();
    }

    const currentTime = Date.now();
    const timeDiff = expirationTime - currentTime;
    // 计算剩余分钟数（仅用于调试，已注释）
    // timeDiff / (1000 * 60);

    // 提前5分钟判断过期
    return timeDiff < 5 * 60 * 1000;
  } catch {
    return true;
  }
};

export const calculateSpeed = (
  currentSize: number,
  previousSize: number,
  deltaTime: number
): string => {
  if (deltaTime <= 0) {
    return '';
  }

  const speedInBytes = (currentSize - previousSize) / deltaTime;

  if (speedInBytes >= 1024 * 1024) {
    return `${(speedInBytes / (1024 * 1024)).toFixed(2)} MB/s`;
  } else {
    return `${(speedInBytes / 1024).toFixed(2)} KB/s`;
  }
};

export const saveUploadState = (
  data: Partial<UploadState>,
  currentState: UploadState
): UploadState => {
  try {
    const updatedState = {
      ...currentState,
      ...data,
    };

    const stateToSave = { ...updatedState };

    if (stateToSave.file) {
      stateToSave.fileName = stateToSave.file.name;
      stateToSave.fileSize = stateToSave.file.size;
      delete stateToSave.file;
    }

    if (updatedState.sha256sum) {
      const key = `${STORAGE_KEY_PREFIX}${updatedState.sha256sum}`;
      localStorage.setItem(key, JSON.stringify(stateToSave));
    }

    return updatedState;
  } catch {
    return currentState;
  }
};

export const getUploadState = (file: File, sha256sum: string): UploadState | null => {
  try {
    const key = `${STORAGE_KEY_PREFIX}${sha256sum}`;
    const savedState = localStorage.getItem(key);
    if (savedState) {
      const state = JSON.parse(savedState);

      if (state.fileName === file.name && state.fileSize === file.size) {
        return state;
      } else {
        clearUploadState(sha256sum);
        return null;
      }
    }
  } catch {}
  return null;
};

export const clearUploadState = (sha256sum: string): void => {
  try {
    const key = `${STORAGE_KEY_PREFIX}${sha256sum}`;
    localStorage.removeItem(key);
  } catch {}
};

/**
 * 校验文件是否匹配指定的 accept 规则
 * @param file 待校验的文件
 * @param accept 逗号分隔的 accept 规则字符串，如 ".png,.jpg,image/*"
 */
export function checkFileAccept(file: File, accept: string): boolean {
  let isAccepted = true;

  if (accept && accept.trim() !== '') {
    const rules = accept
      .split(',')
      .map(rule => rule.trim().toLowerCase())
      .filter(Boolean);

    const fileName = file.name.toLowerCase();
    const fileType = file.type.toLowerCase();

    isAccepted = rules.some(rule => {
      let ruleMatches = false;
      if (rule.startsWith('.')) {
        // 检查扩展名，例如 ".safetensors"
        ruleMatches = fileName.endsWith(rule);
      } else if (rule.endsWith('/*')) {
        // 检查通配符 MIME 类型，例如 "image/*"
        const category = rule.slice(0, -2);
        ruleMatches = fileType.startsWith(category + '/');
      } else {
        // 检查具体 MIME 类型，例如 "application/json"
        ruleMatches = fileType === rule;
      }
      return ruleMatches;
    });
  }

  return isAccepted;
}
