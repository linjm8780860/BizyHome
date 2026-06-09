'use client';

import { toast } from '@/components/ui/use-toast';

type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info';

interface ShowToastOptions {
  title?: string;
  description?: string;
  type?: ToastType;
  duration?: number;
  className?: string;
  // 是否强制在 duration 到达时关闭（防止toast显示时点击其他页面导致无法自动关闭），默认开启
  forceAutoClose?: boolean;
}

/**
 * 显示通知提示
 */
export const showToast = (options: ShowToastOptions | string) => {
  // 字符串快捷用法
  if (typeof options === 'string') {
    const duration = 2000;
    const handle = toast({
      title: options,
      variant: 'default',
      duration,
    });
    // 字符串用法做兜底关闭
    setTimeout(() => handle.dismiss(), duration);
    return handle;
  }

  // 处理不同类型的通知样式
  let variant: 'default' | 'destructive' = 'default';
  if (options.type === 'error') {
    variant = 'destructive';
  }

  const duration = options.duration || 3000;
  const forceAutoClose = options.forceAutoClose ?? true;

  const handle = toast({
    title: options.title,
    description: options.description,
    variant,
    duration,
    className: options.className,
  });

  if (forceAutoClose) {
    setTimeout(() => handle.dismiss(), duration);
  }

  return handle;
};

/**
 * 显示成功通知
 */
export const showSuccessToast = (
  message: string,
  descriptionOrDuration?: string | number,
  duration?: number
) => {
  let description: string | undefined;
  let finalDuration: number | undefined = duration;

  if (typeof descriptionOrDuration === 'number') {
    finalDuration = descriptionOrDuration;
    description = undefined;
  } else {
    description = descriptionOrDuration;
  }

  return showToast({
    title: message,
    description,
    type: 'success',
    duration: finalDuration || 1000,
    className: 'bg-green-500/60 text-white border-green-600',
  });
};

/**
 * 显示错误通知
 */
export const showErrorToast = (
  message: any,
  descriptionOrDuration?: string | number,
  duration?: number
) => {
  let description: string | undefined;
  let finalDuration: number | undefined = duration;

  if (typeof descriptionOrDuration === 'number') {
    finalDuration = descriptionOrDuration;
    description = undefined;
  } else {
    description = descriptionOrDuration;
  }

  return showToast({
    title: message,
    description,
    type: 'error',
    duration: finalDuration,
    className: 'bg-red-500/60 text-white border-red-600',
  });
};

/**
 * 显示警告通知
 * @param message - 通知内容
 * @param description - 详细描述
 * @param duration - 显示时间(ms)
 */
export const showWarningToast = (
  message: string,
  descriptionOrDuration?: string | number,
  duration?: number
) => {
  let description: string | undefined;
  let finalDuration: number | undefined = duration;

  if (typeof descriptionOrDuration === 'number') {
    finalDuration = descriptionOrDuration;
    description = undefined;
  } else {
    description = descriptionOrDuration;
  }

  return showToast({
    title: message,
    description,
    type: 'warning',
    duration: finalDuration,
  });
};

/**
 * 显示信息通知
 * @param message - 通知内容
 * @param description - 详细描述
 * @param duration - 显示时间(ms)
 */
export const showInfoToast = (
  message: string,
  descriptionOrDuration?: string | number,
  duration?: number
) => {
  let description: string | undefined;
  let finalDuration: number | undefined = duration;

  if (typeof descriptionOrDuration === 'number') {
    finalDuration = descriptionOrDuration;
    description = undefined;
  } else {
    description = descriptionOrDuration;
  }

  return showToast({
    title: message,
    description,
    type: 'info',
    duration: finalDuration,
  });
};
