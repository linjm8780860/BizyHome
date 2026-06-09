import { useRef, useCallback } from 'react';
import { UploadData } from './types';

interface DisableUploadRef {
  current: boolean;
  set: (value: boolean) => void;
}

export function useRetry(
  emitFn: (event: string, payload?: any) => void,
  doUpload: (data: UploadData) => Promise<any>,
  handleUploadSuccess: (data: UploadData) => Promise<void>,
  disableUploadRef: DisableUploadRef
) {
  const retryTimer = useRef<NodeJS.Timeout | null>(null);
  const retryCount = useRef(0);
  const maxRetry = useRef(5);
  const retryData = useRef<UploadData | null>(null);
  const isRetrying = useRef(false);

  const resetRetryState = useCallback(() => {
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
      retryTimer.current = null;
    }
    retryCount.current = 0;
    retryData.current = null;
    isRetrying.current = false;
  }, []);

  const setupAutoRetry = useCallback(
    (data: UploadData) => {
      // 防止重复设置重试
      if (isRetrying.current) {
        console.warn('重试已在进行中，跳过重复设置');
        return;
      }

      resetRetryState();
      isRetrying.current = true;

      retryData.current = {
        ...data,
        autoRetry: true,
      };

      emitFn('uploadInfo', {
        fileName: data.file.name,
        status: '网络错误，准备重试...',
      });

      const retryDelay = Math.min(2000 * Math.pow(2, retryCount.current), 30000);

      retryTimer.current = setTimeout(async () => {
        // 双重检查重试次数
        if (retryCount.current >= maxRetry.current) {
          console.warn(`重试次数已达上限 (${retryCount.current}/${maxRetry.current})，停止重试`);
          emitFn('uploadInfo', {
            fileName: data.file.name,
            status: '重试次数过多，请稍后再试',
          });
          disableUploadRef.set(false);
          isRetrying.current = false;
          return;
        }

        retryCount.current++;

        emitFn('uploadInfo', {
          fileName: data.file.name,
          status: `正在重试 (${retryCount.current}/${maxRetry.current})...`,
        });

        try {
          const result = await doUpload(retryData.current as UploadData);

          if (result && result.res && result.res.status === 200) {
            await handleUploadSuccess(retryData.current as UploadData);
            disableUploadRef.set(false);
            isRetrying.current = false;
          } else if (result && result.status === 'retrying') {
            // 已经在重试中，不需要其他操作
            isRetrying.current = false;
          } else {
            // 上传失败，继续重试
            isRetrying.current = false;
            if (retryCount.current < maxRetry.current) {
              setupAutoRetry(retryData.current as UploadData);
            } else {
              console.error('重试次数已达上限，停止重试');
              disableUploadRef.set(false);
            }
          }
        } catch (error) {
          console.error('重试过程中发生错误:', error);
          isRetrying.current = false;

          // 如果重试失败，继续设置下一次重试
          if (retryCount.current < maxRetry.current) {
            setupAutoRetry(retryData.current as UploadData);
          } else {
            console.error('重试次数已达上限，停止重试');
            disableUploadRef.set(false);
          }
        }
      }, retryDelay);
    },
    [emitFn, doUpload, handleUploadSuccess, disableUploadRef, resetRetryState]
  );

  return {
    resetRetryState,
    setupAutoRetry,
  };
}
