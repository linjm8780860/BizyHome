import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { DEFAULT_ALLOWED_EXTENSIONS } from './constants';
import { UploadProps } from './types';
import { preventDefaults, checkFileAccept } from './utils';
import { useUpload } from './useUpload';
import { isJsonValid } from '@/utils/utils';

// 注意：如果types.ts中定义了完整的UploadProps，请移除这个扩展类型
interface EnhancedUploadProps extends UploadProps {
  // 添加可能缺少的属性
  onProgress?: (payload: any) => void;
  onPath?: (payload: any) => void;
  onStart?: (payload: any) => void;
  onUploadInfo?: (payload: any) => void;
  onSuccess?: (payload: any) => void;
  onError?: (payload: any) => void;
  // 添加外部控制上传完成状态的属性
  isExternallyCompleted?: boolean;
  externalFileName?: string;
  onExternalCancel?: () => void;
  isNoEdit?: boolean;
}

const UploadModule = (props: EnhancedUploadProps) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadInfo, setUploadInfo] = useState<{
    fileName?: string;
    speed?: string;
    status?: string;
    type?: string;
  }>({});
  const [currentFilePath, setCurrentFilePath] = useState('');

  const allowedExtensions = props.accept || DEFAULT_ALLOWED_EXTENSIONS;
  const { disableUpload, uploadSuccessful, uploadFile, interrupt, cancel } = useUpload(
    props.modelType as string,
    (event: string, payload?: any) => {
      switch (event) {
        case 'progress':
          setUploadProgress(payload || 0);
          props.onProgress?.(payload);
          break;
        case 'path':
          setCurrentFilePath(payload || '');
          props.onPath?.(payload);
          break;
        case 'start':
          setUploadProgress(0);
          setUploadInfo({});
          props.onStart?.(payload);
          break;
        case 'uploadInfo':
          setUploadInfo(payload || {});
          props.onUploadInfo?.(payload);
          break;
        case 'success':
          setUploadProgress(100);
          props.onSuccess?.(payload);
          break;
        case 'error':
          props.onError?.(payload);
          break;
      }
    }
  );

  // 计算实际的状态，考虑外部控制
  const isActuallyCompleted = props.isExternallyCompleted || uploadSuccessful;
  const actuallyDisableUpload = props.isExternallyCompleted || disableUpload;
  const actualFileName = props.isExternallyCompleted
    ? props.externalFileName
    : currentFilePath || uploadInfo.fileName;
  const actualProgress = props.isExternallyCompleted ? 100 : uploadProgress;
  const showFullScreenLoading = actuallyDisableUpload && actualProgress <= 0;

  const handleCancel = () => {
    if (props.isExternallyCompleted) {
      // 如果是外部控制的完成状态，调用外部取消回调
      props.onExternalCancel?.();
    } else {
      // 否则使用内部的取消逻辑
      cancel();
    }
  };

  function highlight(e: React.DragEvent<HTMLDivElement>) {
    preventDefaults(e as unknown as Event);
    setIsHighlighted(true);
  }

  function unhighlight(e: React.DragEvent<HTMLDivElement>) {
    preventDefaults(e as unknown as Event);
    setIsHighlighted(false);
  }

  // 是否要求按 JSON 规则校验（仅依据 accept 配置，不看文件名）
  const shouldValidateAsJson = (accept: string): boolean => {
    return accept.includes('.json');
  };

  // 验证 JSON 文件的大小和格式
  const validateJsonFile = async (file: File): Promise<string | null> => {
    const MAX_JSON_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_JSON_FILE_SIZE) {
      return `JSON 文件大小不能超过 10MB，当前文件大小为 ${(file.size / 1024 / 1024).toFixed(2)}MB`;
    }

    const text = await file.text();
    if (!isJsonValid(text)) {
      return '文件内容不是有效的 JSON 格式';
    }

    return null;
  };

  // 处理文件验证和上传
  const handleFileUpload = async (file: File, resetInput?: () => void) => {
    let isValid = true;
    let errorMsg = '';

    if (!checkFileAccept(file, allowedExtensions)) {
      isValid = false;
      errorMsg = `不支持的文件类型。仅支持以下格式: ${allowedExtensions}`;
    }

    if (isValid && shouldValidateAsJson(allowedExtensions)) {
      const error = await validateJsonFile(file);
      if (error) {
        isValid = false;
        errorMsg = error;
      }
    }

    if (!isValid) {
      setUploadInfo({ status: errorMsg, type: 'destructive' });
      props.onError?.({ code: 'validation_failed', message: errorMsg });
      resetInput?.();
    } else {
      uploadFile(file);
    }
  };

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    preventDefaults(e as unknown as Event);
    unhighlight(e);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const target = e.target;
    const files = target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0], () => {
        target.value = '';
      });
      // 非 JSON 校验场景且上传未开始时，立即重置输入框
      if (!disableUpload && !shouldValidateAsJson(allowedExtensions)) {
        target.value = '';
      }
    }
  }

  return (
    <div className="w-full">
      {showFullScreenLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-black/30 rounded-lg p-8 flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="text-lg font-medium text-white">正在计算文件哈希...</p>
          </div>
        </div>
      )}
      {/* 上传区域 */}
      <div
        className={`
          hover:border-[hsl(var(--primary))] border-dashed border-2 border-[#9CA3AF] 
          rounded-lg p-4 border-box relative file-box
          ${isHighlighted ? 'border-[hsl(var(--primary))]' : ''}
          ${actuallyDisableUpload ? 'hidden' : ''}
        `}
        onDragEnter={highlight}
        onDragOver={highlight}
        onDragLeave={unhighlight}
        onDrop={handleDrop}
      >
        <div className="w-11 h-11 mx-auto">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="44"
            height="43"
            viewBox="0 0 44 43"
            fill="none"
          >
            <path
              d="M38.125 26.875V34.0417C38.125 34.992 37.7475 35.9035 37.0755 36.5755C36.4035 37.2475 35.492 37.625 34.5417 37.625H9.45833C8.50797 37.625 7.59654 37.2475 6.92453 36.5755C6.25253 35.9035 5.875 34.992 5.875 34.0417V26.875M30.9583 14.3333L22 5.375M22 5.375L13.0417 14.3333M22 5.375V26.875"
              stroke="#9CA3AF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="text-[rgba(156, 163, 175, 1)] text-center">点击或拖拽文件上传</p>
        <input
          accept={allowedExtensions}
          className="cursor-pointer opacity-0 w-full h-full absolute left-0 top-0"
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
        />
      </div>

      {/* 验证错误信息显示（验证失败时显示） */}
      {!actuallyDisableUpload && uploadInfo.status && uploadInfo.type === 'destructive' && (
        <div className="mt-4 p-4 border border-red-300 rounded-lg bg-red-50">
          <div className="flex items-start justify-between gap-3">
            <div className="text-sm text-red-600 flex-1">{uploadInfo.status}</div>
            <button
              type="button"
              className="text-red-500 hover:text-red-600 text-sm px-2"
              aria-label="关闭错误提示"
              onClick={() => setUploadInfo({})}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* 上传进度区域 */}
      {actuallyDisableUpload && (
        <div className="mt-4 p-4 border border-gray-200 rounded-lg ">
          {/* 文件信息 */}
          {actualFileName && (
            <div className="mb-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">文件名:</span>
                <span className="text-gray-600">{actualFileName}</span>
              </div>
            </div>
          )}

          {/* 进度条 */}
          {actualProgress > 0 && actualProgress < 100 && (
            <div className="mb-3">
              <Progress value={actualProgress} className="h-2" />
              <div className="flex justify-between items-center text-sm mt-2">
                <span>{actualProgress}% 已上传</span>
                {uploadInfo.speed && (
                  <span className="text-gray-500">速度: {uploadInfo.speed}</span>
                )}
              </div>
            </div>
          )}

          {/* 控制区：按钮 + 状态信息并排显示 */}
          <div className="flex items-center justify-between gap-3">
            {isActuallyCompleted ? (
              !props.isNoEdit && (
                <Button variant="outline" onClick={handleCancel}>
                  取消
                </Button>
              )
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  // 先调用中断逻辑
                  interrupt();
                  // 通知外部：上传已被中断，让父级可以恢复按钮等状态
                  props.onError?.({ code: 'interrupted' });
                }}
              >
                中断上传
              </Button>
            )}

            {(uploadInfo.status || props.isExternallyCompleted) && (
              <div
                className={`text-sm whitespace-pre-wrap break-all ${
                  uploadInfo.type === 'destructive' ? 'text-red-500' : 'text-white'
                }`}
              >
                {props.isExternallyCompleted ? '文件已上传完成' : uploadInfo.status}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadModule;
