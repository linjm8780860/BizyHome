import { useState, useCallback } from 'react';
import OSS from 'ali-oss';
import { MULTIPART_UPLOAD_CONFIG } from './constants';
import { UploadData, UploadState } from './types';
import {
  calculateSpeed,
  clearUploadState,
  getUploadState,
  isCredentialExpired,
  isNetworkError,
  saveUploadState,
} from './utils';
import { useRetry } from './useRetry';
import { creatClient } from './ossClient';
import { clientFetch } from '@/utils/clientFetch';

export function useUpload(modelType: string, emitFn: (event: string, payload?: any) => void) {
  const [uploadState, setUploadState] = useState<UploadState>({});
  const [client, setClient] = useState<any>(null);
  const [progress, setProgress] = useState(0);
  const [disableUpload, setDisableUpload] = useState(false);
  const [uploadSuccessful, setUploadSuccessful] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetryCount = 3;

  const onProgress = useCallback(
    (p: number) => {
      const progressValue = p || 0.0001;
      setProgress(progressValue);
      emitFn('progress', Number((progressValue * 100).toFixed(2)));
    },
    [emitFn]
  );

  const handleUploadSuccess = useCallback(
    async (data: UploadData, retryInstance: any) => {
      retryInstance.resetRetryState();
      setRetryCount(0); // 重置重试次数

      await clientFetch('/x/v1/files', {
        method: 'POST',
        body: {
          md5_hash: data.md5Hash,
          sign: data.sha256sum,
          object_key: data.objectKey,
          type: modelType,
        },
      });
      emitFn('success', {
        sha256sum: data.sha256sum,
        object_key: data.file.name,
      });
      setUploadSuccessful(true);
      emitFn('uploadInfo', {
        fileName: data.file.name,
        speed: '',
        status: '上传完成',
      });

      if (data.sha256sum) {
        clearUploadState(data.sha256sum);
      }
    },
    [emitFn, modelType]
  );

  const doUpload = useCallback(
    async (data: UploadData, retryInstance: any) => {
      const { file, objectKey, retryLimit = 3, checkpoint, autoRetry = false } = data;
      let lastUploadedSize = 0;
      let lastTime = performance.now();

      console.log(`开始上传文件: ${file.name}, 重试限制: ${retryLimit}, 自动重试: ${autoRetry}`);

      try {
        const uploadOptions = {
          progress: (p: any, cpt: any, parts: any) => {
            onProgress(p);

            const now = performance.now();
            const uploadedSize = file.size * p;
            const deltaTime = (now - lastTime) / 1000;
            const speed = calculateSpeed(uploadedSize, lastUploadedSize, deltaTime);

            lastUploadedSize = uploadedSize;
            lastTime = now;

            if (cpt && data.sha256sum) {
              setUploadState(prevState =>
                saveUploadState(
                  {
                    checkpoint: cpt,
                    uploadedParts: parts,
                    objectKey: objectKey,
                  },
                  prevState
                )
              );
            }

            emitFn('uploadInfo', {
              speed,
              fileName: file.name,
            });
          },
          parallel: MULTIPART_UPLOAD_CONFIG.PARALLEL,
          partSize: MULTIPART_UPLOAD_CONFIG.PART_SIZE,
          checkpoint: checkpoint,
        };

        if (!autoRetry) {
          retryInstance.resetRetryState();
        }
        const completeResult = await data.client.multipartUpload(objectKey, file, uploadOptions);

        if (completeResult.res.status === 200 && data.sha256sum) {
          clearUploadState(data.sha256sum);
          retryInstance.resetRetryState();
        }

        return completeResult;
      } catch (e: any) {
        const errorStr = e?.toString() || '';

        // 特别处理AccessDeniedError，可能是凭证过期或权限策略问题
        if (
          errorStr.includes('AccessDeniedError') ||
          errorStr.includes('Access denied') ||
          errorStr.includes('AccessDenied') ||
          errorStr.includes('403') ||
          errorStr.includes("authorizer's policy")
        ) {
          console.warn(`检测到访问拒绝错误: ${errorStr}, 重试限制: ${retryLimit}`);

          // 如果有sha256sum，尝试刷新凭证并重试
          if (data.sha256sum && retryLimit > 0) {
            try {
              // 等待一小段时间再重试，避免频繁请求
              await new Promise(resolve => setTimeout(resolve, 1000));

              console.log('尝试刷新凭证并重试...');
              const { oss: newOss } = await creatClient(file, modelType);

              // 使用新的OSS客户端重试
              return await doUpload(
                {
                  ...data,
                  client: newOss,
                  retryLimit: retryLimit - 1,
                  checkpoint: uploadState.checkpoint,
                  uploadedParts: uploadState.uploadedParts,
                  autoRetry: true,
                },
                retryInstance
              );
            } catch (refreshError: any) {
              console.error('刷新凭证失败:', refreshError);
              e.isTokenExpired = true;
              e.refreshError = refreshError;
              throw e;
            }
          } else {
            console.error('凭证刷新重试次数已达上限或缺少sha256sum');
            e.isTokenExpired = true;
            throw e;
          }
        }

        if (isNetworkError(errorStr) && data.sha256sum) {
          console.warn(`检测到网络错误: ${errorStr}, 自动重试: ${autoRetry}`);
          if (!autoRetry) {
            retryInstance.setupAutoRetry(data);
            return { status: 'retrying' };
          }

          throw e;
        }

        if (e.name === 'cancel') {
          console.log('上传被取消');
          return e;
        }

        if (retryLimit <= 0) {
          console.error(`重试次数已达上限，停止重试: ${errorStr}`);
          throw e;
        } else {
          console.log(`准备重试上传，剩余重试次数: ${retryLimit - 1}`);
          return await doUpload(
            {
              ...data,
              retryLimit: retryLimit - 1,
              checkpoint: uploadState.checkpoint,
              uploadedParts: uploadState.uploadedParts,
            },
            retryInstance
          );
        }
      }
    },
    [emitFn, onProgress, uploadState, modelType]
  );

  // 重新定义 retry，使用正确的函数引用
  const retry = useRetry(
    emitFn,
    (data: UploadData) => doUpload(data, retry),
    (data: UploadData) => handleUploadSuccess(data, retry),
    {
      current: disableUpload,
      set: setDisableUpload,
    }
  );

  const interrupt = useCallback(async () => {
    retry.resetRetryState();
    setRetryCount(0); // 中断时重置重试次数

    await client?.cancel();
    setDisableUpload(false);
    setUploadSuccessful(false);
    emitFn('progress', 0);
  }, [client, emitFn, retry]);

  const cancel = useCallback(() => {
    retry.resetRetryState();
    setRetryCount(0); // 取消时重置重试次数

    if (uploadState.sha256sum) {
      clearUploadState(uploadState.sha256sum);
    }
    setDisableUpload(false);
    setUploadSuccessful(false);
    emitFn('progress', 0);
  }, [emitFn, retry, uploadState.sha256sum]);

  // 处理文件已存在的情况
  const handleExistingFile = useCallback(
    (file: File, sha256sum: string, objectKey: string) => {
      emitFn('success', {
        sha256sum,
        object_key: objectKey || file.name,
      });
      setUploadSuccessful(true);
      emitFn('uploadInfo', {
        fileName: file.name,
        speed: '',
        status: '上传完成',
      });
    },
    [emitFn]
  );

  const resumeUpload = useCallback(
    async (file: File, state: UploadState) => {
      if (!file || !state.sha256sum || !state.checkpoint) {
        emitFn('uploadInfo', {
          status: '没有可恢复的上传数据',
          type: 'destructive',
        });
        setDisableUpload(false);
        return;
      }

      emitFn('path', file.name);
      setDisableUpload(true);

      try {
        let ossClient;
        let currentObjectKey = state.objectKey || '';
        let shouldRefreshCredentials = false;

        // 检查是否有有效的存储凭证
        if (state.accessKeyId && state.expiration && !isCredentialExpired(state.expiration)) {
          ossClient = new OSS({
            accessKeyId: state.accessKeyId,
            accessKeySecret: state.accessKeySecret || '',
            stsToken: state.stsToken || '',
            bucket: state.bucket || '',
            region: state.region || '',
            secure: true,
          });
        } else {
          shouldRefreshCredentials = true;
        }

        // 如果需要刷新凭证或没有有效凭证
        if (shouldRefreshCredentials) {
          const { oss, objectKey, md5Hash, sha256sum, fileId, credentials } = await creatClient(
            file,
            modelType
          );

          // 如果文件已存在，直接调用成功回调
          if (fileId) {
            handleExistingFile(file, sha256sum, objectKey);
            return;
          }

          ossClient = oss;
          currentObjectKey = objectKey;

          // 更新上传状态，保存新的凭证信息和其他必要数据
          setUploadState(prevState =>
            saveUploadState(
              {
                objectKey,
                md5Hash,
                sha256sum,
                fileName: file.name,
                fileSize: file.size,
                // 保存OSS凭证信息
                accessKeyId: credentials?.accessKeyId,
                accessKeySecret: credentials?.accessKeySecret,
                stsToken: credentials?.stsToken,
                bucket: credentials?.bucket,
                region: credentials?.region,
                expiration: credentials?.expiration,
              },
              prevState
            )
          );
        }

        setClient(ossClient);

        if (!currentObjectKey) {
          emitFn('uploadInfo', {
            status: '无效的对象键',
            type: 'destructive',
          });
          setDisableUpload(false);
          return;
        }

        const result = await doUpload(
          {
            client: ossClient,
            file,
            objectKey: currentObjectKey,
            md5Hash: state.md5Hash,
            sha256sum: state.sha256sum,
            checkpoint: state.checkpoint,
            uploadedParts: state.uploadedParts,
          },
          retry
        );

        if (result && result.res && result.res.status === 200) {
          await handleUploadSuccess(
            {
              client: ossClient,
              file,
              objectKey: currentObjectKey,
              md5Hash: state.md5Hash,
              sha256sum: state.sha256sum,
            },
            retry
          );
          setDisableUpload(false);
        } else if (result && result.status === 'retrying') {
          // 已经在重试中，不需要其他操作
        } else {
          throw new Error('上传失败');
        }
      } catch (e: any) {
        const errorStr = e?.toString?.() || '';

        if (isNetworkError(errorStr)) {
          retry.setupAutoRetry({
            client: client,
            file,
            objectKey: state.objectKey || '',
            md5Hash: state.md5Hash,
            sha256sum: state.sha256sum,
            checkpoint: state.checkpoint,
            uploadedParts: state.uploadedParts,
          });
        } else if (
          e.isTokenExpired ||
          errorStr.includes('AccessDenied') ||
          errorStr.includes('403') ||
          errorStr.includes('AccessDeniedError')
        ) {
          clearUploadState(state.sha256sum);

          // 检查重试次数
          if (retryCount >= maxRetryCount) {
            console.error(`凭证过期重试次数已达上限 (${retryCount}/${maxRetryCount})，停止重试`);
            emitFn('uploadInfo', {
              status: '重试次数过多，请稍后再试',
              type: 'destructive',
            });
            setDisableUpload(false);
            return;
          }

          // 根据错误类型显示不同的提示
          const errorMessage = `认证已过期，正在重新开始上传 (${retryCount + 1}/${maxRetryCount})`;
          emitFn('uploadInfo', {
            status: errorMessage,
            type: 'default',
          });
          setDisableUpload(false);

          // 增加重试次数
          setRetryCount(prev => prev + 1);

          // 重新开始完整的上传流程，避免循环引用
          setTimeout(async () => {
            try {
              setDisableUpload(true);
              emitFn('path', file.name);
              emitFn('start');

              const { oss, objectKey, md5Hash, sha256sum, fileId } = await creatClient(
                file,
                modelType
              );

              if (fileId) {
                handleExistingFile(file, sha256sum, objectKey);
                setRetryCount(0); // 成功时重置重试次数
                return;
              }

              setClient(oss);
              setUploadState(prevState =>
                saveUploadState(
                  {
                    objectKey,
                    md5Hash,
                    sha256sum,
                    fileName: file.name,
                    fileSize: file.size,
                  },
                  prevState
                )
              );

              const result = await doUpload(
                {
                  client: oss,
                  file,
                  objectKey: objectKey || '',
                  md5Hash,
                  sha256sum,
                },
                retry
              );

              if (result && result.res && result.res.status === 200) {
                await handleUploadSuccess(
                  {
                    client: oss,
                    file,
                    objectKey: objectKey || '',
                    md5Hash,
                    sha256sum,
                  },
                  retry
                );
                setRetryCount(0); // 成功时重置重试次数
              }
            } catch (error) {
              console.error('重新上传失败:', error);
              emitFn('uploadInfo', {
                status: '重新上传失败',
                type: 'destructive',
              });
              setDisableUpload(false);
            }
          }, 100);
        } else {
          // 根据错误类型显示不同的提示
          const generalErrorMessage = '上传失败';
          emitFn('uploadInfo', {
            status: generalErrorMessage,
            type: 'destructive',
          });
          setDisableUpload(false);
        }
      }
    },
    [
      client,
      doUpload,
      emitFn,
      handleExistingFile,
      handleUploadSuccess,
      modelType,
      retry,
      retryCount,
    ]
  );

  const uploadFile = useCallback(
    async (file: File) => {
      if (!file) {
        emitFn('uploadInfo', {
          status: '请选择文件',
          type: 'destructive',
        });
        return;
      }

      if (disableUpload) {
        return;
      }

      setDisableUpload(true);
      setRetryCount(0); // 开始新上传时重置重试次数
      emitFn('path', file.name);
      emitFn('start');
      // 在耗时的哈希计算与鉴权阶段给出明确提示
      emitFn('uploadInfo', {
        status: '正在计算文件哈希...',
        type: 'default',
      });

      try {
        const { oss, objectKey, md5Hash, sha256sum, fileId, credentials } = await creatClient(
          file,
          modelType
        );

        // 如果文件已存在，直接处理
        if (fileId) {
          handleExistingFile(file, sha256sum, objectKey);
          return;
        }

        // 检查是否有未完成的上传
        const existingState = getUploadState(file, sha256sum);
        if (existingState && existingState.checkpoint) {
          emitFn('uploadInfo', {
            status: '检测到未完成的上传，自动恢复上传',
            type: 'default',
          });

          // 自动恢复上传
          setUploadState(prevState => ({ ...prevState, ...existingState }));
          await resumeUpload(file, existingState);
          return;
        }

        // 开始新的上传
        setClient(oss);
        setUploadState(prevState =>
          saveUploadState(
            {
              objectKey,
              md5Hash,
              sha256sum,
              fileName: file.name,
              fileSize: file.size,
              // 保存OSS凭证信息
              accessKeyId: credentials?.accessKeyId,
              accessKeySecret: credentials?.accessKeySecret,
              stsToken: credentials?.stsToken,
              bucket: credentials?.bucket,
              region: credentials?.region,
              expiration: credentials?.expiration,
            },
            prevState
          )
        );

        const result = await doUpload(
          {
            client: oss,
            file,
            objectKey: objectKey || '',
            md5Hash,
            sha256sum,
          },
          retry
        );

        if (result && result.res && result.res.status === 200) {
          await handleUploadSuccess(
            {
              client: oss,
              file,
              objectKey: objectKey || '',
              md5Hash,
              sha256sum,
            },
            retry
          );
        } else if (result && result.status === 'retrying') {
          // 已经在重试中，不需要其他操作
        } else {
          throw new Error('上传失败');
        }
      } catch (e: any) {
        const errorStr = e?.toString?.() || '';
        if (isNetworkError(errorStr)) {
          retry.setupAutoRetry({
            client: client,
            file,
            objectKey: uploadState.objectKey || '',
            md5Hash: uploadState.md5Hash,
            sha256sum: uploadState.sha256sum,
          });
        } else {
          emitFn('uploadInfo', {
            status: '上传失败',
            type: 'destructive',
          });
          setDisableUpload(false);
        }
      }
    },
    [
      client,
      disableUpload,
      doUpload,
      emitFn,
      handleExistingFile,
      handleUploadSuccess,
      modelType,
      resumeUpload,
      retry,
      uploadState.md5Hash,
      uploadState.objectKey,
      uploadState.sha256sum,
    ]
  );

  return {
    uploadFile,
    disableUpload,
    uploadSuccessful,
    interrupt,
    cancel,
    progress,
  };
}
